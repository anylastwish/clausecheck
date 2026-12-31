"use client";

import { useState } from "react";
import { Diff, Wording } from "@/components/review/Diff";
import { EscalateTag } from "@/components/ui/EscalateTag";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { playbookRules, type Rule } from "@/data/playbook";
import saved from "@/data/savedSample.json";
import { appConfig } from "@/lib/config";
import { daysIn, demoLabel, withDays } from "@/lib/noticeDemo";
import type { Clause } from "@/lib/reviewTypes";
import { DaysSlider } from "./DaysSlider";
import { tabKeys } from "./tabKeys";

const clauses = saved.result.clauses as Clause[];
const withSlider = ["termination", "payment"];

export function PlaybookExplorer() {
  const [index, setIndex] = useState(1);
  const rule = playbookRules[index];
  return (
    <>
      <div className="mt-12 grid items-start gap-12 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-16">
        <div
          role="tablist"
          aria-label="The seven rules"
          aria-orientation="vertical"
          onKeyDown={(event) => tabKeys(event, index, playbookRules.length, setIndex)}
          className="tree tree-light"
        >
          {playbookRules.map(({ id, title }, position) => (
            <div key={id} role="presentation" className="py-0.5">
              <button
                type="button"
                role="tab"
                id={`rule-${id}`}
                aria-selected={position === index}
                aria-controls="rule-panel"
                tabIndex={position === index ? 0 : -1}
                onClick={() => setIndex(position)}
                className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded px-4 text-left text-lg transition-colors duration-150 ${
                  position === index ? "bg-ink text-white" : "hover:bg-white"
                }`}
              >
                <span aria-hidden="true" className={`font-serif ${position === index ? "text-coral" : "text-muted"}`}>
                  0{position + 1}
                </span>
                {title}
              </button>
            </div>
          ))}
        </div>
        <div id="rule-panel" role="tabpanel" aria-labelledby={`rule-${rule.id}`} className="card p-7 xl:p-9">
          <RuleExample key={rule.id} rule={rule} />
        </div>
      </div>
      <p className="mt-6 text-sm text-muted">Good to know: {appConfig.name} checks the clauses in your contract. It cannot tell you if one is missing.</p>
    </>
  );
}

function RuleExample({ rule }: { rule: Rule }) {
  const clause = clauses.find(({ findings }) => findings.some(({ ruleId }) => ruleId === rule.id))!;
  const finding = clause.findings.find(({ ruleId }) => ruleId === rule.id)!;
  const hasSlider = withSlider.includes(rule.id);
  const [days, setDays] = useState(daysIn(finding.quote));
  const label = hasSlider ? demoLabel(days) : finding.label;
  const sentence = hasSlider ? withDays(finding.quote, days) : finding.quote;
  const place = `In the sample contract, clause ${clause.number}`;

  return (
    <div className="fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-3xl tracking-tight">{rule.title}</h3>
          <p className="mt-2 text-lg">{rule.plain}</p>
        </div>
        <div aria-live="polite" data-demo-label className="flex gap-2 pt-1.5">
          <StatusLabel status={label} />
          {finding.escalateReason && label === "red" && <EscalateTag />}
        </div>
      </div>

      {hasSlider && <DaysSlider days={days} onDays={setDays} name={rule.id === "payment" ? "Days to pay" : "Days of notice"} />}

      <div data-demo-text className="mt-6">
        {label === "green" ? (
          <Wording title={`${place}, with your number`}>{sentence}</Wording>
        ) : finding.suggestion ? (
          <Diff
            before={sentence}
            after={finding.suggestion}
            beforeTitle={sentence === finding.quote ? place : `${place}, with your number`}
            afterTitle={finding.suggestionNote ? "Draft wording" : "Suggested wording"}
          />
        ) : (
          <Wording title={place}>{sentence}</Wording>
        )}
        {label === "green" && <p className="mt-3">Long enough, so no new wording is needed.</p>}
        {finding.suggestionNote && <p className="mt-2 text-sm font-medium">{finding.suggestionNote}</p>}
      </div>

      <dl className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-5 xl:grid-cols-2">
        <div>
          <dt className="font-semibold">Why it matters</dt>
          <dd className="mt-1 text-muted">{rule.why}</dd>
        </div>
        {rule.ambiguity && (
          <div>
            <dt className="font-semibold">Why a person must decide</dt>
            <dd className="mt-1 text-muted">{rule.ambiguity}</dd>
          </div>
        )}
        {finding.remainingRisk && (
          <div>
            <dt className="font-semibold">Still open after this change</dt>
            <dd className="mt-1 text-muted">{finding.remainingRisk}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
