// Code parts of the engine, with a scripted fake AI. No key, no quota, no internet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { playbookRules } from "../src/data/playbook.ts";
import { AiError } from "../src/lib/ai.ts";
import { partyNameCheck, rulebookNames } from "../src/pipeline/partyNames.ts";
import { runReview } from "../src/pipeline/run.ts";
import { splitContract } from "../src/pipeline/splitter.ts";
import { verifyQuote } from "../src/pipeline/verifyQuote.ts";
import { lookupRulesTool } from "../src/tools/lookupRules.ts";

const titles = (text) => splitContract(text).clauses?.map(({ number, title }) => `${number} ${title}`);
const details = { vendor: null, customer: null, term: null, renewal: null, payment: null, liabilityCap: null, governingLaw: null };

// ---------- splitter ----------
test("splitter: numbering styles, headings on their own line, blank lines", () => {
  const want = ["1 Payment", "2 Data Use"];
  for (const text of [
    "Deal\n\n1. Payment. Customer shall pay.\n\n2. Data Use. Data is safe.",
    "1) Payment\nCustomer shall pay.\n\n\n\n2) Data Use\n\nData is safe.",
    "Section 1: Payment\r\nCustomer shall pay.\r\nSection 2: Data Use\r\nData is safe.",
    "ARTICLE 1 PAYMENT\nCustomer shall pay.\nARTICLE 2 DATA USE\nData is safe.",
    "## 1. Payment\nCustomer shall pay.\n## 2. Data Use\nData is safe.",
    "Service Deal\nBetween A and B.\n\nPayment\nCustomer shall pay.\n\nData Use\nData is safe.",
  ]) assert.deepEqual(titles(text)?.map((t) => t.toLowerCase()), want.map((t) => t.toLowerCase()), text);
});

test("splitter: sub-clauses and wrapped lines stay inside their clause", () => {
  const { clauses } = splitContract("1. Payment\n1.1 Customer shall pay within\n30 days of receipt.\n1.2 Interest is 1%.\n2. Law\nThe law of X applies.");
  assert.equal(clauses.length, 2);
  assert.match(clauses[0].text, /1\.1[\s\S]*30 days[\s\S]*1\.2/);
});

test("splitter: a clause without a title keeps its whole sentence", () => {
  const { clauses } = splitContract("1. The Customer shall pay. It is due soon.\n2. The Vendor shall deliver.");
  assert.equal(clauses[0].title, "Clause 1");
  assert.equal(clauses[0].text, "The Customer shall pay. It is due soon.");
});

test("splitter: every word of every test contract is kept", () => {
  for (const file of ["public/sample/vendor-services-agreement.txt", "tests/contracts/clean.txt", "tests/contracts/vague.txt", "tests/contracts/hidden-instruction.txt"]) {
    const text = readFileSync(file, "utf8");
    const split = splitContract(text);
    const rebuilt = `${split.contractName}${split.preamble}${split.clauses.map((c) => `${c.number}.${c.title}.${c.text}`).join("")}`;
    assert.equal(rebuilt.replace(/\s/g, "").toLowerCase(), text.replace(/\s/g, "").toLowerCase(), file);
  }
});

test("splitter: unreliable contracts give a clear error", () => {
  for (const text of ["", "Just one long paragraph about paying money.", "1. A. x\n2. B. y\n4. D. z", "1. A\nlist:\n1. one\n2. two\n2. B\ny"]) {
    const result = splitContract(text);
    assert.equal(result.ok, false, text);
    assert.ok(result.message.length > 10);
  }
});

// ---------- quote check ----------
test("quote check: forgives spacing and quote marks only", () => {
  const clause = "Upon 7  days\u2019 written\nnotice, the \u201CVendor\u201D may stop.";
  const found = verifyQuote(clause, "7 days' written notice, the \"Vendor\"");
  assert.equal(found.exact, "7  days\u2019 written\nnotice, the \u201CVendor\u201D");
  for (const wrong of ["8 days' written notice", "7 Days' written notice", "7 days written notice", "", "Up"]) assert.equal(verifyQuote(clause, wrong).found, false, wrong);
  assert.equal(verifyQuote("pay now. pay now.", "pay now.").once, false);
});

