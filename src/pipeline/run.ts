import { findRule, playbookRules, type RuleId } from "../data/playbook.ts";
import { AiError, askAi } from "../lib/ai.ts";
import type {
  Clause,
  ContractDetails,
  ReviewOutcome,
  ReviewProgress,
  ReviewStepId,
  ReviewStepStatus,
} from "../lib/reviewTypes.ts";
import { checkRedlines, doubtful, passed, type CheckTask } from "../agents/checker.ts";
import { jurisdictionPlaceholder, writeRedlines, type RedlineTask } from "../agents/redliner.ts";
import { reviewClauses, type ReviewerAnswer, type ReviewerFinding } from "../agents/reviewer.ts";
import type { AgentContext, Ask } from "../agents/shared.ts";
import type { RuleLookup } from "../tools/lookupRules.ts";
import { decideClause, decideFinding, isClearBreach, uncheckedClause, type FixEvidence } from "./decision.ts";
import { splitContract, type SplitClause } from "./splitter.ts";
import { verifyQuote, type QuoteCheck } from "./verifyQuote.ts";

/** Vercel's free plan stops a function after 300 seconds. This leaves room to answer. */
const timeLimitMs = 240_000;
const groupClauses = 4;
const groupCharacters = 6_000;

/** What the run did. Holds rule names, counts and AI notes, but never the contract's text. */
export type RunReport = {
  seconds: number;
  calls: { reviewer: number; redliner: number; checker: number; total: number };
  /** How many of the calls were repeats, because Google was busy or silent. */
  retries: number;
  lookups: (RuleLookup & { clauses: string[] })[];
  problems: string[];
};

/** Everything each agent said, for tests and demos. Contains contract text: never log it on the server. */
export type Trace = (step: string, data: unknown) => void;

export type RunOptions = {
  ask?: Ask;
  timeLimitMs?: number;
  onProgress?: (progress: ReviewProgress) => void;
  onTrace?: Trace;
};

type Work = {
  id: string;
  clause: SplitClause;
  finding: ReviewerFinding;
  quote: QuoteCheck;
  lookedUp: Set<RuleId>;
  fix: FixEvidence;
};

function groupsOf(clauses: SplitClause[]): SplitClause[][] {
  const groups: SplitClause[][] = [];
  let size = 0;
  for (const clause of clauses) {
    const last = groups.at(-1);
    if (last && last.length < groupClauses && size + clause.text.length <= groupCharacters) {
      last.push(clause);
      size += clause.text.length;
    } else {
      groups.push([clause]);
      size = clause.text.length;
    }
  }
  return groups;
}

/**
 * One problem per rule and clause. The AI sometimes reports the two halves of one breach separately,
 * and accepting both fixes would then add the same wording twice.
 */
function mergeSameRule(items: Work[]): Work[] {
  const merged: Work[] = [];
  for (const item of items) {
    const { finding, quote, clause } = item;
    const twin = merged.find(
      (other) =>
        finding.rule !== "no-rule" &&
        other.clause === clause &&
        other.finding.rule === finding.rule &&
        other.finding.verdict === finding.verdict &&
        other.quote.found &&
        quote.found,
    );
    if (!twin || !twin.quote.found || !quote.found) {
      merged.push(item);
      continue;
    }
    const start = Math.min(twin.quote.start, quote.start);
    const end = Math.max(twin.quote.end, quote.end);
    twin.quote = { found: true, exact: clause.text.slice(start, end), once: twin.quote.once && quote.once, start, end };
    if (twin.finding.problem !== finding.problem) {
      twin.finding = { ...twin.finding, problem: `${twin.finding.problem} ${finding.problem}` };
    }
  }
  return merged;
}

/** Keeps a detail only when its numbers, or for a party its exact name, are in the contract. */
function trustedDetails(answers: ReviewerAnswer[], contract: string): ContractDetails {
  const pick = (key: keyof ContractDetails) => {
    for (const { details } of answers) {
      const value = details[key]?.trim();
      if (!value) continue;
      const isParty = key === "vendor" || key === "customer";
      const real = isParty
        ? contract.includes(value)
        : (value.match(/\d+/g) ?? []).every((number) => new RegExp(`\\b${number}\\b`).test(contract));
      if (real) return value;
    }
    return null;
  };
  return {
    vendor: pick("vendor"),
    customer: pick("customer"),
    term: pick("term"),
    renewal: pick("renewal"),
    payment: pick("payment"),
    liabilityCap: pick("liabilityCap"),
    governingLaw: pick("governingLaw"),
  };
}

const describe = (error: unknown) =>
  error instanceof AiError ? error.title : "An unexpected error stopped this step";

