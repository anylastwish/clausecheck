import type { ReviewError } from "@/lib/reviewTypes";
import { AppButton, appButtonClass } from "./AppButton";
import { AppLink } from "./AppLink";
import { TopBar } from "./TopBar";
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
    <div className="in-app flex-1 bg-app">
      <TopBar />
      <main id="main" className="mx-auto w-full max-w-2xl px-4 py-10 md:py-14">
        {isPreview && <PreviewNote />}
        <div className="card p-6 md:p-8">
          <h1 tabIndex={-1} ref={(node) => node?.focus()} className="headline text-3xl outline-none">
            {error.title}
          </h1>
          <p className="mt-3 text-lg text-app-muted">{error.message}</p>
          <div className="mt-6 flex flex-wrap gap-3">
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
              <AppButton variant={error.canRetry ? "soft" : "primary"} onClick={onSaved}>
                Open the saved example
              </AppButton>
            )}
            <AppButton onClick={onBack}>Back</AppButton>
          </div>
          {onSaved && (
            <p className="mt-4 text-sm text-app-muted">
              The saved example is an earlier real result for this sample contract. It is not a live result.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
