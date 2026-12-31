import { plural } from "@/lib/decisions";
import type { RetryReason } from "@/lib/ai";
import type { ReviewError, ReviewProgress } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { Icon } from "./Icon";
import { steps, waitingText } from "./WorkingScreen";

/** Shown when the AI could not finish some clauses. The finished ones stay usable. */
export function UncheckedNotice({
  unchecked,
  retryable,
  problem,
  retry,
  onRetry,
  onCancel,
  onSaved,
}: {
  unchecked: number;
  retryable: number;
  problem: ReviewError | null;
  retry: { progress: ReviewProgress | null; waiting?: RetryReason | null } | null;
  onRetry: () => void;
  onCancel: () => void;
  onSaved?: () => void;
}) {
  const step = steps.find(({ id }) => retry?.progress?.[id] === "running");
  return (
    <section aria-label="Unchecked clauses" data-unchecked className="flex gap-3 rounded-xl border-2 border-foreground bg-white px-4 py-3">
      <Icon name="info" className="mt-0.5 size-5" />
      <div className="min-w-0 flex-1">
        <div role="status">
          {retry ? (
            <p>
              <strong>Checking {plural(retryable, "clause")} again.</strong>{" "}
              {retry.waiting ? `${waitingText[retry.waiting]}.` : step ? `${step.title}: ${step.text.toLowerCase()}.` : "Starting."} Your decisions are kept.
            </p>
          ) : (
            <>
              <p>
                <strong>{plural(unchecked, "clause")} could not be fully checked.</strong> They are marked
                yellow, never green. All other clauses are ready to use.
              </p>
              {problem && (
                <p className="mt-1">
                  {problem.title}. {problem.message}
                </p>
              )}
              {retryable < unchecked && (
                <p className="mt-1 text-app-muted">Clauses you already decided on or are editing are not checked again.</p>
              )}
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {retry ? (
            <AppButton onClick={onCancel}>Cancel</AppButton>
          ) : (
            <>
              {retryable > 0 && (
                <AppButton variant="primary" onClick={onRetry}>
                  Retry unchecked clauses
                </AppButton>
              )}
              {onSaved && <AppButton onClick={onSaved}>Open the saved example</AppButton>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
