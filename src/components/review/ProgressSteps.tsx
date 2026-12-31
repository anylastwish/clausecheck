import { plural } from "@/lib/decisions";
import { Icon } from "./Icon";

/** Where this review is, in four steps on one line. Built only from the real state. */
export function ProgressSteps({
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
  const steps: { title: string; text: string; state: "done" | "current" | "waiting" }[] = [
    { title: "Upload", text: "Contract added", state: "done" },
    {
      title: "AI review",
      text: isSaved ? "Saved example, not live" : unchecked > 0 ? `${plural(unchecked, "clause")} not checked` : "Every clause checked",
      state: "done",
    },
    {
      title: "Your decision",
      text: ready ? (forLegal > 0 ? `All decided, ${forLegal} for legal` : "All decided") : `${plural(left, "decision")} left`,
      state: ready ? "done" : "current",
    },
    {
      title: "Download",
      text: ready ? (forLegal > 0 ? "Legal items keep the original" : "Word file is ready") : "Undecided items keep the original",
      state: ready ? "current" : "waiting",
    },
  ];

  return (
    <ol aria-label="Status" className="mt-5 grid grid-cols-4">
      {steps.map((step, index) => (
        <li key={step.title} aria-current={step.state === "current" ? "step" : undefined} className="relative pr-3">
          {index < steps.length - 1 && (
            <span aria-hidden="true" className={`absolute top-3 right-0 left-6 h-px ${step.state === "done" ? "bg-ink" : "bg-control/50"}`} />
          )}
          <span
            aria-hidden="true"
            className={`relative flex size-6 items-center justify-center rounded-full text-sm font-semibold ${
              step.state === "done" ? "bg-ink text-white" : step.state === "current" ? "bg-coral text-ink" : "border border-control bg-white text-muted"
            }`}
          >
            {step.state === "done" ? <Icon name="check" className="size-4" /> : index + 1}
          </span>
          <span className={`mt-2 block leading-tight ${step.state === "waiting" ? "text-muted" : "font-semibold"}`}>
            {step.state === "done" && <span className="sr-only">Done: </span>}
            {step.title}
          </span>
          <span className="mt-0.5 block text-sm text-muted">{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
