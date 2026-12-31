// Facts the landing page shows. No key, no quota.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { playbookRules } from "../src/data/playbook.ts";
import saved from "../src/data/savedSample.json" with { type: "json" };
import { daysIn, demoLabel, withDays } from "../src/lib/noticeDemo.ts";

const sample = readFileSync("public/sample/vendor-services-agreement.txt", "utf8");
const findings = saved.result.clauses.flatMap((clause) => clause.findings);
const quote = (rule) => findings.find(({ ruleId }) => ruleId === rule).quote;

test("each of the 7 rules has a real sentence from the sample contract", () => {
  assert.equal(playbookRules.length, 7);
  for (const { id } of playbookRules) assert.ok(sample.includes(quote(id)), id);
});

test("rules that need a person say why, and red ones have a suggestion", () => {
  for (const rule of playbookRules) {
    const finding = findings.find(({ ruleId }) => ruleId === rule.id);
    if (finding.label === "yellow") assert.ok(rule.ambiguity, rule.id);
    else assert.ok(finding.suggestion, rule.id);
  }
  assert.deepEqual(playbookRules.filter(({ ambiguity }) => ambiguity).map(({ id }) => id), ["liability", "governing-law"]);
});

test("slider: starts at the contract's own numbers, turns at 30, keeps the sentence", () => {
  assert.deepEqual([daysIn(quote("termination")), daysIn(quote("payment"))], [7, 15]);
  assert.deepEqual([1, 29, 30, 60].map(demoLabel), ["red", "red", "green", "green"]);
  assert.equal(withDays(quote("termination"), 7), quote("termination"));
  assert.equal(withDays(quote("termination"), 30), "Either party may terminate for convenience upon 30 days' written notice.");
  assert.equal(withDays(quote("termination"), 1), "Either party may terminate for convenience upon 1 day's written notice.");
  assert.equal(withDays(quote("payment"), 1), "Customer shall pay all invoiced amounts within 1 day of receipt.");
});

test("the risky terms in the problem section are in the sample contract", () => {
  for (const term of ["10 days", "7 days", "15 days", "2%"]) assert.ok(sample.includes(term), term);
});
