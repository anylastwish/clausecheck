import { plural } from "@/lib/decisions";
import { Icon } from "./Icon";

/** Four rising bars: where this review is. Built only from the real state. */
export function StageBars({
  decided,
  total,
  forLegal,
  unchecked,
  isSaved,
}: {
  decided: number;
  total: number;
  forLegal: number;
  unchecked: number;
  isSaved: boolean;
}) {
  const left = total - decided;
  const ready = left === 0;
  const steps: { title: string; text: string; state: "done" | "current" | "waiting"; filled: number }[] = [
    { title: "Upload", text: "Contract added", state: "done", filled: 1 },
    {
      title: "AI review",
      text: isSaved ? "Saved example, not live" : unchecked > 0 ? `${plural(unchecked, "clause")} not checked` : "Every clause checked",
      state: "done",
      filled: 1,
    },
    {
      title: "Your decision",
      text: ready ? (forLegal > 0 ? `All decided, ${forLegal} for legal` : "All decided") : `${plural(left, "decision")} left`,
      state: ready ? "done" : "current",
      filled: total > 0 ? decided / total : 1,
    },
    {
      title: "Download",
      text: ready ? "Word file is ready" : "Undecided items keep the original",
      state: ready ? "current" : "waiting",
      filled: 0,
    },
  ];

  return (
    <ol aria-label="Status" className="mt-6 grid flex-1 grid-cols-4 gap-1 @md:gap-2.5">
      {steps.map((step, index) => (
        <li
          key={step.title}
          aria-current={step.state === "current" ? "step" : undefined}
          className="flex flex-col"
        >
          <span className="flex min-h-44 flex-1 flex-col justify-end">
            <span
              className={`mb-1.5 text-sm leading-tight @md:flex @md:items-center @md:gap-1.5 ${
                step.state === "waiting" ? "text-muted" : "font-semibold"
              }`}
            >
              {step.state === "done" && <Icon name="check" className="size-4" />}
              {step.state === "done" && <span className="sr-only">Done:</span>}
              <span className="block">{step.title}</span>
            </span>
            <span
              aria-hidden="true"
              className={`stripes relative block ${ready && index === 3 ? "text-coral" : "text-[#cbcacf]"}`}
              style={{ height: `${[24, 43, 62, 80][index]}%` }}
            >
              <span
                className="stripes absolute inset-y-0 left-0 text-ink transition-[width] duration-250"
                style={{ width: `${step.filled * 100}%` }}
              />
            </span>
          </span>
          <span className="mt-2 min-h-[4.5rem] text-sm leading-tight tracking-tight @md:min-h-[3.75rem] @md:tracking-normal text-muted">{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
