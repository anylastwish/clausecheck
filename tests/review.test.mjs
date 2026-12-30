import assert from "node:assert/strict";
import { test } from "node:test";
import { exampleReview as r } from "../src/data/exampleReview.ts";
import * as d from "../src/lib/decisions.ts";
import { diffWords } from "../src/lib/diff.ts";

const items = d.allItems(r);
const byId = (id) => items.find((item) => item.finding.id === id).finding;

test("every quote is exact text from its clause", () => {
  for (const { clause, finding } of items) assert.ok(clause.text.includes(finding.quote), finding.id);
});

test("red always has a suggestion; green always has a reason", () => {
  for (const { finding } of items) if (finding.label === "red") assert.ok(finding.suggestion, finding.id);
  for (const clause of r.clauses) assert.equal(clause.findings.length === 0, clause.greenReason !== null);
});

test("example labels match the agreed list", () => {
  assert.deepEqual(r.clauses.map(d.clauseLabel), ["red", "red", "yellow", "red", "red", "yellow", "green", "green"]);
  const ids = (check) => items.filter(({ finding }) => check(finding)).map(({ finding }) => finding.id);
  assert.deepEqual(ids((f) => f.escalateReason), ["c2-payment", "c4-one-sided", "c5-ownership"]);
  assert.deepEqual(ids((f) => f.label === "yellow"), ["c2-interest", "c3-cap", "c6-jurisdiction"]);
});

test("a clause with red and yellow findings appears under both filters, never green", () => {
  const clause = r.clauses[1];
  assert.ok(d.matchesFilter(clause, "red") && d.matchesFilter(clause, "yellow"));
  assert.ok(!d.matchesFilter(clause, "green"));
});

test("only accepted and edited items change the wording", () => {
  const f = byId("c1-termination");
  assert.equal(d.newWording(f, { kind: "accepted" }), f.suggestion);
  assert.equal(d.newWording(f, { kind: "edited", text: "x" }), "x");
  for (const kind of ["rejected", "legal", "kept"]) assert.equal(d.newWording(f, { kind }), null);
  assert.equal(d.newWording(f, undefined), null);
});

test("typed wording cannot be empty, unchanged or still have a placeholder", () => {
  const f = byId("c6-jurisdiction");
  assert.ok(d.wordingProblem(f, "  "));
  assert.ok(d.wordingProblem(f, f.quote));
  assert.ok(d.wordingProblem(f, f.suggestion));
  assert.equal(d.wordingProblem(f, "The laws of Singapore apply."), null);
});

test("change summary says it is example data and lists undecided items", () => {
  const text = d.changeSummary(r, { "c1-renewal": { kind: "accepted" } }, true);
  assert.match(text, /EXAMPLE DATA/);
  assert.match(text, /7 decisions left/);
  assert.equal(text.match(/Not decided yet/g).length, 7);
});

test("diff marks only the changed words and loses none", () => {
  const f = byId("c2-payment");
  const { before, after } = diffWords(f.quote, f.suggestion);
  assert.deepEqual(before.filter((p) => p.changed).map((p) => p.text), ["15"]);
  assert.deepEqual(after.filter((p) => p.changed).map((p) => p.text), ["30"]);
  for (const { finding } of items.filter((i) => i.finding.suggestion)) {
    const parts = diffWords(finding.quote, finding.suggestion);
    assert.equal(parts.before.map((p) => p.text).join(" "), finding.quote);
    assert.equal(parts.after.map((p) => p.text).join(" "), finding.suggestion);
  }
});
