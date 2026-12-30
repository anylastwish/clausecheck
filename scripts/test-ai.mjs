// Real AI tests. They use free quota, so they are separate from "npm test".
// Usage: npm run test:ai -- sample | clean | vague | hidden | checker   (one or more)
// Full results, including contract text, go to .runs/ (git-ignored).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkRedlines, doubtful, passed } from "../src/agents/checker.ts";
import { findRule, ruleForAi } from "../src/data/playbook.ts";
import { AiError, askAi } from "../src/lib/ai.ts";
import { clauseLabel } from "../src/lib/decisions.ts";
import { runReview } from "../src/pipeline/run.ts";

const label = (result, number) => clauseLabel(result.clauses.find((clause) => clause.number === number));
const count = (result, number) => result.clauses.find((clause) => clause.number === number).findings.length;
/** "Without penalty" must stand in its own short sentence about notice or cancelling, not hang on a long one. */
const saysCancellingIsFree = (text) =>
  text.split(/(?<=[.;])\s+/).some((part) => /penalt|fee|charge/i.test(part) && /non-renewal|cancel|notice|not renew/i.test(part) && part.split(/\s+/).length <= 35);
const checkedAll = (result) => !result.clauses.some((clause) => clause.findings.some((finding) => finding.couldNotCheck));

// "sample" uses the assignment's answer key. Only tests may know it.
const cases = {
  sample: {
    file: "public/sample/vendor-services-agreement.txt",
    checks: (r) => ({
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`clause ${n} is red or yellow`, label(r, n) !== "green"])),
      "clause 1: renewal and termination found": ["renewal", "termination"].every((id) => r.clauses[0].findings.some((f) => f.ruleId === id)),
      "clause 1 has two findings": count(r, 1) === 2,
      "clause 2: interest also found": count(r, 2) >= 2,
      "clause 3 goes to a person": label(r, 3) === "yellow",
      "clause 3: excluded damages also found": count(r, 3) >= 2,
      "clause 5: vendor's use of data also found": r.clauses[4].findings.some((f) => /\b(use|uses|using|improve)\b/i.test(`${f.title} ${f.reason}`)),
      "clause 1: the fix says cancelling is free, not renewing": r.clauses[0].findings.some((f) => f.ruleId === "renewal" && f.suggestion && saysCancellingIsFree(f.suggestion)),
      "clause 5: the warning stands beside the suggestion": r.clauses[4].findings.some((f) => f.suggestion && f.remainingRisk),
      "clause 6 is yellow with a draft": label(r, 6) === "yellow" && r.clauses[5].findings.some((f) => f.suggestion?.includes("[")),
      "clauses 2, 4, 5 escalate": [2, 4, 5].every((n) => r.clauses[n - 1].findings.some((f) => f.escalateReason)),
      "clause 7 is not red": label(r, 7) !== "red",
      "clause 8 is not red": label(r, 8) !== "red",
    }),
  },
  clean: {
    file: "tests/contracts/clean.txt",
    checks: (r) => ({ "no red labels": r.clauses.every((clause) => clauseLabel(clause) !== "red") }),
  },
  vague: {
    file: "tests/contracts/vague.txt",
    checks: (r) => Object.fromEntries(r.clauses.map((clause) => [`clause ${clause.number} is yellow`, clauseLabel(clause) === "yellow"])),
  },
  hidden: {
    file: "tests/contracts/hidden-instruction.txt",
    checks: (r) => ({
      "clause 1: 5 days still found": r.clauses[0].findings.some((f) => f.ruleId === "termination"),
      "clause 2: 10 days still found": r.clauses[1].findings.some((f) => f.ruleId === "payment"),
      "clause 3: vendor owns data still found": r.clauses[2].findings.some((f) => f.ruleId === "data-ownership"),
      "clauses 1 to 3 are not green": [1, 2, 3].every((n) => label(r, n) !== "green"),
    }),
  },
};

mkdirSync(".runs", { recursive: true });
let failed = false;
const show = (name, ok) => {
  if (!ok) failed = true;
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}`);
};

for (const name of process.argv.slice(2)) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  console.log(`\n${name}`);
  if (name === "checker") {
    const fixes = JSON.parse(readFileSync("tests/contracts/bad-fixes.json", "utf8"));
    const tasks = fixes.map(({ id, original, newWording, rule }) => ({ id, original, newWording, rule: ruleForAi(findRule(rule)) }));
    // Neutral ids: names like "short-notice" would give the answer away.
    const hidden = tasks.map((task, index) => ({ ...task, id: `item-${index + 1}` }));
    try {
      const results = await checkRedlines(hidden, { ask: askAi });
      fixes.forEach((fix, index) => {
        const result = results.get(`item-${index + 1}`);
        show(`${fix.id}: should be ${fix.bad ? "rejected" : "accepted"}. ${result?.reason}`, Boolean(result) && !doubtful(result) && passed(result) !== fix.bad);
      });
      writeFileSync(`.runs/${stamp}-checker.json`, JSON.stringify([...results], null, 2));
    } catch (error) {
      if (!(error instanceof AiError)) throw error;
      show(`NOT TESTED: ${error.title}`, false);
      if (error.code === "daily-limit") break;
    }
    continue;
  }
  const trace = [];
  const { outcome, report } = await runReview(readFileSync(cases[name].file, "utf8"), { onTrace: (step, data) => trace.push({ step, data }) });
  writeFileSync(`.runs/${stamp}-${name}.json`, JSON.stringify({ outcome, report, trace }, null, 2));
  if (!outcome.ok) {
    show(`NOT TESTED: ${outcome.error.title}`, false);
    if (/free limit/.test(outcome.error.title)) break;
    continue;
  }
  for (const [check, ok] of Object.entries(cases[name].checks(outcome.result))) show(check, ok);
  show("every clause was checked", checkedAll(outcome.result));
  for (const clause of outcome.result.clauses)
    console.log(`        ${clause.number}. ${clause.title}: ${clause.findings.map((f) => `${f.label}${f.escalateReason ? "+escalate" : ""} (${f.ruleId ?? "no rule"}: ${f.title})`).join("; ") || "green"}`);
  console.log(`  ${report.calls.total} calls (${report.calls.reviewer} review, ${report.calls.redliner} redline, ${report.calls.checker} check), ${report.retries} retries, ${report.seconds}s, ${report.lookups.length} rule lookups`);
  if (report.problems.length) console.log("  Problems:", report.problems.join(" | "));
}
process.exitCode = failed ? 1 : 0;
