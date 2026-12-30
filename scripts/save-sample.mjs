// Turns one real, complete sample run from .runs/ into the saved example shown when the AI fails.
// Usage: node scripts/save-sample.mjs .runs/<time>-sample.json
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
const file = process.argv[2];
const { outcome } = JSON.parse(readFileSync(file, "utf8"));
if (!basename(file).endsWith("-sample.json") || !outcome.ok || outcome.result.problem) throw new Error("Only a complete sample run can be saved.");
const recordedOn = new Date(basename(file).slice(0, 10)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
writeFileSync("src/data/savedSample.json", `${JSON.stringify({ recordedOn, result: outcome.result }, null, 2)}\n`);
console.log("saved", recordedOn);
