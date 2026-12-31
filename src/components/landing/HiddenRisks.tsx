"use client";

import { useState } from "react";
import { appButtonClass } from "@/components/review/AppButton";
import saved from "@/data/savedSample.json";

const [term, payment] = saved.result.clauses;
const riskyTerms = /(\b10 days|\b7 days|\b15 days|\b2%)/;

const points = [
  {
    title: "Reviewing by hand is slow",
    text: "Someone has to compare every clause with every rule, one by one.",
  },
  {
    title: "Risky terms are easy to miss",
    text: "7 days or 30 days: a small number in a long sentence changes what you agree to.",
  },
  {
    title: "A plain AI chatbot can sound sure when it is wrong",
    text: "It can quote words that are not in your contract, and you may not notice.",
  },
];

function Text({ children, shown }: { children: string; shown: boolean }) {
  return children.split(riskyTerms).map((piece, index) =>
    index % 2 === 1 && shown ? (
      <mark key={index} className="fade-in rounded-xs bg-coral px-1 font-semibold text-ink">
        {piece}
      </mark>
    ) : (
      piece
    ),
  );
}

export function HiddenRisks() {
  const [shown, setShown] = useState(false);
  return (
    <div className="mt-12 grid items-start gap-x-28 gap-y-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="on-light rounded-md bg-white p-7 text-foreground xl:p-9">
        <p className="text-sm text-muted">From the sample contract</p>
        {[
          { clause: term, text: `… ${term.text.slice(term.text.indexOf("unless either party"))}` },
          { clause: payment, text: payment.text },
        ].map(({ clause, text }) => (
          <div key={clause.id} className="mt-5">
            <h3 className="text-xl tracking-tight">
              {clause.number}. {clause.title}
            </h3>
            <p className="mt-1 text-lg leading-loose">
              <Text shown={shown}>{text}</Text>
            </p>
          </div>
        ))}
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" className={appButtonClass("primary")} onClick={() => setShown(!shown)}>
            {shown ? "Hide the risks" : "Show the risks"}
          </button>
          <p role="status" className="text-muted">
            {shown && "Four small terms: 10 days, 7 days, 15 days and 2%."}
          </p>
        </div>
      </div>
      <ol className="branches grid gap-12 lg:pt-6">
        {points.map((point, index) => (
          <li key={point.title} className="flex gap-6">
            <span aria-hidden="true" className="w-10 shrink-0 font-serif text-3xl leading-10 text-night-muted">
              0{index + 1}
            </span>
            <div>
              <h3 className="pt-1 text-2xl leading-8 tracking-tight text-balance">{point.title}</h3>
              <p className="mt-1 max-w-md text-lg text-night-muted">{point.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
