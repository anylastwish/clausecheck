// The browser side of a review, with a fake website. Every message must show the real reason.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { startLiveReview } from "../src/lib/liveReview.ts";

const realFetch = globalThis.fetch;
afterEach(() => (globalThis.fetch = realFetch));

const progress = { split: "done", review: "running", redline: "waiting", check: "waiting", label: "waiting" };
const outcome = { ok: true, result: { contractName: "n", clauses: [] } };
const line = (event) => `${JSON.stringify(event)}\n`;
const input = { kind: "text", text: "1. A." };
const json = { "content-type": "application/x-ndjson" };

/** A website that sends these parts. "cut" breaks the connection, "hang" stays open in silence. */
const site = (parts, { status = 200, headers = json } = {}) => async () =>
  new Response(
    new ReadableStream({
      async start(controller) {
        for (const part of parts) {
          if (part === "hang") return;
          if (part === "cut") return controller.error(new TypeError("network error"));
          controller.enqueue(new TextEncoder().encode(part));
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        controller.close();
      },
    }),
    { status, headers },
  );
async function run(fetcher, options = {}, silenceMs = 200) {
  globalThis.fetch = fetcher;
  const seen = [];
  const result = await startLiveReview(options.input ?? input, { signal: options.signal ?? new AbortController().signal, onProgress: (_, waiting) => seen.push(waiting) }, silenceMs);
  return { result, seen, title: result.ok ? "ok" : result.error.title };
}

test("live: progress, retry notice and result arrive, also when a line is split in two", async () => {
  const done = line({ type: "done", outcome });
  const { result, seen } = await run(site([line({ type: "progress", progress, waiting: "busy" }), "\n", line({ type: "progress", progress, waiting: null }), done.slice(0, 9), done.slice(9)]));
  assert.deepEqual([result, seen], [outcome, ["busy", null]]);
});

test("live: the server's own reason is passed on unchanged", async () => {
  const error = { title: "Google is busy", message: "m", canRetry: true };
  assert.deepEqual((await run(site([line({ type: "done", outcome: { ok: false, error } })], { status: 429 }))).result.error, error);
});

test("live: each failure has its own message", async () => {
  const start = line({ type: "progress", progress, waiting: null });
  const html = { "content-type": "text/html" };
  const cases = [
    [async () => { throw new TypeError("Failed to fetch"); }, /could not be reached/],
    [site([start, "cut"]), /connection was lost/],
    [site([start, "hang"]), /connection was lost/],
    [site([start]), /server stopped before/],
    [site([start, '{"type":"do']), /server stopped before/],
    [site(["not json\n", start]), /could not be read/],
    [site(["x"], { status: 504, headers: html }), /took too long/],
    [site(["x"], { status: 413, headers: html }), /too large/],
    [site(["x"], { status: 429, headers: html }), /website is busy/],
    [site(["x"], { status: 500, headers: html }), /server has a problem/],
  ];
  for (const [fetcher, title] of cases) assert.match((await run(fetcher)).title, title);
});

test("live: a file that changed after it was chosen is named as the reason", async () => {
  const file = { slice: () => ({ arrayBuffer: async () => { throw new Error("NotReadable"); } }) };
  const append = FormData.prototype.set;
  FormData.prototype.set = () => {};
  try {
    assert.match((await run(async () => { throw new TypeError("x"); }, { input: { kind: "file", file } })).title, /file could not be read/);
  } finally {
    FormData.prototype.set = append;
  }
});

test("live: cancel is not an error message", async () => {
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 20);
  const cancelled = async (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  await assert.rejects(run(cancelled, { signal: stop.signal }), { name: "AbortError" });
});
