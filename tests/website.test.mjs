// Reading files, safe merging, Word export, retry, limits and the server route. No key, no quota.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { strFromU8, unzipSync, zipSync, strToU8 } from "fflate";
import { changeSummary, mergeRetry, retryableClauses, uncheckedCount } from "../src/lib/decisions.ts";
import { readDocx } from "../src/lib/docx.ts";
import { exportContract, fileName } from "../src/lib/exportContract.ts";
import { readInput } from "../src/lib/readInput.ts";
import { createLimiter } from "../src/lib/reviewLimiter.ts";
import { applyEdits, clauseEdits, wordEdits } from "../src/lib/textEdits.ts";
import { splitContract } from "../src/pipeline/splitter.ts";
import { exampleReview } from "./fixtures/exampleReview.ts";
import { wordFile } from "./fixtures/wordFile.mjs";

const sample = readFileSync("public/sample/vendor-services-agreement.txt", "utf8");
const squash = (text) => text.replace(/\s+/g, " ").trim();
const documentXml = (bytes) => strFromU8(unzipSync(bytes)["word/document.xml"]);
const finding = (id, quote, suggestion = null, more = {}) => ({ id, title: id, ruleId: null, label: suggestion ? "red" : "yellow", escalateReason: null, quote, suggestion, suggestionNote: null, reason: "r", whyLabel: "w", ...more });
const reviewOf = (text, findings) => {
  const split = splitContract(text);
  return { contractName: split.contractName, preamble: split.preamble, details: {}, clauses: split.clauses.map((clause) => ({ ...clause, findings: findings[clause.id] ?? [], greenReason: null })) };
};
const accept = { kind: "accepted" };

// ---------- reading Word files ----------
test("Word: reads text, automatic numbers, tables and accepted tracked changes", () => {
  const { text, warnings } = readDocx(wordFile());
  assert.equal(text, 'Supply Agreement\nMade between Oakfield Ltd. ("Vendor") and Zycus Inc. ("Customer").\n1. Payment\n1.1 Customer shall pay within 10 days of receipt.\n1.2 Late amounts bear low interest.\n2. Exit\nEither party may terminate for convenience upon 7 days\u2019 written notice.\nFee\n100 & tax\n3. Notices\nNotices are sent by email.\tAlways.\n');
  assert.equal(warnings.length, 2);
  assert.match(warnings.join(), /footnotes[\s\S]*tracked changes/);
  assert.deepEqual(splitContract(text).clauses.map(({ number, title }) => `${number} ${title}`), ["1 Payment", "2 Exit", "3 Notices"]);
});

test("Word: text boxes give a warning, once, and are not mixed into the text", () => {
  const box = "<w:p><w:r><w:pict><w:txbxContent><w:p><w:r><w:t>Secret fee</w:t></w:r></w:p></w:txbxContent></w:pict></w:r><w:r><w:t>Hello</w:t></w:r></w:p>";
  const { text, warnings } = readDocx(wordFile({ content: box, notes: false }));
  assert.equal(text, "Hello\n");
  assert.equal(warnings.length, 1);
});

test("Word: bad files give clear messages without contract text", () => {
  const cases = [
    [new Uint8Array(), /empty/],
    [strToU8("just text"), /not a real Word file/],
    [new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]), /password-protected/],
    [wordFile().slice(0, 900), /damaged/],
    [zipSync({ "a.txt": strToU8("x") }), /not a real Word file/],
    [wordFile({ content: "<w:p>", notes: false }), /damaged/],
    [wordFile({ content: "<w:p/>", notes: false }), /No text was found/],
  ];
  for (const [bytes, message] of cases) assert.throws(() => readDocx(bytes), message);
});