/** Contract text in, labelled review out. Errors in single steps lower labels to yellow; they never hide a clause. */
export async function runReview(
  contract: string,
  options: RunOptions = {},
): Promise<{ outcome: ReviewOutcome; report: RunReport }> {
  const started = Date.now();
  const signal = AbortSignal.timeout(options.timeLimitMs ?? timeLimitMs);
  const trace: Trace = options.onTrace ?? (() => {});
  const report: RunReport = {
    seconds: 0,
    calls: { reviewer: 0, redliner: 0, checker: 0, total: 0 },
    retries: 0,
    lookups: [],
    problems: [],
  };
  const progress: ReviewProgress = { split: "waiting", review: "waiting", redline: "waiting", check: "waiting", label: "waiting" };
  const step = (id: ReviewStepId, status: ReviewStepStatus) => {
    progress[id] = status;
    options.onProgress?.({ ...progress });
  };
  const context = (agent: "reviewer" | "redliner" | "checker"): AgentContext => ({
    ask: options.ask ?? askAi,
    signal,
    onRequest: () => {
      report.calls[agent]++;
      report.calls.total++;
    },
    onRetry: (status) => {
      report.retries++;
      report.problems.push(`${agent}: Google did not answer (${status ?? "no reply"}), so the request was sent again`);
    },
  });
  const finish = (outcome: ReviewOutcome) => {
    report.seconds = Math.round((Date.now() - started) / 100) / 10;
    return { outcome, report };
  };

  // 1. Split (code)
  step("split", "running");
  const split = splitContract(contract);
  if (!split.ok) {
    step("split", "failed");
    return finish({
      ok: false,
      error: { title: "This contract could not be split into clauses", message: split.message, canRetry: false },
    });
  }
  const clauses = [...split.clauses];
  // Text before clause 1 is normally just names. If it touches a rule, it is reviewed like a clause.
  if (playbookRules.some(({ signals }) => signals.test(split.preamble))) {
    clauses.unshift({ id: "c0", number: 0, title: "Opening text", text: split.preamble });
  }
  step("split", "done");
  trace("split", clauses);

  // 2. Review (AI agent 1), in groups
  step("review", "running");
  const answers: ReviewerAnswer[] = [];
  const reviewed = new Map<string, { answer: ReviewerAnswer["clauses"][number]; lookedUp: Set<RuleId> }>();
  const failures = new Map<string, string>();
  let firstError: unknown;
  await Promise.all(
    groupsOf(clauses).map(async (group) => {
      const ids = group.map(({ id }) => id);
      for (let attempt = 1; ; attempt++) {
        const lookedUp = new Set<RuleId>();
        try {
          const answer = await reviewClauses(group, split.preamble, context("reviewer"), (lookup) => {
            lookup.topics.forEach((topic) => lookedUp.add(topic));
            report.lookups.push({ ...lookup, clauses: ids });
          });
          trace("reviewer", answer);
          answers.push(answer);
          for (const item of answer.clauses) {
            // Ignore ids we did not ask for. Two answers for one clause are not reliable.
            if (!ids.includes(item.id)) continue;
            if (reviewed.has(item.id)) failures.set(item.id, "The AI answered twice for this clause.");
            reviewed.set(item.id, { answer: item, lookedUp });
          }
          return;
        } catch (error) {
          const retry = error instanceof AiError && error.code === "bad-answer" && attempt === 1;
          report.problems.push(`Reviewer, ${ids.join(", ")}: ${describe(error)}${retry ? " (trying once more)" : ""}`);
          if (retry) continue;
          firstError ??= error;
          ids.forEach((id) => failures.set(id, `${describe(error)}.`));
          return;
        }
      }
    }),
  );
  if (reviewed.size === 0) {
    step("review", "failed");
    const known = firstError instanceof AiError ? firstError : new AiError("bad-answer");
    return finish({ ok: false, error: { title: known.title, message: known.message, canRetry: known.canRetry } });
  }
  step("review", "done");

  // 3. Check the quotes (code)
  const work = mergeSameRule(clauses.flatMap((clause): Work[] => {
    const found = failures.has(clause.id) ? undefined : reviewed.get(clause.id);
    return (found?.answer.findings ?? []).map((finding, index) => ({
      id: `${clause.id}-${index + 1}`,
      clause,
      finding,
      quote: verifyQuote(clause.text, finding.quote),
      lookedUp: found!.lookedUp,
      fix: { state: "not-needed" } as FixEvidence,
    }));
  }));

  // 4 and 5. Redline (AI agent 2), then check (AI agent 3), with one retry
  const breaches = work.filter(isClearBreach);
  const drafts = work.filter(({ finding, quote }) => finding.rule === "governing-law" && quote.found && quote.once);
  await fixAndCheck(breaches, drafts, { step, context, report, trace });

  // 6. Decide (code)
  step("label", "running");
  const decided: Clause[] = clauses.map((clause) => {
    const failure = failures.get(clause.id);
    const found = reviewed.get(clause.id);
    if (failure || !found) return uncheckedClause(clause, failure ?? "The AI's answer skipped this clause.");
    const { topics, vendorGains, findings: reported } = found.answer;
    const own = work.filter((item) => item.clause === clause);
    // Not trusted: a link to a finding that does not exist, or a second gain on one finding that was not fixed.
    // For a fixed finding, the Checker has read the new wording and says which risk is left.
    const linked = new Set<number>();
    const unreported = vendorGains
      .filter(({ harmful, findingNumber }) => {
        if (!harmful) return false;
        const target = reported[findingNumber - 1];
        if (!target) return true;
        if (own.some(({ finding, fix }) => finding.rule === target.rule && fix.state === "passed")) return false;
        if (linked.has(findingNumber)) return true;
        linked.add(findingNumber);
        return false;
      })
      .map(({ what }) => what);
    for (const { fix } of own) if (fix.state === "passed" && fix.remainingRisk) unreported.push(fix.remainingRisk);
    const findings = own.map((item) => decideFinding(item.id, clause, item));
    return decideClause(clause, topics, found.lookedUp, findings, unreported);
  });
  step("label", "done");

  return finish({
    ok: true,
    result: {
      contractName: split.contractName,
      preamble: split.preamble,
      details: trustedDetails(answers, contract),
      clauses: decided,
    },
  });
}

