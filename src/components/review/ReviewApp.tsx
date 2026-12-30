"use client";

import { useState } from "react";
import { exampleReview } from "@/data/exampleReview";
import { startLiveReview } from "@/lib/liveReview";
import type { ReviewError, ReviewInput, ReviewProgress, ReviewResult } from "@/lib/reviewTypes";
import { ErrorScreen } from "./ErrorScreen";
import { ReviewWorkspace } from "./ReviewWorkspace";
import { StartScreen } from "./StartScreen";
import { WorkingScreen } from "./WorkingScreen";

type Screen =
  | { name: "start" }
  | { name: "working"; progress: ReviewProgress }
  | { name: "error"; error: ReviewError; input: ReviewInput }
  | { name: "review"; result: ReviewResult };

export function ReviewApp({ sample }: { sample: boolean }) {
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [text, setText] = useState("");

  // Example results are reachable only through the sample link.
  if (sample) return <ReviewWorkspace result={exampleReview} isExample />;

  async function start(input: ReviewInput) {
    const outcome = await startLiveReview(input, (progress) =>
      setScreen({ name: "working", progress }),
    ).catch(() => ({
      ok: false as const,
      error: {
        title: "The review stopped",
        message: "Something went wrong before the review finished. No results were saved.",
        canRetry: true,
      },
    }));
    setScreen(
      outcome.ok
        ? { name: "review", result: outcome.result }
        : { name: "error", error: outcome.error, input },
    );
  }

  switch (screen.name) {
    case "start":
      return <StartScreen text={text} onText={setText} onStart={start} />;
    case "working":
      return <WorkingScreen progress={screen.progress} />;
    case "error":
      return (
        <ErrorScreen
          error={screen.error}
          onRetry={() => start(screen.input)}
          onBack={() => setScreen({ name: "start" })}
        />
      );
    case "review":
      return <ReviewWorkspace result={screen.result} isExample={false} />;
  }
}