test("server check: type, size, length, empty and odd requests", async () => {
  const form = (entries) => Object.entries(entries).reduce((f, [k, v]) => (f.append(k, v), f), new FormData());
  const file = (bytes, name) => new File([bytes], name);
  const title = async (entries) => (await readInput(form(entries))).error?.title;
  assert.equal(await title({ file: file("x", "a.pdf") }), "This file type is not supported");
  assert.equal(await title({ file: file(new Uint8Array(4 * 1024 * 1024 + 1), "a.docx") }), "This file is too large");
  assert.equal(await title({ file: file("x", "a.docx") }), "This file could not be read");
  assert.equal(await title({ file: file("", "a.docx") }), "This file could not be read");
  assert.equal(await title({ text: "  " }), "The contract is empty");
  assert.equal(await title({ text: "a".repeat(50_001) }), "This contract is too long");
  assert.equal(await title({}), "There is no contract");
  assert.equal(await title({ text: "x", only: "c1;drop" }), "This request is not valid");
  assert.deepEqual((await readInput(form({ text: "x", only: "c1,c4" }))).only, ["c1", "c4"]);
  assert.match((await readInput(form({ file: file(wordFile(), "A.DOCX") }))).text, /^Supply Agreement/);
});

// ---------- merging changes ----------
test("word edits rebuild the new text exactly", () => {
  const pairs = [["a b c", "a x c"], ["a b c", "a b c d"], ["a b c", "x a b c"], ["a b c", "c"], ["a b c", "a"], ["a b", "x y z"], ["a  b\nc", "a b d c"], ["a", "a b"], ["one two one two", "two one"]];
  for (const [before, after] of pairs) assert.equal(squash(applyEdits(before, wordEdits(before, after))), after, `${before} -> ${after}`);
  assert.deepEqual(wordEdits("7 days\u2019  notice", "7 days' notice"), []);
});

test("two fixes in one sentence both appear; the same words twice is refused", () => {
  const text = "Vendor owns all data, and Vendor may use such data freely.";
  const clause = { id: "c1", number: 1, title: "Data", text, findings: [finding("a", text, "Customer owns all data, and Vendor may use such data freely."), finding("b", text)], greenReason: null };
  const both = clauseEdits(text, clause, { a: accept, b: { kind: "edited", text: "Vendor owns all data, and Vendor may use such data only for the services." } });
  assert.ok(both.ok && both.combined);
  assert.equal(applyEdits(text, both.edits), "Customer owns all data, and Vendor may use such data only for the services.");
  const clash = clauseEdits(text, clause, { a: accept, b: { kind: "edited", text: "Nobody owns all data, and Vendor may use such data freely." } });
  assert.deepEqual([clash.ok, clash.findings.map(({ id }) => id)], [false, ["a", "b"]]);
});