// ---------- lookup tool ----------
test("lookup tool: returns exact rules, logs the call, refuses unknown topics", () => {
  const log = [];
  const tool = lookupRulesTool((entry) => log.push(entry.topics));
  const [rule] = tool.run({ topics: ["payment", "payment"] });
  assert.equal(rule.rule, playbookRules.find(({ id }) => id === "payment").rule);
  assert.deepEqual(log, [["payment"]]);
  for (const bad of [{}, { topics: [] }, { topics: ["cheese"] }]) assert.throws(() => tool.run(bad));
  assert.equal(log.length, 1);
});

// ---------- whole engine with a fake AI ----------
const contract = [
  "Test Deal",
  "1. Exit. Either party may terminate for convenience upon 7 days' written notice.",
  "2. Law. This Agreement is governed by the laws of the Vendor's home.",
  "3. Cap. Vendor's liability shall not exceed 3 months of fees.",
  "4. Notices. Notices shall be sent by email.",
  "5. Late fees. Late amounts cost 2% per month.",
].join("\n\n");
const quotes = Object.fromEntries(splitContract(contract).clauses.map((c) => [c.id, c.text]));
const finding = (id, rule, verdict = "broken", quote = quotes[id]) => ({ title: "t", quote, rule, problem: "p", verdict });
const goodAnswer = () => [
  { id: "c1", topics: ["termination"], vendorGains: [], findings: [finding("c1", "termination")] },
  { id: "c2", topics: ["governing-law"], vendorGains: [], findings: [finding("c2", "governing-law")] },
  { id: "c3", topics: ["liability"], vendorGains: [], findings: [finding("c3", "liability")] },
  { id: "c4", topics: [], vendorGains: [], findings: [] },
  { id: "c5", topics: [], vendorGains: [], findings: [finding("c5", "no-rule", "unclear")] },
];

function fakeAi({ review = goodAnswer(), lookup = ["termination", "governing-law", "liability"], fix, check } = {}) {
  const sent = [];
  const ask = async (request) => {
    request.onRequest?.();
    const input = JSON.parse(request.input);
    let data;
    const toolCalls = [];
    if (request.tools) {
      if (review instanceof Error) throw review;
      if (lookup.length) {
        request.tools[0].run({ topics: lookup });
        toolCalls.push({ name: "lookup_rules", args: { topics: lookup } });
      }
      const ids = input.clauses.map(({ id }) => id);
      data = { clauses: review.filter(({ id }) => ids.includes(id)), details: { ...details, vendor: "Ghost Ltd", term: "99 months", payment: "7 days" } };
    } else if ("rule" in input.items[0] && "newWording" in input.items[0]) {
      sent.push({ agent: "checker", input });
      if (check instanceof Error) throw check;
      data = { items: input.items.flatMap((item) => (check ? check(item) : [{ id: item.id, reason: "ok", originalSays: "o", original: "breaks-rule", remainingRisk: null, requirements: [{ requirement: "r", metBy: "m", met: true }], nothingElseChanged: true, clear: true }])) };
    } else {
      sent.push({ agent: "redliner", input });
      if (fix instanceof Error) throw fix;
      data = { items: input.items.flatMap((item) => (fix ? fix(item) : [{ id: item.id, newWording: item.mode === "draft" ? "The laws of [agreed neutral jurisdiction] apply." : item.original.replace("7", "30") }])) };
    }
    return { data: request.parse(data), toolCalls, requests: 1, tokens: 0, model: "fake" };
  };
  return { ask, sent };
}
const labels = ({ outcome }) => outcome.result.clauses.map(({ findings }) => (findings.length ? findings.map(({ label }) => label[0]).join("") : "g")).join(" ");
const first = ({ outcome }, index) => outcome.result.clauses[index].findings[0];

