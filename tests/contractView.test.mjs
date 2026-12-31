// The Contract view: what is highlighted, and which wording is shown.
import assert from "node:assert/strict";
import { test } from "node:test";
import { contractClause } from "../src/lib/contractView.ts";
import { applyEdits, clauseEdits } from "../src/lib/textEdits.ts";
import saved from "../src/data/savedSample.json" with { type: "json" };

const finding = (id, quote, suggestion = null) => ({ id, title: id, ruleId: null, label: suggestion ? "red" : "yellow", quote, suggestion });
const clause = (text, findings) => ({ id: "c", number: 1, title: "C", text, findings, greenReason: null });
const accept = { kind: "accepted" };
const original = ({ parts }) => parts.map((part) => (part.kind === "text" ? part.text : part.original)).join("");
const shown = ({ parts }) =>
  parts.map((part) => (part.kind === "text" ? part.text : (part.changed?.map(({ text }) => text).join("") ?? part.original))).join("");

test("saved sample: every quote is highlighted and no word of the contract is lost", () => {
  for (const item of saved.result.clauses) {
    const view = contractClause(item, {});
    assert.equal(original(view), item.text);
    assert.deepEqual(view.unplaced, []);
    assert.equal(view.parts.flatMap((part) => (part.kind === "flagged" ? part.findings : [])).length, item.findings.length);
  }
});

test("saved sample: accepted wording is shown in place, the same as in the Word file", () => {
  const decisions = Object.fromEntries(saved.result.clauses.flatMap((c) => c.findings.filter((f) => f.suggestion).map((f) => [f.id, accept])));
  for (const item of saved.result.clauses) {
    const view = contractClause(item, decisions);
    assert.equal(shown(view), applyEdits(item.text, clauseEdits(item.text, item, decisions).edits));
    assert.equal(original(view), item.text);
  }
});

test("a quote that is missing, or that appears twice, is listed and never highlighted", () => {
  const view = contractClause(clause("Pay in 5 days. Ship in May. Pay in 5 days.", [finding("twice", "Pay in 5 days."), finding("missing", "Pay in 9 days."), finding("once", "Ship in May.")]), {});
  assert.deepEqual(view.unplaced.map(({ id }) => id), ["twice", "missing"]);
  assert.deepEqual(view.parts.filter(({ kind }) => kind === "flagged").map((part) => part.original), ["Ship in May."]);
});

test("overlapping findings share one passage; two changes to the same words show the original", () => {
  const text = "Vendor owns all data, and Vendor may use it.";
  const item = clause(text, [finding("a", text, "Customer owns all data, and Vendor may use it."), finding("b", "Vendor may use it.", "Vendor may not use it.")]);
  const both = contractClause(item, { a: accept, b: accept });
  assert.equal(both.parts.length, 1);
  assert.deepEqual(both.parts[0].findings.map(({ id }) => id), ["a", "b"]);
  assert.equal(shown(both), "Customer owns all data, and Vendor may not use it.");
  const clash = contractClause(item, { a: accept, b: { kind: "edited", text: "Vendor may use it." }, });
  assert.equal(shown(clash), "Customer owns all data, and Vendor may use it.");
  const conflict = contractClause(clause(text, [finding("a", text), finding("b", text)]), { a: { kind: "edited", text: "X owns all data, and Vendor may use it." }, b: { kind: "edited", text: "Y owns all data, and Vendor may use it." } });
  assert.deepEqual([conflict.parts[0].conflict, conflict.parts[0].changed], [true, null]);
});
