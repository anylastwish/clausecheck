import type { RetryReason } from "@/lib/ai";
import type { ReviewProgress, ReviewStepId, ReviewStepStatus } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { Icon } from "./Icon";
import { TopBar } from "./TopBar";

export const steps: { id: ReviewStepId; title: string; text: string }[] = [
  { id: "split", title: "Split", text: "Separate the contract into clauses" },
  { id: "review", title: "Review", text: "Compare each clause with the rules" },
  { id: "redline", title: "Suggest", text: "Write new wording where a rule is broken" },
  { id: "check", title: "Check", text: "Look over the suggestions a second time" },
  { id: "label", title: "Label", text: "Give each clause its label" },
];

const statusText: Record<ReviewStepStatus, string> = {
  waiting: "Waiting",
  running: "Working on it",
  done: "Done",
  failed: "Stopped",
};

/** What the user sees while a request to Google is being repeated. */
export const waitingText: Record<RetryReason, string> = {
  busy: "Google is busy, trying again",
  "rate-limit": "Google allows only a few requests per minute, trying again",
  "daily-limit": "One free AI model is used up for today, trying another one",
  "no-answer": "Google did not answer, trying again",
  failed: "The connection to Google failed, trying again",
};

/** Shows only the progress it is given. It never moves by itself. */
export function WorkingScreen({
  progress,
  waiting = null,
  isSample = false,
  onCancel,
  isPreview = false,
}: {
  progress: ReviewProgress;
  waiting?: RetryReason | null;
  isSample?: boolean;
  onCancel?: () => void;
  isPreview?: boolean;
}) {
  return (
    <div className="in-app flex-1 bg-app">
      <TopBar />
      <main id="main" className="mx-auto w-full max-w-2xl px-4 py-10 md:py-14">
        {isPreview && <PreviewNote />}
        <h1 className="headline text-3xl md:text-4xl">{isSample ? "Reviewing the sample contract" : "Reviewing your contract"}</h1>
        <p className="mt-3 text-app-muted">A short contract usually takes 1 to 2 minutes. Keep this page open until it is done.</p>
        <div role="status">
          {waiting && (
            <p data-waiting className="mt-6 rounded-xl border-2 border-foreground bg-white px-4 py-3 font-medium">
              {waitingText[waiting]}. The review goes on by itself.
            </p>
          )}
        </div>
        <ol className="card mt-6 px-5 md:px-6" aria-live="polite">
          {steps.map((step, index) => {
            const status = progress[step.id];
            return (
              <li
                key={step.id}
                className="flex items-center gap-4 border-b border-app-line py-4 last:border-0"
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    status === "waiting" ? "bg-app text-app-muted" : "bg-app-blue text-white"
                  }`}
                >
                  {status === "done" ? <Icon name="check" className="size-4.5" /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{step.title}</span>
                  <span className="block text-sm text-app-muted">{step.text}</span>
                </span>
                <span
                  className={`text-sm font-medium ${status === "running" ? "text-app-blue" : "text-app-muted"}`}
                >
                  {statusText[status]}
                </span>
              </li>
            );
          })}
        </ol>
        <AppButton className="mt-5" onClick={onCancel}>
          Cancel review
        </AppButton>
      </main>
    </div>
  );
}

export function PreviewNote() {
  return (
    <p className="mb-6 rounded-xl border border-app-blue bg-app-blue-soft p-4 font-medium">
      Developer preview of this screen. No review is running.
    </p>
  );
}