test("decision: red, yellow and green for the right reasons", async () => {
  const run = await runReview(contract, fakeAi());
  assert.equal(labels(run), "r y y g y");
  assert.match(first(run, 0).suggestion, /30 days/);
  assert.match(first(run, 1).suggestion, /\[agreed neutral/);
  assert.match(first(run, 1).suggestionNote, /Draft only/);
  assert.match(first(run, 2).whyLabel, /only a maximum/);
  assert.equal(first(run, 4).ruleId, null);
  assert.ok(first(run, 0).checks.every(({ passed }) => passed));
});

test("details that are not in the contract are dropped", async () => {
  const { outcome } = await runReview(contract, fakeAi());
  assert.deepEqual([outcome.result.details.vendor, outcome.result.details.term, outcome.result.details.payment], [null, null, "7 days"]);
});

test("escalate only on the three serious breaches", async () => {
  const text = "D\n1. Pay. Customer shall pay in 5 days of receipt.\n2. Data. Vendor owns all data.\n3. Indemnity. Customer shall indemnify Vendor.\n4. Exit. Terminate for convenience on 7 days notice.";
  const q = splitContract(text).clauses;
  const rules = ["payment", "data-ownership", "indemnification", "termination"];
  const review = q.map((c, i) => ({ id: c.id, topics: [rules[i]], vendorGains: [], findings: [finding(c.id, rules[i], "broken", c.text)] }));
  const run = await runReview(text, fakeAi({ review, lookup: rules, fix: ({ id }) => [{ id, newWording: "better" }] }));
  assert.equal(labels(run), "r r r r");
  assert.deepEqual(run.outcome.result.clauses.map((c) => Boolean(c.findings[0].escalateReason)), [true, true, true, false]);
});

test("invented quote, unclear verdict and unread rule all become yellow", async () => {
  const change = (part) => goodAnswer().map((c) => (c.id === "c1" ? { ...c, findings: [{ ...c.findings[0], ...part }] } : c));
  const invented = await runReview(contract, fakeAi({ review: change({ quote: "upon 9 days' written notice" }) }));
  assert.equal(first(invented, 0).label, "yellow");
  assert.equal(first(invented, 0).quote, quotes.c1);
  assert.equal(first(await runReview(contract, fakeAi({ review: change({ verdict: "unclear" }) })), 0).label, "yellow");
  assert.equal(first(await runReview(contract, fakeAi({ lookup: ["liability", "governing-law"] })), 0).label, "yellow");
});

test("skipped clause becomes yellow 'Could not be checked'", async () => {
  const run = await runReview(contract, fakeAi({ review: goodAnswer().filter(({ id }) => id !== "c4") }));
  assert.equal(labels(run), "r y y y y");
  assert.equal(first(run, 3).title, "Could not be checked");
});

test("green needs proof: silence about a topic the clause mentions is yellow", async () => {
  const silent = goodAnswer().map(({ id }) => ({ id, topics: [], vendorGains: [], findings: [] }));
  assert.equal(labels(await runReview(contract, fakeAi({ review: silent }))), "y y y g g");
  const says = goodAnswer().map((c) => (c.id === "c3" || c.id === "c1" ? { ...c, findings: [] } : c));
  const run = await runReview(contract, fakeAi({ review: says }));
  assert.equal(labels(run), "g y y g y"); // liability is never green
});

test("checker fails once: one retry with the reason; twice: yellow without the bad wording", async () => {
  const no = (item) => [{ id: item.id, reason: "still 15 days", originalSays: "o", original: "breaks-rule", remainingRisk: null, requirements: [{ requirement: "a", metBy: "m", met: true }, { requirement: "b", metBy: "not stated", met: false }], nothingElseChanged: true, clear: true }];
  const yes = (item) => [{ id: item.id, reason: "ok", originalSays: "o", original: "breaks-rule", remainingRisk: null, requirements: [{ requirement: "r", metBy: "m", met: true }], nothingElseChanged: true, clear: true }];
  let count = 0;
  const fix = (item) => [{ id: item.id, newWording: item.mode === "draft" ? "x" : item.original.replace("7", item.refusedBecause ? "30" : "15") }];
  const once = fakeAi({ fix, check: (item) => (count++ === 0 ? no(item) : yes(item)) });
  const saved = await runReview(contract, once);
  assert.equal(first(saved, 0).label, "red");
  assert.equal(once.sent.filter(({ agent }) => agent === "redliner")[1].input.items[0].refusedBecause, "still 15 days");
  const twice = fakeAi({ fix, check: no });
  const lost = await runReview(contract, twice);
  assert.equal(first(lost, 0).label, "yellow");
  assert.equal(first(lost, 0).suggestion, null);
  assert.equal(twice.sent.filter(({ agent }) => agent === "checker").length, 2);
});

test("refused wording that comes back unchanged is not checked again", async () => {
  let count = 0;
  const flips = fakeAi({ check: (item) => [{ id: item.id, reason: "x", originalSays: "o", original: "breaks-rule", remainingRisk: null, requirements: [{ requirement: "r", metBy: "m", met: count++ > 0 }], nothingElseChanged: true, clear: true }] });
  const run = await runReview(contract, flips);
  assert.equal(first(run, 0).label, "yellow");
  assert.equal(flips.sent.filter(({ agent }) => agent === "checker").length, 1);
});

test("two halves of one breach become one finding over the whole passage", async () => {
  const text = "D\n1. Cover. Customer shall indemnify Vendor. Vendor shall not indemnify Customer.\n2. Notices. By email.";
  const half = (quote, problem) => ({ ...finding("c1", "indemnification", "broken", quote), problem });
  const review = [
    { id: "c1", topics: ["indemnification"], vendorGains: [], findings: [half("Vendor shall not indemnify Customer.", "B."), half("Customer shall indemnify Vendor.", "A.")] },
    { id: "c2", topics: [], vendorGains: [], findings: [] },
  ];
  const run = await runReview(text, fakeAi({ review, lookup: ["indemnification"], fix: ({ id }) => [{ id, newWording: "Each party shall indemnify the other." }] }));
  assert.equal(labels(run), "r g");
  assert.equal(first(run, 0).quote, "Customer shall indemnify Vendor. Vendor shall not indemnify Customer.");
});

const gain = (quote, rule = "no-rule", harmful = true) => ({ what: `may ${quote}`, quote, rule, harmful });
const withGains = (gains) => goodAnswer().map((c) => ({ ...c, vendorGains: gains[c.id] ?? [] }));

test("a harmful gain outside every finding becomes its own yellow finding", async () => {
  const text = contract.replace("sent by email.", "sent by email. Vendor may sell data.");
  const run = await runReview(text, fakeAi({ review: withGains({ c4: [gain("Vendor may sell data."), gain("sell data")], c5: [gain("cost 2% per month")], c3: [gain("words that are not there")] }) }));
  assert.equal(labels(run), "r y y y y");
  assert.equal(first(run, 3).quote, "Vendor may sell data.");
});

test("a gain that still stands after a fix gives a warning beside the suggestion", async () => {
  const stands = await runReview(contract, fakeAi({ review: withGains({ c1: [gain("terminate for convenience")] }) }));
  assert.equal(labels(stands), "ry y y g y");
  assert.match(first(stands, 0).remainingRisk, /terminate/);
  // Same rule, or words that the fix removed: solved.
  const solved = await runReview(contract, fakeAi({ review: withGains({ c1: [gain("terminate for convenience", "termination"), gain("upon 7 days' written")] }) }));
  assert.equal(labels(solved), "r y y g y");
  // The ownership rule says nothing about use, so naming that rule does not settle it.
  const partial = await runReview(contract, fakeAi({ review: withGains({ c4: [gain("sent by email", "data-ownership"), gain("sent by email", "payment")] }) }));
  assert.equal(labels(partial), "r y y y y");
});

test("Checker doubts the breach itself: yellow at once, without a retry", async () => {
  const check = (item) => [{ id: item.id, reason: "x", originalSays: "It is vague.", original: "too-vague-to-say", remainingRisk: null, requirements: [{ requirement: "r", metBy: "m", met: false }], nothingElseChanged: true, clear: true }];
  const ai = fakeAi({ check });
  const run = await runReview(contract, ai);
  assert.equal(first(run, 0).label, "yellow");
  assert.match(first(run, 0).whyLabel, /disagree/);
  assert.equal(ai.sent.length, 2);
});

test("a risk the Checker sees in the new wording is not lost", async () => {
  const check = (item) => [{ id: item.id, reason: "ok", originalSays: "o", original: "breaks-rule", requirements: [{ requirement: "r", metBy: "m", met: true }], nothingElseChanged: true, clear: true, remainingRisk: "still sells data" }];
  const run = await runReview(contract, fakeAi({ check }));
  assert.equal(labels(run), "ry y y g y");
  assert.equal(first(run, 0).remainingRisk, "still sells data");
});

test("retry: only the given clauses are reviewed; an AI failure in a fix can be retried", async () => {
  const run = await runReview(contract, { ...fakeAi(), only: ["c1", "c5"] });
  assert.deepEqual(run.outcome.result.clauses.map(({ id }) => id), ["c1", "c5"]);
  assert.equal(run.outcome.result.problem, null);
  assert.equal((await runReview(contract, { ...fakeAi(), only: ["c99"] })).outcome.ok, false);
  const broken = await runReview(contract, fakeAi({ check: new AiError("busy") }));
  assert.equal(first(broken, 0).couldNotCheck, true);
  assert.match(broken.outcome.result.problem.title, /busy/);
});

test("cancel stops the review at once", async () => {
  const cancel = new AbortController();
  let calls = 0;
  const ask = (request) => {
    calls++;
    return new Promise((_, reject) => request.signal.addEventListener("abort", () => reject(new AiError("out-of-time"))));
  };
  setTimeout(() => cancel.abort(), 20);
  const { outcome } = await runReview(contract, { ask, signal: cancel.signal });
  assert.equal(outcome.ok, false);
  assert.equal(calls, 2);
});

test("a doubt about the same words joins the clear breach of that rule", async () => {
  const review = goodAnswer().map((c) => (c.id === "c1" ? { ...c, findings: [finding("c1", "termination", "unclear"), finding("c1", "termination")] } : c));
  const run = await runReview(contract, fakeAi({ review }));
  assert.equal(labels(run), "r y y g y");
});

test("two separate liability problems stay separate", async () => {
  const text = "D\n1. Cap. Liability is capped at 3 months. Vendor is not liable for indirect damages.\n2. Notices. By email.";
  const review = [
    { id: "c1", topics: ["liability"], vendorGains: [], findings: [finding("c1", "liability", "unclear", "Liability is capped at 3 months."), finding("c1", "liability", "unclear", "Vendor is not liable for indirect damages.")] },
    { id: "c2", topics: [], vendorGains: [], findings: [] },
  ];
  assert.equal(labels(await runReview(text, fakeAi({ review, lookup: ["liability"] }))), "yy g");
});

test("the Checker sees only original, new wording and rule", async () => {
  const ai = fakeAi();
  await runReview(contract, ai);
  const [item] = ai.sent.find(({ agent }) => agent === "checker").input.items;
  assert.deepEqual(Object.keys(item).sort(), ["id", "newWording", "original", "rule"]);
});

test("Checker silence, Checker error and Redliner error become yellow", async () => {
  for (const broken of [{ check: () => [] }, { check: new AiError("busy") }, { fix: new AiError("busy") }, { fix: () => [] }]) {
    const run = await runReview(contract, fakeAi(broken));
    assert.equal(first(run, 0).label, "yellow");
    assert.equal(first(run, 0).suggestion, null);
  }
});

test("a governing law draft that names a real place is thrown away", async () => {
  const fix = (item) => [{ id: item.id, newWording: item.mode === "draft" ? "The laws of France apply." : item.original.replace("7", "30") }];
  const run = await runReview(contract, fakeAi({ fix }));
  assert.equal(first(run, 1).label, "yellow");
  assert.equal(first(run, 1).suggestion, null);
});

// ---------- party names in new wording ----------
const parties = 'This Agreement is between Fernhill Data Services Pvt. Ltd. ("Vendor") and Globex Corp. ("Customer").';
const dataClause = "All data is owned by Vendor.";

test("party names: a real name the clause does not use is refused, the contract's own terms are fine", () => {
  const check = partyNameCheck(parties, { vendor: null, customer: null }, "Data stays with Initech (or its customer). Pay Net 30.");
  assert.equal(check("All data is owned by Customer.", dataClause), null); // "Customer" is not in the clause, but the contract defines it
  assert.equal(check("All data is owned by Globex.", dataClause), "Globex");
  assert.equal(check("All data is owned by GLOBEX's group.", dataClause), "Globex");
  assert.equal(check("All data is owned by Globex Corp.", dataClause), "Globex Corp");
  assert.equal(check("Fernhill owns nothing.", dataClause), "Fernhill");
  assert.equal(check("All data is owned by Initech.", dataClause), "Initech"); // only the rulebook uses this name
  assert.equal(check("All data is owned by Client.", dataClause), "Client"); // this contract never says Client
  assert.equal(check("All data is owned by Globex.", "Vendor owns the data of Globex."), null);
  assert.equal(check("This Agreement and the Services stay. Payment is Net 30.", dataClause), null);
});

test("party names: contracts without labels, with a name as label, or with an ordinary word as name", () => {
  const none = { vendor: null, customer: null };
  const plain = partyNameCheck("Made by Globex Inc., a Delaware company, and Fernhill.", { ...none, vendor: "Fernhill" }, "");
  assert.equal(plain("Globex owns it.", "Fernhill owns it."), "Globex");
  assert.equal(plain("Fernhill pays.", "Globex pays."), "Fernhill");
  assert.equal(partyNameCheck('Between Globex Inc. ("Globex") and Fernhill Ltd. ("Fernhill").', none, "")("Globex owns it.", "Fernhill owns it."), null);
  assert.equal(partyNameCheck('Between Data Systems Ltd. ("Vendor") and Globex Inc. ("Customer"). Vendor keeps data.', none, "")("Data is owned by Customer.", "Vendor keeps it."), null);
  assert.deepEqual(rulebookNames("Data ownership: all data stays with Initech. Pay Net 30. The customer (Globex) decides: Giving notice is free."), ["Initech", "Globex"]);
});

const named = `Deal\n${parties}\n1. Data. ${dataClause}\n2. Law. The laws of Vendor's home apply to governing law.`;
const namedReview = splitContract(named).clauses.map((c, i) => {
  const rule = ["data-ownership", "governing-law"][i];
  return { id: c.id, topics: [rule], vendorGains: [], findings: [finding(c.id, rule, "broken", c.text)] };
});
const namedAi = (names, more = {}) => fakeAi({
  review: namedReview,
  lookup: ["data-ownership", "governing-law"],
  fix: (item) => {
    const name = item.refusedBecause ? names[1] : names[0];
    return [{ id: item.id, newWording: item.mode === "draft" ? `${name} accepts the laws of [agreed neutral jurisdiction].` : `All data is owned by ${name}.` }];
  },
  ...more,
});
const agents = (ai, agent) => ai.sent.filter((call) => call.agent === agent);

test("wrong party name: the Redliner is asked once more, and the good wording is used", async () => {
  const ai = namedAi(["Globex", "Customer"]);
  const run = await runReview(named, ai);
  assert.equal(labels(run), "r y");
  assert.equal(first(run, 0).suggestion, "All data is owned by Customer.");
  assert.match(first(run, 1).suggestion, /^Customer accepts/);
  assert.equal(agents(ai, "redliner").length, 2);
  assert.match(agents(ai, "redliner")[1].input.items[0].refusedBecause, /"Globex"/);
  assert.equal(agents(ai, "checker").length, 1); // the refused wording never reached the Checker
});

test("wrong party name twice: no fix is shown and a person decides", async () => {
  for (const names of [["Globex", "Globex"], ["Globex", "Fernhill"]]) {
    const ai = namedAi(names);
    const run = await runReview(named, ai);
    assert.equal(labels(run), "y y");
    assert.deepEqual([first(run, 0).suggestion, first(run, 1).suggestion], [null, null]);
    assert.match(first(run, 0).whyLabel, /A person should decide.*uses the name/);
    assert.equal(first(run, 0).couldNotCheck, undefined); // a decision, not a failed check
    assert.deepEqual([agents(ai, "redliner").length, agents(ai, "checker").length], [2, 0]);
  }
});

test("nothing reviewed at all: a clear error, not a page of guesses", async () => {
  const { outcome } = await runReview(contract, fakeAi({ review: new AiError("daily-limit") }));
  assert.equal(outcome.ok, false);
  assert.match(outcome.error.title, /free limit/);
});

test("one failing group does not hide the others", async () => {
  const ai = fakeAi();
  const ask = async (request) => {
    if (request.tools && request.input.includes('"c5"')) throw new AiError("busy");
    return ai.ask(request);
  };
  const run = await runReview(contract, { ask });
  assert.equal(labels(run), "r y y g y");
  assert.equal(first(run, 4).title, "Could not be checked");
});

test("time limit: finished clauses stay, open work becomes yellow", async () => {
  const ai = fakeAi();
  const ask = (request) =>
    request.tools
      ? ai.ask(request)
      : new Promise((_, reject) => request.signal.addEventListener("abort", () => reject(new AiError("out-of-time"))));
  const keepAlive = setTimeout(() => {}, 5000);
  const run = await runReview(contract, { ask, timeLimitMs: 100 });
  clearTimeout(keepAlive);
  assert.equal(labels(run), "y y y g y");
  assert.match(JSON.stringify(first(run, 0).checks), /too long/);
});

test("time limit holds even when the AI never answers and ignores the stop signal", async () => {
  const before = Date.now();
  // Like Google's SDK when Node loses the signal: only our own timers can end this.
  const { createAi } = await import("../src/lib/ai.ts");
  const never = createServer(() => {});
  await new Promise((resolve) => never.listen(0, "127.0.0.1", resolve));
  const ask = createAi({ apiKey: "k", model: "m", baseUrl: `http://127.0.0.1:${never.address().port}`, minGapMs: 0 });
  const { outcome } = await runReview(contract, { ask, timeLimitMs: 300 });
  assert.match(outcome.error.title, /took too long/);
  assert.ok(Date.now() - before < 2000);
  never.closeAllConnections();
  never.close();
});

test("waiting notice: shown while a request is repeated, gone afterwards", async () => {
  const { ask } = fakeAi();
  const seen = [];
  const slow = async (request) => {
    request.onWaiting?.("busy");
    const reply = await ask(request);
    request.onWaiting?.(null);
    return reply;
  };
  await runReview(contract, { ask: slow, onProgress: (_, waiting) => seen.push(waiting) });
  assert.ok(seen.includes("busy"));
  assert.equal(seen.at(-1), null);
});

test("progress follows the real steps, and the report has no contract text", async () => {
  const seen = [];
  const { report } = await runReview(contract, { ...fakeAi(), onProgress: (p) => seen.push(Object.values(p).filter((s) => s === "done").length) });
  assert.equal(seen.at(-1), 5);
  assert.deepEqual([...seen].sort((a, b) => a - b), seen);
  assert.ok(!JSON.stringify(report).includes("written notice"));
  assert.equal(report.calls.total, 4);
});

test("the engine does not use the example results or the answer key", () => {
  for (const file of ["agents/reviewer", "agents/redliner", "agents/checker", "agents/shared", "pipeline/run", "pipeline/decision", "pipeline/splitter", "pipeline/partyNames", "pipeline/verifyQuote", "tools/lookupRules", "data/playbook"]) {
    const code = readFileSync(`src/${file}.ts`, "utf8");
    if (file === "pipeline/partyNames") assert.ok(!/zycus/i.test(code), "no company name in the check");
    assert.ok(!/exampleReview|Northwind|should catch|2%|15 days|7 days/i.test(code), file);
  }
});
