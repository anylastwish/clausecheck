// What the review page shows after a decision. No key, no quota.
import assert from "node:assert/strict";
import { test } from "node:test";
import saved from "../src/data/savedSample.json" with { type: "json" };
import { allDecided, governingLawText, leadingTitle, labelStates, openText, reviewState } from "../src/lib/decisionView.ts";

const review = saved.result;
const all = review.clauses.flatMap(({ findings }) => findings);
const decideAll = (kind) => Object.fromEntries(all.map(({ id }) => [id, kind === "edited" ? { kind, text: "x" } : { kind }]));
const clause2 = review.clauses[1].findings; // one red, one yellow

test("a label stays open until all its findings are decided, and never turns green", () => {
  assert.deepEqual(labelStates(clause2, {}), [{ label: "red", open: true, decided: [] }, { label: "yellow", open: true, decided: [] }]);
  assert.deepEqual(labelStates(clause2, { "c2-2": { kind: "legal" } }), [{ label: "red", open: true, decided: [] }, { label: "yellow", open: false, decided: ["Waiting for legal"] }]);
  assert.equal(labelStates(clause2, decideAll("accepted")).some(({ label }) => label === "green"), false);
  const clause1 = review.clauses[0].findings; // two red
  assert.deepEqual(labelStates(clause1, { "c1-1": { kind: "accepted" } }), [{ label: "red", open: true, decided: ["Accepted"] }]);
  assert.deepEqual(labelStates(clause1, decideAll("accepted")), [{ label: "red", open: false, decided: ["Accepted (2)"] }]);
});

test("every decision has its own words; rejected and kept both mean the original stays", () => {
  const shown = (kind) => labelStates([clause2[0]], decideAll(kind))[0].decided[0];
  assert.deepEqual(["accepted", "edited", "rejected", "kept", "legal"].map(shown), ["Accepted", "Edited", "Original kept", "Original kept", "Waiting for legal"]);
  assert.equal(openText(clause2, {}), "2 findings still open");
  assert.equal(openText(clause2, decideAll("kept")), "all decided");
});

test("Ready only when nothing is undecided and nothing waits for legal", () => {
  assert.deepEqual(reviewState(review, {}), { text: "In review", ready: false });
  const legal = { ...decideAll("accepted"), "c3-1": { kind: "legal" }, "c6-1": { kind: "legal" } };
  assert.deepEqual(reviewState(review, legal), { text: "2 waiting for legal", ready: false });
  assert.equal(reviewState(review, { ...legal, "c1-1": undefined }).text, "In review");
  assert.deepEqual(reviewState(review, decideAll("rejected")), { text: "Ready", ready: true });
});

test("governing law: a named place, no place named, not checked, no clause", () => {
  assert.equal(governingLawText(review).text, "No place named, see clause 6");
  assert.deepEqual(governingLawText({ ...review, details: { ...review.details, governingLaw: "India" } }), { text: "India", found: true });
  assert.equal(governingLawText({ ...review, clauses: review.clauses.filter(({ id }) => id !== "c6") }).text, "Not found");
  const plain = (title, text, findings = []) => ({ ...review, clauses: [{ id: "c9", number: 9, title, text, findings }] });
  assert.equal(governingLawText(plain("Law", "This contract is governed by the laws of the place we choose.")).text, "No place named, see clause 9");
  assert.equal(governingLawText(plain("Tax", "Each party pays tax in its own jurisdiction.")).text, "Not found");
  assert.equal(governingLawText(plain("Governing Law", "x", [{ id: "u", label: "yellow", ruleId: null, couldNotCheck: true }])).text, "Not checked, see clause 9");
});

test("risk by topic: the most serious title first, then how many more", () => {
  assert.equal(leadingTitle([]), null);
  assert.deepEqual(leadingTitle([clause2[1], clause2[0]]), { title: "Short payment terms", more: 1 });
  assert.deepEqual(leadingTitle(all.filter(({ ruleId }) => !ruleId)), { title: "High late payment interest rate", more: 2 });
});

test("Escalate stays strong while anything in the clause is undecided", () => {
  assert.equal(allDecided(clause2, { "c2-1": { kind: "accepted" } }), false);
  assert.equal(allDecided(clause2, decideAll("kept")), true);
});
