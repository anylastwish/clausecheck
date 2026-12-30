import { plural } from "@/lib/decisions";
import { Icon } from "./Icon";

type Step = { title: string; text: string; state: "done" | "current" | "waiting" };

export function Stepper({
  left,
  forLegal,
  unchecked,
  isSaved,
}: {
  left: number;
  forLegal: number;
  unchecked: number;
  isSaved: boolean;
}) {
  const ready = left === 0;
  const steps: Step[] = [
    { title: "Upload", text: "Contract added", state: "done" },
    { title: "AI review", text: isSaved ? "Saved example, not live" : unchecked > 0 ? `${plural(unchecked, "clause")} not checked` : "Every clause checked", state: "done" },
    {
      title: "Your decision",
      text: ready
        ? forLegal > 0
          ? `All decided, ${forLegal} for legal`
          : "All decided"
        : `${plural(left, "decision")} left`,
      state: ready ? "done" : "current",
    },
    { title: "Download", text: ready ? "Word file is ready" : "Undecided items keep the original", state: ready ? "current" : "waiting" },
  ];

  return (
    <div className="card-inner p-5">
      <h2 className="text-lg font-semibold">Status</h2>
      <ol className="mt-5 grid gap-5 md:grid-cols-4 md:gap-3">
        {steps.map((step, index) => (
          <li
            key={step.title}
            aria-current={step.state === "current" ? "step" : undefined}
            className="flex gap-2.5"
          >
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                step.state === "waiting"
                  ? "bg-app-muted text-white"
                  : step.state === "done"
                    ? "bg-app-blue text-white"
                    : "border-2 border-app-blue bg-app-blue-soft text-app-blue"
              }`}
            >
              {step.state === "done" ? (
                <>
                  <Icon name="check" className="size-4" />
                  <span className="sr-only">Done:</span>
                </>
              ) : (
                index + 1
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2.5">
                <span
                  className={`font-semibold whitespace-nowrap ${step.state === "waiting" ? "text-app-muted" : step.state === "current" ? "text-app-blue" : ""}`}
                >
                  {step.title}
                </span>
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`hidden h-px flex-1 md:block ${step.state === "done" ? "bg-app-blue" : "bg-app-line"}`}
                  />
                )}
              </span>
              <span
                className={`mt-0.5 block text-sm ${step.state === "current" ? "font-medium text-app-blue" : "text-app-muted"}`}
              >
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
