"use client";

import { ErrorScreen } from "./ErrorScreen";
import { WorkingScreen } from "./WorkingScreen";

/** Development only: shows screens that cannot be reached until the engine exists. */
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
        message: "The AI service did not answer in time. No results were saved.",
        canRetry: true,
      }}
    />
  );
}
