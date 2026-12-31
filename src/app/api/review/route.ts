import { readInput } from "@/lib/readInput";
import { createLimiter } from "@/lib/reviewLimiter";
import type { ReviewError, ReviewEvent } from "@/lib/reviewTypes";
import { runReview } from "@/pipeline/run";

/** Vercel's free plan allows at most 300 seconds. The engine stops itself after 240. */
export const maxDuration = 300;

/** The largest file plus a little room for the rest of the form. */
const largestBody = 4.4 * 1024 * 1024;

const startRun = createLimiter();

const refuse = (status: number, error: ReviewError) =>
  Response.json({ type: "done", outcome: { ok: false, error } } satisfies ReviewEvent, { status });

/** Vercel sets x-forwarded-for itself, so a visitor cannot choose it there. */
const visitorOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

/** Runs one review and sends its real progress, one JSON object per line. Nothing is stored or logged. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") {
    return refuse(403, { title: "This request is not allowed", message: "Start the review from this website.", canRetry: false });
  }
  if (Number(request.headers.get("content-length")) > largestBody) {
    return refuse(413, { title: "This file is too large", message: "The limit is 4 MB. Paste the text instead.", canRetry: false });
  }
  const form = await request.formData().catch(() => null);
  if (!form) return refuse(400, { title: "This request is not valid", message: "Start the review again.", canRetry: false });
  const input = await readInput(form);
  if (!input.ok) return refuse(400, input.error);

  const permit = startRun(visitorOf(request));
  if (!permit.ok) return refuse(429, { title: permit.title, message: permit.message, canRetry: true });

  const cancel = new AbortController();
  const encoder = new TextEncoder();
  let ping: ReturnType<typeof setInterval>;
  const stop = () => {
    cancel.abort();
    clearInterval(ping);
    permit.release();
  };
  if (request.signal.aborted) stop();
  request.signal.addEventListener("abort", stop);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: string) => {
        if (!cancel.signal.aborted) controller.enqueue(encoder.encode(`${line}\n`));
      };
      // An empty line keeps the connection open while the AI is thinking.
      ping = setInterval(() => send(""), 10_000);
      try {
        const { outcome } = await runReview(input.text, {
          only: input.only,
          signal: cancel.signal,
          onProgress: (progress, waiting) => send(JSON.stringify({ type: "progress", progress, waiting } satisfies ReviewEvent)),
        });
        if (outcome.ok) outcome.result.warnings = input.warnings;
        send(JSON.stringify({ type: "done", outcome } satisfies ReviewEvent));
      } catch {
        // The error could contain contract text, so it is not logged.
        send(
          JSON.stringify({
            type: "done",
            outcome: { ok: false, error: { title: "The review stopped", message: "Something went wrong on the server. Nothing was stored.", canRetry: true } },
          } satisfies ReviewEvent),
        );
      } finally {
        if (!cancel.signal.aborted) controller.close();
        stop();
      }
    },
    cancel: stop,
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
