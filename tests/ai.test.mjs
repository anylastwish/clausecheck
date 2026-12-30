// Uses a fake Google server on this computer. No real key, no quota.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { AiError, createAi } from "../src/lib/ai.ts";

const servers = [];
after(() => servers.forEach((server) => { server.closeAllConnections(); server.close(); }));

/** Answers each request with the next scripted reply, repeating the last one. */
async function fake(replies, settings = {}) {
  const seen = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const [status, json, headers] = replies[Math.min(seen.length, replies.length - 1)];
    seen.push({ at: Date.now(), url: request.url, body: JSON.parse(body) });
    if (status === "silent") return;
    response.writeHead(status, { "content-type": "application/json", connection: "close", ...headers });
    response.end(JSON.stringify(json));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  const ask = createAi({
    apiKey: "fake-key",
    model: "fake-model",
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    minGapMs: 0,
    retryWaitsMs: [1, 1, 1],
    ...settings,
  });
  return { ask, seen };
}

const answer = (value) => [
  200,
  { id: "i", status: "completed", usage: { total_tokens: 10 }, steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(value) }] }] },
];
const toolCall = (name, args) => [
  200,
  { id: "i", status: "requires_action", steps: [{ type: "thought", signature: "sig-1" }, { type: "function_call", id: "call-1", name, arguments: args }] },
];
const problem = (status, code, headers) => [status, { error: { code, message: "SECRET CONTRACT TEXT" } }, headers];
const request = { system: "s", input: "i", schema: { type: "object" }, parse: (data) => data };
const tool = { name: "lookup", description: "d", parameters: { type: "object" }, run: ({ id }) => ({ rule: `rule ${id}` }) };
const fails = (code) => (error) => error instanceof AiError && error.code === code && !/SECRET|fake-key/.test(JSON.stringify(error) + error.stack);

test("returns structured data and never asks Google to store it", async () => {
  const { ask, seen } = await fake([answer({ ok: true })]);
  assert.deepEqual((await ask(request)).data, { ok: true });
  assert.equal(seen[0].body.store, false);
  assert.equal(seen[0].body.response_format.mime_type, "application/json");
});

test("forces the tool, sends the result back with signatures, then gets the answer", async () => {
  const { ask, seen } = await fake([toolCall("lookup", { id: "x" }), answer({ ok: true })]);
  const reply = await ask({ ...request, tools: [tool], mustUseTool: true });
  assert.deepEqual(reply.toolCalls, [{ name: "lookup", args: { id: "x" } }]);
  assert.equal(seen[0].body.generation_config.tool_choice, "any");
  assert.equal(seen[1].body.generation_config.tool_choice, "auto");
  const [, thought, call, result] = seen[1].body.input;
  assert.equal(thought.signature, "sig-1");
  assert.equal(result.call_id, call.id);
  assert.match(JSON.stringify(result.result), /rule x/);
});

test("an answer without the required tool call is refused", async () => {
  const { ask } = await fake([answer({ ok: true })]);
  await assert.rejects(ask({ ...request, tools: [tool], mustUseTool: true }), fails("bad-answer"));
});

test("an endless tool loop stops", async () => {
  const { ask, seen } = await fake([1, 2, 3, 4, 5, 6].map((id) => toolCall("lookup", { id })));
  await assert.rejects(ask({ ...request, tools: [tool] }), fails("bad-answer"));
  assert.equal(seen.length, 5);
});

test("a repeated question is cut short: the model must answer next", async () => {
  const same = toolCall("lookup", { id: "x" });
  const { ask, seen } = await fake([same, same, answer({ ok: true })]);
  const reply = await ask({ ...request, tools: [tool], mustUseTool: true });
  assert.deepEqual(seen.map(({ body }) => body.generation_config.tool_choice), ["any", "auto", "none"]);
  assert.equal(reply.toolCalls.length, 1);
});

test("rate limit: tries again and succeeds", async () => {
  const { ask, seen } = await fake([problem(429, "rate_limit_exceeded"), answer({ ok: true })]);
  assert.equal((await ask(request)).requests, 2);
  assert.equal(seen.length, 2);
});

test("rate limit: gives up after 3 retries, with no hidden SDK retries", async () => {
  const { ask, seen } = await fake([problem(429, "rate_limit_exceeded")]);
  await assert.rejects(ask(request), fails("busy"));
  assert.equal(seen.length, 4);
});

test("daily limit: no retry and a clear message", async () => {
  const { ask, seen } = await fake([problem(429, "quota_exceeded")]);
  await assert.rejects(ask(request), (error) => fails("daily-limit")(error) && /free limit/.test(error.title) && /midnight Pacific/.test(error.message));
  assert.equal(seen.length, 1);
});

test("a wait longer than a minute is not worth it", async () => {
  const { ask, seen } = await fake([problem(429, "rate_limit_exceeded", { "retry-after": "3600" })]);
  await assert.rejects(ask(request), fails("busy"));
  assert.equal(seen.length, 1);
});

test("a silent server is retried once, then gives up", async () => {
  const { ask, seen } = await fake([["silent"]], { timeoutMs: 150 });
  await assert.rejects(ask(request), fails("failed"));
  assert.equal(seen.length, 2);
});

test("an overloaded model (503) is retried, then reported as busy", async () => {
  const { ask, seen } = await fake([problem(503, "service_unavailable")]);
  await assert.rejects(ask(request), fails("busy"));
  assert.equal(seen.length, 4);
});

test("bad key and bad request are not retried", async () => {
  for (const [status, code] of [[403, "bad-key"], [401, "bad-key"], [400, "failed"]]) {
    const { ask, seen } = await fake([problem(status, "x")]);
    await assert.rejects(ask(request), fails(code));
    assert.equal(seen.length, 1);
  }
});

test("cut-off, non-JSON or unacceptable answers are refused", async () => {
  const cut = answer({ ok: true });
  const { ask: a } = await fake([[200, { ...cut[1], status: "incomplete" }]]);
  await assert.rejects(a(request), fails("bad-answer"));
  const { ask: b } = await fake([[200, { status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text: "hello" }] }] }]]);
  await assert.rejects(b(request), fails("bad-answer"));
  const { ask: c } = await fake([answer({ ok: true })]);
  await assert.rejects(c({ ...request, parse: () => { throw new Error("no"); } }), fails("bad-answer"));
});

test("requests sent together are spaced out", async () => {
  const { ask, seen } = await fake([answer({ ok: true })], { minGapMs: 200 });
  await Promise.all([ask(request), ask(request), ask(request)]);
  const times = seen.map(({ at }) => at).sort((a, b) => a - b);
  assert.ok(times[2] - times[0] >= 350, `gap was ${times[2] - times[0]} ms`);
});

test("a missing key gives a clear error without calling Google", async () => {
  await assert.rejects(createAi({ model: "m" })(request), fails("not-configured"));
});

test("spacing: a cancelled request does not use up a slot", async () => {
  const { ask, seen } = await fake([answer({ ok: true }), answer({ ok: true })], { minGapMs: 300 });
  await ask(request);
  const cancelled = AbortSignal.abort();
  await Promise.all([1, 2, 3].map(() => ask({ ...request, signal: cancelled }).catch(() => {})));
  const before = Date.now();
  await ask(request);
  assert.ok(Date.now() - before < 450);
  assert.equal(seen.length, 2);
});
