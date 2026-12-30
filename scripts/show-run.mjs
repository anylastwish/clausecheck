// Prints a saved real run from .runs/ in full. Usage: node scripts/show-run.mjs .runs/<file>.json
import { readFileSync } from "node:fs";
const { outcome, report, trace } = JSON.parse(readFileSync(process.argv[2], "utf8"));
for (const clause of outcome.result?.clauses ?? [])
  for (const f of clause.findings) console.log(`\n${clause.number} ${f.label} ${f.ruleId} | ${f.reason}\n  Q: ${f.quote}\n  N: ${f.suggestion}\n  W: ${f.whyLabel}`);
console.log("\n", outcome.result?.details ?? outcome.error, "\n", JSON.stringify(report));
for (const { step, data } of trace) if (/^(redliner|checker)/.test(step)) console.log(`\n${step}: ${JSON.stringify(data)}`);
