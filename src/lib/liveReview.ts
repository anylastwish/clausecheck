import type { RetryReason } from "./ai";
import type { ReviewError, ReviewEvent, ReviewInput, ReviewOutcome, ReviewProgress } from "./reviewTypes";

type Options = {
  signal: AbortSignal;
  /** `waiting` says why the server is repeating a request to Google. null when it is not. */
  onProgress: (progress: ReviewProgress, waiting: RetryReason | null) => void;
  /** Clause ids, to retry only these. */
  only?: string[];
};

/** The server sends a sign of life every 10 seconds, so this much silence means the connection is dead. */
const longestSilenceMs = 35_000;

const problems = {
  unreachable: {
    title: "The website could not be reached",
    message: "The review did not start. Check your internet connection, then try again.",
  },
  cut: {
    title: "The connection was lost",
    message: "The connection to the website broke during the review. Check your internet connection, then try again.",
  },
  unfinished: {
    title: "The server stopped before the review was finished",
    message: "Your internet connection is fine. The website's server ended the review early. Nothing was stored. Try again.",
  },
  unreadable: {
    title: "The server's answer could not be read",
    message: "The website sent something unexpected. Try again, or reload the page.",
  },
} satisfies Record<string, Omit<ReviewError, "canRetry">>;

const failed = (error: Omit<ReviewError, "canRetry">, canRetry = true): ReviewOutcome => ({ ok: false, error: { ...error, canRetry } });

/** An answer that does not come from our own code, but from the host in front of it. */
function hostProblem(status: number): ReviewOutcome {
  if (status === 413) return failed({ title: "This file is too large", message: "The website refused the file. Paste the text instead." }, false);
  if (status === 429) return failed({ title: "The website is busy", message: "It gets too many requests right now. Wait a minute, then try again." });
  if (status === 504) return failed({ title: "The review took too long", message: "The website's server reached its time limit. Try again, or use a shorter contract." });
  return failed({ title: "The website's server has a problem", message: `It answered with error ${status}. Try again in a minute.` });
}

/** Sends the contract to our server and reports its real progress. Rejects only when cancelled. */
export async function startLiveReview(
  input: ReviewInput,
  { signal, onProgress, only }: Options,
  silenceMs = longestSilenceMs,
): Promise<ReviewOutcome> {
  const form = new FormData();
  if (input.kind === "file") form.set("file", input.file);
  else form.set("text", input.text);
  if (only) form.set("only", only.join(","));

  let response: Response;
  try {
    response = await fetch("/api/review", { method: "POST", body: form, signal });
  } catch (error) {
    if (signal.aborted) throw error;
    if (input.kind === "file" && !(await input.file.slice(0, 1).arrayBuffer().catch(() => null))) {
      return failed({ title: "Your file could not be read", message: "It was moved, changed or deleted after you chose it. Choose it again." }, false);
    }
    return failed(problems.unreachable);
  }
  if (!response.headers.get("content-type")?.includes("json") || !response.body) return hostProblem(response.status);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  /** null when nothing arrives for too long. */
  const read = () => {
    let timer: ReturnType<typeof setTimeout>;
    const silence = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), silenceMs);
    });
    return Promise.race([reader.read(), silence]).finally(() => clearTimeout(timer));
  };
  let waiting = "";
  for (;;) {
    let part: Awaited<ReturnType<typeof read>>;
    try {
      part = await read();
    } catch (error) {
      if (signal.aborted) throw error;
      return failed(problems.cut);
    }
    signal.throwIfAborted();
    if (part === null) {
      reader.cancel().catch(() => {});
      return failed(problems.cut);
    }
    waiting += part.value ?? "";
    const lines = waiting.split("\n");
    waiting = part.done ? "" : (lines.pop() ?? "");
    for (const line of lines) {
      if (!line.trim()) continue;
      let event: ReviewEvent;
      try {
        event = JSON.parse(line) as ReviewEvent;
      } catch {
        // Half a line at the end means the server was stopped while it was sending.
        return failed(part.done ? problems.unfinished : problems.unreadable);
      }
      if (event.type === "done") return event.outcome;
      onProgress(event.progress, event.waiting);
    }
    if (part.done) return failed(problems.unfinished);
  }
}

/** The sample goes through the same live review as any other contract. */
export async function loadSample(signal: AbortSignal): Promise<ReviewInput> {
  const response = await fetch("/sample/vendor-services-agreement.txt", { signal });
  if (!response.ok) throw new Error("no sample");
  return { kind: "text", text: await response.text() };
}
