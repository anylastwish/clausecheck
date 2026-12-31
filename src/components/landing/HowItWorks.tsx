"use client";

import { useState } from "react";
import { Diff } from "@/components/review/Diff";
import { Icon } from "@/components/review/Icon";
import { DecisionTag } from "@/components/ui/DecisionTag";
import { StatusLabel, type Status } from "@/components/ui/StatusLabel";
import saved from "@/data/savedSample.json";
import { shortDecision } from "@/lib/decisionView";
import { inputLimits } from "@/lib/inputLimits";
import { tabKeys } from "./tabKeys";

const { clauses, contractName, preamble } = saved.result;
const payment = clauses[1].findings[0];

const steps = [
  { title: "Upload", text: "Add a Word file, paste the text, or open the sample.", Preview: UploadPreview },
  { title: "Review", text: "The AI compares each clause with the seven rules and gives it a label.", Preview: ReviewPreview },
  { title: "Decide", text: "You accept, edit or reject each fix, then download the contract.", Preview: DecidePreview },
];

export function HowItWorks() {
  const [index, setIndex] = useState(0);
  const { Preview } = steps[index];
  return (
    <div className="mt-12 grid items-start gap-12 lg:grid-cols-[24rem_minmax(0,1fr)] xl:gap-20">
      <div
        role="tablist"
        aria-label="Three steps"
        aria-orientation="vertical"
        onKeyDown={(event) => tabKeys(event, index, steps.length, setIndex)}
        className="relative grid gap-3"
      >
        {steps.map((step, position) => {
          const isOpen = position === index;
          return (
            <button
              key={step.title}
              type="button"
              role="tab"
              id={`step-${position}`}
              aria-selected={isOpen}
              aria-controls="step-panel"
              tabIndex={isOpen ? 0 : -1}
              onClick={() => setIndex(position)}
              className="group relative flex cursor-pointer gap-5 rounded-md py-4 pr-4 text-left"
            >
              {position < steps.length - 1 && (
                <span aria-hidden="true" className="absolute top-12 -bottom-7 left-[0.6875rem] border-l border-dashed border-night-muted" />
              )}
              <span
                aria-hidden="true"
                className={`relative mt-2.5 size-6 shrink-0 rounded-full border-6 border-ink transition-colors duration-150 ${isOpen ? "bg-coral" : "bg-night-muted group-hover:bg-white"}`}
              />
              <span aria-hidden="true" className={`w-10 shrink-0 font-serif text-3xl leading-10 ${isOpen ? "text-coral" : "text-night-muted"}`}>
                0{position + 1}
              </span>
              <span>
                <span className="block text-2xl leading-10 tracking-tight underline-offset-6 group-hover:underline">{step.title}</span>
                <span className={`mt-1 block text-lg leading-snug ${isOpen ? "text-white" : "text-night-muted"}`}>{step.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div id="step-panel" role="tabpanel" aria-labelledby={`step-${index}`} className="on-light min-h-[27rem] rounded-md bg-white p-7 text-foreground xl:p-9">
        <div key={index} className="fade-in">
          <Preview />
        </div>
      </div>
    </div>
  );
}

function UploadPreview() {
  return (
    <>
      <div className="flex items-center gap-4 border-b border-line pb-5">
        <Icon name="clauses" className="size-9" />
        <div>
          <h3 className="text-2xl tracking-tight">{contractName}</h3>
          <p className="text-muted">The sample contract, {clauses.length} clauses</p>
        </div>
      </div>
      <p className="mt-5 leading-relaxed">{preamble}</p>
      <ul className="mt-5 grid grid-cols-3 gap-4">
        {[
          ["Word file", `One .docx, up to ${inputLimits.fileText}`],
          ["Pasted text", `Up to ${inputLimits.textCharacters.toLocaleString("en-US")} characters`],
          ["Sample", "A short vendor agreement"],
        ].map(([title, text]) => (
          <li key={title} className="border-l border-line pl-4">
            <span className="block font-semibold">{title}</span>
            <span className="text-muted">{text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-md border-2 border-ink p-4">
        <strong>Do not upload confidential contracts.</strong> The text is sent to Google Gemini. On its free tier, Google may use it.
      </p>
    </>
  );
}

const labels: { status: Status; text: string; example: string }[] = [
  {
    status: "red",
    text: "The wording clearly goes against a rule. You get suggested new wording.",
    example: `Clause 2: ${payment.reason}`,
  },
  {
    status: "yellow",
    text: "The wording is unclear, or the choice is a business one. A person should look.",
    example: `Clause 6: ${clauses[5].findings[0].reason}`,
  },
  {
    status: "green",
    text: "No conflict with the rules was found. This is not a legal approval.",
    example: `Clause 7: ${clauses[6].title}`,
  },
];

function ReviewPreview() {
  return (
    <>
      <h3 className="text-2xl tracking-tight">Three labels show where to look</h3>
      <ul className="mt-3">
        {labels.map(({ status, text, example }) => (
          <li key={status} className="grid gap-x-6 gap-y-2 border-t border-line py-5 first:border-0 xl:grid-cols-[12.5rem_1fr]">
            <span>
              <StatusLabel status={status} />
            </span>
            <span>
              <span className="block text-lg">{text}</span>
              <span className="mt-1 block text-muted">{example}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function DecidePreview() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="mr-auto text-2xl tracking-tight">{payment.title}</h3>
        <DecisionTag text={shortDecision.accepted} />
        <StatusLabel status="red" quiet />
      </div>
      <Diff before={payment.quote} after={payment.suggestion!} beforeTitle="Original" afterTitle="New wording" />
      <ul className="mt-6 grid grid-cols-3 gap-4">
        {[
          ["Accept or edit", "Your new wording goes into the Word file."],
          ["Reject or keep", "The original wording stays."],
          ["Mark for legal", "The original stays until your legal team answers."],
        ].map(([title, text]) => (
          <li key={title} className="border-l border-line pl-4">
            <span className="block font-semibold">{title}</span>
            <span className="text-muted">{text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
