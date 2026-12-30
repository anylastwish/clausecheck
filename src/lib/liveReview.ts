import type { StartReview } from "./reviewTypes";

export const inputLimits = {
  fileBytes: 4 * 1024 * 1024,
  fileText: "4 MB",
  textCharacters: 50_000,
} as const;

/** The engine plugs in here in Phase 2. Until then, nothing is read or sent. */
export const startLiveReview: StartReview = async () => ({
  ok: false,
  error: {
    title: "Live review is not connected yet",
    message:
      "Your contract was not reviewed, sent or stored. You can still open the sample contract to see how a review looks.",
    canRetry: false,
  },
});
