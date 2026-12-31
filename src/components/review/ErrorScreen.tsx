import type { ReviewError } from "@/lib/reviewTypes";
import { AppButton, appButtonClass } from "./AppButton";
import { AppLink } from "./AppLink";
import { Screen } from "./Screen";
import { PreviewNote } from "./WorkingScreen";

export function ErrorScreen({
  error,
  onRetry,
  onBack,
  onSaved,
  isPreview = false,
}: {
  error: ReviewError;
  onRetry?: () => void;
  onBack?: () => void;
  /** Only for the sample contract. */
  onSaved?: () => void;
  isPreview?: boolean;
}) {
  return (
    <Screen focusTitle title={error.title} intro={error.message}>
      {isPreview && <PreviewNote />}
          <div className="mt-2 flex flex-wrap gap-3">
            {error.canRetry ? (
              <AppButton variant="primary" onClick={onRetry}>
                Try again
              </AppButton>
            ) : onSaved ? null : (
              <AppLink href="/review?sample=1" className={appButtonClass("primary")}>
                Try the sample contract
              </AppLink>
            )}
            {onSaved && (
              <AppButton variant={error.canRetry ? "outline" : "primary"} onClick={onSaved}>
                Open the saved example
              </AppButton>
            )}
            <AppButton onClick={onBack}>Back</AppButton>
          </div>
          {onSaved && (
            <p className="mt-4 text-sm text-muted">
              The saved example is an earlier real result for this sample contract. It is not a live result.
            </p>
          )}
    </Screen>
  );
}