async function fixAndCheck(
  breaches: Work[],
  drafts: Work[],
  tools: {
    step: (id: ReviewStepId, status: ReviewStepStatus) => void;
    context: (agent: "redliner" | "checker") => AgentContext;
    report: RunReport;
    trace: Trace;
  },
) {
  const { step, context, report, trace } = tools;
  const task = (item: Work, mode: RedlineTask["mode"]): RedlineTask => ({
    id: item.id,
    clause: item.clause.text,
    original: item.quote.found ? item.quote.exact : "",
    rule: findRule(item.finding.rule)!.rule,
    problem: item.finding.problem,
    mode,
  });

  let open = breaches.map((item) => ({ item, task: task(item, "fix") }));
  let draftTasks = drafts.map((item) => ({ item, task: task(item, "draft") }));
  let failed = false;

  for (let attempt = 1; attempt <= 2 && open.length + draftTasks.length > 0; attempt++) {
    // Until proven otherwise, every open fix has failed.
    const fail = (item: Work, reason: string) => (item.fix = { state: "failed", attempts: attempt, reason });
    let wordings: Map<string, string>;
    step("redline", "running");
    try {
      wordings = await writeRedlines([...open, ...draftTasks].map((entry) => entry.task), context("redliner"));
      trace(`redliner, attempt ${attempt}`, Object.fromEntries(wordings));
      step("redline", "done");
    } catch (error) {
      failed = true;
      report.problems.push(`Redliner, attempt ${attempt}: ${describe(error)}`);
      open.forEach(({ item }) => fail(item, `No new wording: ${describe(error)}.`));
      step("redline", "failed");
      break;
    }

    for (const { item } of draftTasks) {
      const wording = wordings.get(item.id);
      // A draft that names a real place would be a business choice made by the AI.
      if (wording?.includes(jurisdictionPlaceholder)) item.fix = { state: "draft", wording };
    }
    draftTasks = [];

    const toCheck: CheckTask[] = [];
    for (const { item, task: { original, rule, lastAttempt } } of open) {
      const newWording = wordings.get(item.id);
      if (!newWording || newWording === original || /\[[^\]]*\]/.test(newWording)) {
        fail(item, "The new wording was missing, unchanged or unfinished.");
      } else if (newWording === lastAttempt) {
        // Asking the Checker again about refused wording would be fishing for a yes.
        fail(item, "The same wording came back after it was refused.");
      } else {
        toCheck.push({ id: item.id, original, newWording, rule });
      }
    }

    if (toCheck.length > 0) {
      step("check", "running");
      try {
        const results = await checkRedlines(toCheck, context("checker"));
        trace(`checker, attempt ${attempt}`, Object.fromEntries(results));
        for (const { item } of open) {
          const check = results.get(item.id);
          const wording = wordings.get(item.id);
          if (!toCheck.some(({ id }) => id === item.id)) continue;
          if (check && doubtful(check)) {
            item.fix = { state: "doubtful", reason: check.originalSays };
          } else if (check && wording && passed(check)) {
            item.fix = { state: "passed", wording, attempts: attempt, reason: check.reason, remainingRisk: check.remainingRisk };
          } else fail(item, check?.reason ?? "The Checker skipped this wording.");
        }
        step("check", "done");
      } catch (error) {
        failed = true;
        report.problems.push(`Checker, attempt ${attempt}: ${describe(error)}`);
        toCheck.forEach(({ id }) => fail(open.find(({ item }) => item.id === id)!.item, `Not checked: ${describe(error)}.`));
        step("check", "failed");
        break;
      }
    }

    open = open.flatMap(({ item, task: last }) =>
      item.fix.state === "failed"
        ? [{ item, task: { ...last, refusedBecause: item.fix.reason, lastAttempt: wordings.get(item.id) } }]
        : [],
    );
  }
  if (!failed) {
    step("redline", "done");
    step("check", "done");
  }
}
