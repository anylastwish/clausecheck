// Reviews one contract with the real AI and prints every step.
// Usage: npm run review -- path/to/contract.txt   (default: the sample contract)
import { readFileSync } from "node:fs";
import { clauseLabel } from "../src/lib/decisions.ts";
import { runReview } from "../src/pipeline/run.ts";

const file = process.argv[2] ?? "public/sample/vendor-services-agreement.txt";
const started = Date.now();
let last = {};
const { outcome, report } = await runReview(readFileSync(file, "utf8"), {
  onProgress: (now) => {
    for (const step in now) if (now[step] !== last[step] && now[step] !== "waiting") console.log(`${((Date.now() - started) / 1000).toFixed(1).padStart(6)}s  ${step}: ${now[step]}`);
    last = now;
  },
});
console.log("\nTool calls to lookup_rules:");
for (const { clauses, topics } of report.lookups) console.log(`  clauses ${clauses.join(", ")} -> ${topics.join(", ")}`);
if (outcome.ok) {
  for (const clause of outcome.result.clauses) {
    console.log(`\n${clause.number}. ${clause.title}  [${clauseLabel(clause).toUpperCase()}]${clause.greenReason ? `  ${clause.greenReason}` : ""}`);
    for (const f of clause.findings) {
      console.log(`  ${f.label.toUpperCase()}${f.escalateReason ? " + ESCALATE" : ""}: ${f.title} (${f.ruleId ?? "no rule"})\n    Reason: ${f.reason}\n    Quote:  ${f.quote}`);
      if (f.suggestion) console.log(`    New:    ${f.suggestion}`);
      console.log(`    Why:    ${f.whyLabel}`);
    }
  }
  console.log("\nDetails:", JSON.stringify(outcome.result.details, null, 2));
} else console.log(`\nERROR: ${outcome.error.title}\n${outcome.error.message}`);
console.log(`\nCalls: ${JSON.stringify(report.calls)}  Time: ${report.seconds}s (Vercel's free limit is 300s)`);
if (report.problems.length) console.log("Problems:", report.problems);
