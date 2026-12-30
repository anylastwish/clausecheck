import { findRule, playbookRules, type RuleId } from "../data/playbook.ts";
import type { ReviewerFinding } from "../agents/reviewer.ts";
import type { Clause, Finding, LabelCheck } from "../lib/reviewTypes.ts";
import type { SplitClause } from "./splitter.ts";
import type { QuoteCheck } from "./verifyQuote.ts";

/** What happened when the engine tried to fix a clear breach. */
export type FixEvidence =
  | { state: "not-needed" }
  | { state: "draft"; wording: string }
  | { state: "passed"; wording: string; attempts: number; reason: string; remainingRisk: string | null }
  /** `noAnswer` means the AI failed, not the wording. */
  | { state: "failed"; attempts: number; reason: string; noAnswer?: boolean }
  | { state: "doubtful"; reason: string };

/** A risk the AI noticed that no finding or new wording removes. */
export type OpenRisk = { risk: string; quote: string };

export type FindingEvidence = {
  finding: ReviewerFinding;
  quote: QuoteCheck;
  /** Rules the Reviewer really looked up, from the tool's own log. */
  lookedUp: ReadonlySet<RuleId>;
  fix: FixEvidence;
};

/** Is this a clear breach that the Redliner may fix? Everything else goes to a person. */
export function isClearBreach({ finding, quote, lookedUp }: Omit<FindingEvidence, "fix">): boolean {
  const rule = findRule(finding.rule);
  return Boolean(
    rule && lookedUp.has(rule.id) && !rule.ambiguity && finding.verdict === "broken" && quote.found && quote.once,
  );
}

/** The label comes from this function only. The AI never chooses it. */
export function decideFinding(id: string, clause: SplitClause, evidence: FindingEvidence): Finding {
  const { finding, quote, lookedUp, fix } = evidence;
  const rule = findRule(finding.rule);

  const checks: LabelCheck[] = [
    {
      name: "A rule covers this",
      passed: Boolean(rule),
      note: rule ? rule.rule : "No rule in the rulebook covers this wording.",
    },
    {
      name: "The rule was looked up",
      passed: rule ? lookedUp.has(rule.id) : null,
      note: rule && !lookedUp.has(rule.id) ? "The AI judged this without reading the rule." : "",
    },
    {
      name: "The rule is clear enough",
      passed: rule ? !rule.ambiguity : null,
      note: rule?.ambiguity ?? "",
    },
    {
      name: "The wording clearly breaks it",
      passed: rule ? finding.verdict === "broken" && fix.state !== "doubtful" : null,
      note:
        fix.state === "doubtful"
          ? `The two AI checks disagree on whether this clearly breaks the rule. ${fix.reason}`
          : finding.verdict === "unclear"
            ? "The wording leaves room for doubt."
            : "",
    },
    {
      name: "The quote is in the clause",
      passed: quote.found && quote.once,
      note: !quote.found
        ? "The AI's quote is not in the clause word for word, so the whole clause is shown."
        : quote.once
          ? ""
          : "The same words appear more than once, so the whole clause is shown.",
    },
    {
      name: "The new wording passed a separate check",
      passed: fix.state === "passed" ? true : fix.state === "failed" ? false : null,
      note:
        fix.state === "passed" || fix.state === "failed"
          ? `${fix.reason} (attempt ${fix.attempts})`
          : fix.state === "draft"
            ? "Draft wording is not checked, because a choice is still open."
            : "",
    },
  ];

  const isRed = isClearBreach(evidence) && fix.state === "passed";
  const firstFailed = checks.find(({ passed }) => passed === false);
  const whyLabel = isRed
    ? "The rule is clear, the quote is in the clause, and the new wording passed a separate check."
    : `A person should decide. ${firstFailed?.note || "Something could not be confirmed."}`;

  return {
    id,
    title: finding.title,
    ruleId: rule?.id ?? null,
    label: isRed ? "red" : "yellow",
    escalateReason: rule && finding.verdict === "broken" ? rule.escalate : null,
    quote: quote.found && quote.once ? quote.exact : clause.text,
    suggestion: fix.state === "passed" || fix.state === "draft" ? fix.wording : null,
    suggestionNote:
      fix.state === "draft"
        ? "Draft only. It assumes you want a neutral place. Choose the jurisdiction before you use it."
        : null,
    remainingRisk: fix.state === "passed" ? fix.remainingRisk : null,
    reason: finding.problem,
    whyLabel,
    checks,
    ...(fix.state === "failed" && fix.noAnswer && { couldNotCheck: true }),
  };
}

