"use client";

import { ErrorScreen } from "./ErrorScreen";
import { WorkingScreen } from "./WorkingScreen";

/** Development only: shows two screens without running a review. */
export function ScreenPreview({ name }: { name: "working" | "error" }) {
  return name === "working" ? (
    <WorkingScreen
      isPreview
      progress={{ split: "done", review: "running", redline: "waiting", check: "waiting", label: "waiting" }}
    />
  ) : (
    <ErrorScreen
      isPreview
      error={{
        title: "The review stopped",
        message: "Google Gemini did not answer in time. No results were saved.",
        canRetry: true,
      }}
    />
  );
}