// ---------- Word export ----------
test("export, sample text: accepted and edited wording in, everything else unchanged", () => {
  const decisions = { "c1-renewal": accept, "c1-termination": accept, "c2-payment": { kind: "rejected" }, "c3-cap": { kind: "legal" }, "c4-one-sided": { kind: "edited", text: "Each party shall <indemnify> & protect the other." } };
  const text = readDocx(exportContract({ kind: "text", text: sample }, exampleReview, decisions)).text;
  const by = Object.fromEntries(exampleReview.clauses.flatMap((c) => c.findings.map((f) => [f.id, f])));
  const wanted = sample
    .replace(by["c1-renewal"].quote, by["c1-renewal"].suggestion)
    .replace(by["c1-termination"].quote, by["c1-termination"].suggestion)
    .replace(by["c4-one-sided"].quote, "Each party shall <indemnify> & protect the other.");
  assert.equal(squash(text), squash(wanted));
  assert.match(text, /30 days prior[\s\S]*30 days' written[\s\S]*within 15 days/);
  assert.doesNotMatch(text, /legal team|decide|ClauseCheck|suggest/i);
});

test("export, no decisions: the wording is the original", () => {
  assert.equal(squash(readDocx(exportContract({ kind: "text", text: sample }, exampleReview, {})).text), squash(sample));
});

test("export, own Word file: only the words change; format, numbers, table and other files stay", () => {
  const original = wordFile();
  const review = reviewOf(readDocx(original).text, {
    c1: [finding("pay", "Customer shall pay within 10 days of receipt.", "Customer shall pay within 30 days of receipt."), finding("late", "Late amounts bear low interest.")],
    c2: [finding("exit", "Either party may terminate for convenience upon 7 days\u2019 written notice.", "Either party may terminate for convenience upon at least 30 days' written notice.")],
  });
  const bytes = exportContract({ kind: "file", bytes: original }, review, { pay: accept, exit: accept, late: { kind: "legal" } });
  const xml = documentXml(bytes);
  assert.match(xml, /<w:b\/><\/w:rPr><w:t xml:space="preserve">30<\/w:t>/); // still bold
  assert.match(xml, /upon at least 30 days\u2019 written notice/); // curly quote kept
  const normal = (x) => x.replace(/ xml:space="preserve"/g, "");
  assert.equal(
    normal(xml).replace(">30<", ">10<").replace("upon at least 30 days", "upon 7 days"),
    normal(documentXml(exportContract({ kind: "file", bytes: original }, review, {}))),
  );
  const [before, after] = [unzipSync(original), unzipSync(bytes)];
  for (const name of Object.keys(before)) if (name !== "word/document.xml") assert.deepEqual(after[name], before[name], name);
  assert.equal(readDocx(bytes).text, readDocx(original).text.replace("10 days", "30 days").replace("upon 7 days", "upon at least 30 days"));
});

test("export, own Word file: rewriting several paragraphs, with a line break", () => {
  const original = wordFile();
  const review = reviewOf(readDocx(original).text, {});
  const clause = review.clauses[0];
  clause.findings = [finding("all", clause.text)];
  const text = readDocx(exportContract({ kind: "file", bytes: original }, review, { all: { kind: "edited", text: "Fees are free.\nReally." } })).text;
  assert.match(text, /Fees are free\.\nReally\./);
  assert.doesNotMatch(text, /10 days|Late amounts/);
  assert.match(text, /2\. Exit[\s\S]*3\. Notices/);
});

test("file name is safe", () => {
  assert.equal(fileName('Deal: "A/B" 2026'), "deal-a-b-2026-reviewed.docx");
  assert.equal(fileName("//"), "contract-reviewed.docx");
});

// ---------- retry ----------
test("retry replaces only unchecked clauses and keeps decisions", () => {
  const unchecked = (id) => finding(`${id}-unchecked`, "x", null, { couldNotCheck: true });
  const clause = (id, findings) => ({ id, number: 1, title: id, text: "x", findings, greenReason: null });
  const now = { contractName: "n", preamble: "", details: { vendor: null, term: "1 year" }, problem: { title: "busy" }, clauses: [clause("c1", [finding("c1-1", "x", "y")]), clause("c2", [unchecked("c2")]), clause("c3", [unchecked("c3")])] };
  const retry = { ...now, details: { vendor: "V", term: "9 years" }, problem: null, clauses: [clause("c1", []), clause("c2", []), clause("c3", [])] };
  const touched = (id) => id === "c3-unchecked" || id === "c1-1";
  assert.deepEqual(retryableClauses(now, touched).map(({ id }) => id), ["c2"]);
  const merged = mergeRetry(now, retry, touched);
  assert.deepEqual(merged.clauses.map(({ findings }) => findings.length), [1, 0, 1]);
  assert.deepEqual([merged.details, merged.problem, uncheckedCount(merged)], [{ vendor: "V", term: "1 year" }, null, 1]);
});

test("change summary: open points first, risks left after a fix, saved example marked", () => {
  const review = structuredClone(exampleReview);
  review.clauses[4].findings[0].remainingRisk = "Vendor may still use it.";
  const text = changeSummary(review, { "c5-ownership": accept, "c3-cap": { kind: "legal" } }, true);
  assert.match(text, /SAVED EXAMPLE/);
  assert.match(text, /NOT DECIDED YET[^\n]*: 6[\s\S]*WAITING FOR LEGAL[^\n]*: 1[\s\S]*CHANGED IN THE WORD FILE: 1[\s\S]*Still open after this change: Vendor may still use it\./);
  assert.doesNotMatch(changeSummary(review, {}, false), /SAVED EXAMPLE/);
});

// ---------- quota protection ----------
test("limiter: one at a time per visitor, hourly limit, busy server, lost runs", () => {
  let time = 0;
  const start = createLimiter({ perHour: 3, runningAtOnce: 2, longestRunMs: 1000 }, () => time);
  const first = start("a");
  assert.match(start("a").title, /already running/);
  const other = start("b");
  assert.match(start("c").title, /busy/);
  first.release();
  first.release();
  assert.ok(start("a").ok);
  time = 1001; // the last run never reported back
  const third = start("a");
  assert.ok(third.ok);
  third.release();
  assert.match(start("a").title, /hourly limit/);
  other.release();
  time = 3_600_001;
  assert.ok(start("a").ok);
});