/** A yellow finding made by code, for the whole clause. */
function codeFinding(clause: SplitClause, suffix: string, part: Partial<Finding> & Pick<Finding, "title" | "reason" | "whyLabel">): Finding {
  return {
    id: `${clause.id}-${suffix}`,
    ruleId: null,
    label: "yellow",
    escalateReason: null,
    quote: clause.text,
    suggestion: null,
    suggestionNote: null,
    checks: [],
    ...part,
  };
}

/** A clause without a usable answer. Never green. */
export function uncheckedClause(clause: SplitClause, why: string): Clause {
  const finding = codeFinding(clause, "unchecked", {
    title: "Could not be checked",
    reason: "The AI review did not finish for this clause. Read it yourself, or run the review again.",
    whyLabel: why,
    couldNotCheck: true,
    checks: [{ name: "The clause was reviewed", passed: false, note: why }],
  });
  return { ...clause, findings: [finding], greenReason: null };
}

/**
 * Turns the findings of a reviewed clause into the final clause.
 * Green needs proof: every topic was looked up, and no topic was skipped.
 */
export function decideClause(
  clause: SplitClause,
  topics: readonly RuleId[],
  lookedUp: ReadonlySet<RuleId>,
  findings: Finding[],
  openRisks: readonly OpenRisk[] = [],
): Clause {
  const extra: Finding[] = openRisks.map(({ risk, quote }, index) =>
    codeFinding(clause, `risk-${index + 1}`, {
      title: "Possible risk to your company",
      quote,
      reason: risk,
      whyLabel: "A person should decide. The AI noticed this risk, but no other finding or suggested wording removes it.",
      checks: [{ name: "Every noticed risk is dealt with", passed: false, note: risk }],
    }),
  );
  for (const rule of playbookRules) {
    if (findings.some(({ ruleId }) => ruleId === rule.id)) continue;
    const touched = topics.includes(rule.id);
    const base = { ruleId: rule.id, title: `${rule.title}: please check` };
    if (touched && rule.id === "liability" && rule.ambiguity) {
      extra.push(
        codeFinding(clause, `${rule.id}-unclear`, {
          ...base,
          title: "Liability cap needs a decision",
          reason: rule.ambiguity,
          whyLabel: "The rule itself is unclear, so a liability clause is never marked green.",
          checks: [{ name: "The rule is clear enough", passed: false, note: rule.ambiguity }],
        }),
      );
    } else if (touched && !lookedUp.has(rule.id)) {
      const note = "The AI said this clause touches the rule, but did not look the rule up.";
      extra.push(codeFinding(clause, `${rule.id}-not-looked-up`, { ...base, reason: note, whyLabel: note, checks: [{ name: "The rule was looked up", passed: false, note }] }));
    } else if (!touched && rule.signals.test(clause.text)) {
      const note = `The clause uses words about ${rule.title.toLowerCase()}, but the AI did not mention that rule.`;
      extra.push(codeFinding(clause, `${rule.id}-skipped`, { ...base, reason: note, whyLabel: note, checks: [{ name: "Every topic was reviewed", passed: false, note }] }));
    }
  }

  const all = [...findings, ...extra];
  if (all.length > 0) return { ...clause, findings: all, greenReason: null };
  const names = topics.map((id) => findRule(id)?.title.toLowerCase()).join(" and ");
  return {
    ...clause,
    findings: [],
    greenReason: names
      ? `The clause was compared with the rule on ${names}, and no conflict was found.`
      : "No rule applies to this clause, and the review found no other risk in it.",
  };
}
