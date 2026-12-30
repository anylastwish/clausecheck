import type { ReviewError, ReviewEvent, ReviewInput, ReviewOutcome, ReviewProgress } from "./reviewTypes";

type Options = {
  signal: AbortSignal;
  onProgress: (progress: ReviewProgress) => void;
  /** Clause ids, to retry only these. */
  only?: string[];
};

const stopped: ReviewError = {
  title: "The connection was lost",
  message: "The review stopped before it was finished. Check your internet connection, then try again.",
  canRetry: true,
};

/** Sends the contract to our server and reports its real progress. Rejects only when cancelled. */
export async function startLiveReview(input: ReviewInput, { signal, onProgress, only }: Options): Promise<ReviewOutcome> {
  const form = new FormData();
  if (input.kind === "file") form.set("file", input.file);
  else form.set("text", input.text);
  if (only) form.set("only", only.join(","));

  try {
    const response = await fetch("/api/review", { method: "POST", body: form, signal });
    const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
    let waiting = "";
    while (reader) {
      const { done, value } = await reader.read();
      waiting += value ?? "";
      const lines = waiting.split("\n");
      waiting = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line) as ReviewEvent;
        if (event.type === "done") return event.outcome;
        onProgress(event.progress);
      }
      if (done) break;
    }
  } catch (error) {
    if (signal.aborted) throw error;
  }
  signal.throwIfAborted();
  return { ok: false, error: stopped };
}

/** The sample goes through the same live review as any other contract. */
export async function loadSample(signal: AbortSignal): Promise<ReviewInput> {
  const response = await fetch("/sample/vendor-services-agreement.txt", { signal });
  if (!response.ok) throw new Error("no sample");
  return { kind: "text", text: await response.text() };
}
