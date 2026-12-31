"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadSample, startLiveReview } from "@/lib/liveReview";
import type { RetryReason } from "@/lib/ai";
import type { ReviewError, ReviewInput, ReviewProgress, ReviewResult } from "@/lib/reviewTypes";
import { ErrorScreen } from "./ErrorScreen";
import { ReviewWorkspace } from "./ReviewWorkspace";
import { StartScreen } from "./StartScreen";
import { WorkingScreen } from "./WorkingScreen";

type Screen =
  | { name: "start" }
  | { name: "working"; progress: ReviewProgress; waiting?: RetryReason | null }
  | { name: "error"; error: ReviewError; input: ReviewInput | null }
  | { name: "review"; result: ReviewResult; input: ReviewInput; savedOn: string | null };

const notStarted: ReviewProgress = { split: "waiting", review: "waiting", redline: "waiting", check: "waiting", label: "waiting" };

const brokenSample: ReviewError = {
  title: "The sample contract did not load",
  message: "Check your internet connection, then try again.",
  canRetry: true,
};

export function ReviewApp({ sample }: { sample: boolean }) {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>(sample ? { name: "working", progress: notStarted } : { name: "start" });
  const [text, setText] = useState("");
  const running = useRef<AbortController | null>(null);

  /** null means: load the sample first. */
  const start = useCallback(async (given: ReviewInput | null) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const { signal } = controller;
    let input = given;
    setScreen({ name: "working", progress: notStarted });
    try {
      input ??= await loadSample(signal);
      const outcome = await startLiveReview(input, {
        signal,
        onProgress: (progress, waiting) => {
          if (!signal.aborted) setScreen({ name: "working", progress, waiting });
        },
      });
      if (signal.aborted) return;
      setScreen(
        outcome.ok
          ? { name: "review", result: outcome.result, input, savedOn: null }
          : { name: "error", error: outcome.error, input },
      );
    } catch {
      if (!signal.aborted) setScreen({ name: "error", error: brokenSample, input });
    }
  }, []);

  // The sample link starts a review by itself. The short wait stops React's development-only
  // double start from using the free quota twice.
  useEffect(() => {
    const timer = sample ? setTimeout(() => start(null)) : undefined;
    return () => {
      clearTimeout(timer);
      running.current?.abort();
    };
  }, [sample, start]);

  function cancel() {
    running.current?.abort();
    if (sample) router.push("/review");
    else setScreen({ name: "start" });
  }

  /** A recorded real result. Only ever offered for the sample contract. */
  async function openSaved() {
    running.current?.abort();
    try {
      const [{ default: saved }, input] = await Promise.all([
        import("@/data/savedSample.json"),
        loadSample(new AbortController().signal),
      ]);
      setScreen({ name: "review", result: saved.result as ReviewResult, input, savedOn: saved.recordedOn });
    } catch {
      setScreen({ name: "error", error: brokenSample, input: null });
    }
  }

  const back = () => (sample ? router.push("/review") : setScreen({ name: "start" }));

  switch (screen.name) {
    case "start":
      return <StartScreen text={text} onText={setText} onStart={start} />;
    case "working":
      return <WorkingScreen progress={screen.progress} waiting={screen.waiting} isSample={sample} onCancel={cancel} />;
    case "error":
      return (
        <ErrorScreen
          error={screen.error}
          onRetry={() => start(screen.input)}
          onBack={back}
          onSaved={sample ? openSaved : undefined}
        />
      );
    case "review":
      return (
        <ReviewWorkspace
          key={screen.savedOn ?? "live"}
          initial={screen.result}
          input={screen.input}
          savedOn={screen.savedOn}
          onSaved={sample && !screen.savedOn ? openSaved : undefined}
        />
      );
  }
}
