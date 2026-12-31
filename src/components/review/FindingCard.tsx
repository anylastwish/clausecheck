"use client";

import { useId, useState } from "react";
import { EscalateTag } from "@/components/ui/EscalateTag";
import { playbookRules } from "@/data/playbook";
import { decisionText, newWording, wordingProblem, type Decision } from "@/lib/decisions";
import type { Finding } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { LabelsWithDecisions } from "./ClauseRow";
import { Diff, Wording } from "./Diff";
import { Icon } from "./Icon";

/** Says who the wording comes from. Edited wording is never shown as checked by AI. */
export function WordingSource({ kind }: { kind: Decision["kind"] }) {
  return (
    <span className="rounded-full border border-line bg-page px-3 py-1 text-sm font-medium">
      {decisionText[kind]}
    </span>
  );
}

/** Accepting a suggestion must never look as if it solved everything. */
export function RemainingRisk({ text }: { text: string }) {
  return (
    <p data-remaining-risk className="mt-3 flex gap-2.5 rounded-lg border-2 border-ink bg-white p-3">
      <Icon name="info" className="mt-0.5 size-5" />
      <span>
        <strong>Still open after this change:</strong> {text}
      </span>
    </p>
  );
}

const afterDecision: Record<Decision["kind"], string> = {
  accepted: "The suggested wording replaces the original.",
  edited: "Your wording replaces the original. It has not been checked against the rules.",
  rejected: "The original wording stays, and it still breaks the rule.",
  legal: "The original wording stays for now. Ask your legal team before you sign.",
  kept: "The original wording stays.",
};

export function FindingCard({
  finding,
  decision,
  draft,
  onDecide,
  onDraft,
  nextText,
  clauseDecided,
  isBeside = false,
  onNext,
}: {
  finding: Finding;
  decision: Decision | undefined;
  /** Unsaved wording. undefined when the editor is closed. */
  draft: string | undefined;
  onDecide: (decision: Decision | undefined) => void;
  onDraft: (text: string | undefined) => void;
  nextText: string;
  /** Every finding of this clause is decided. */
  clauseDecided: boolean;
  /** Stands beside the contract: less frame, and the buttons stay in view. */
  isBeside?: boolean;
  onNext: () => void;
}) {
  const id = useId();
  const [problem, setProblem] = useState<string | null>(null);
  // After a click, the used button disappears. Move focus to its replacement.
  const [acted, setActed] = useState(false);

  const rule = playbookRules.find((item) => item.id === finding.ruleId);
  const wording = newWording(finding, decision);
  const editing = draft !== undefined;

  function decide(next: Decision | undefined) {
    setActed(true);
    onDecide(next);
  }

  function openEditor() {
    setActed(true);
    setProblem(null);
    onDraft(finding.suggestion ?? finding.quote);
  }

  function save() {
    const text = (draft ?? "").trim();
    const found = wordingProblem(finding, text);
    setProblem(found);
    if (found) return;
    decide(text === finding.suggestion ? { kind: "accepted" } : { kind: "edited", text });
  }

  return (
    <article aria-labelledby={`${id}-title`} data-finding={finding.id} className={isBeside ? "border-b border-line px-6 pt-3 last:border-0" : "card-inner p-4 md:p-5"}>
      <div className="flex flex-wrap items-center gap-2">
        <LabelsWithDecisions findings={[finding]} decisions={decision ? { [finding.id]: decision } : {}} />
        {finding.escalateReason && <EscalateTag quiet={clauseDecided} />}
      </div>
      <h3 id={`${id}-title`} tabIndex={-1} className={`${isBeside ? "mt-1.5" : "mt-3"} scroll-mt-14 text-lg font-semibold`}>
        {finding.title}
      </h3>
      <p className="mt-1">{finding.reason}</p>

      <div className={isBeside ? "mt-2" : "mt-4"}>
        {wording ? (
          <Diff newFirst={isBeside} before={finding.quote} after={wording} afterTitle="New wording" />
        ) : finding.suggestion ? (
          <Diff
            newFirst={isBeside}
            before={finding.quote}
            after={finding.suggestion}
            afterTitle={finding.suggestionNote ? "Draft wording" : "Suggested"}
          />
        ) : (
          <div className="grid gap-3">
            <Wording title="Original">{finding.quote}</Wording>
            <p className="text-sm text-muted">
              {finding.couldNotCheck
                ? "No wording is suggested, because the AI could not finish this clause."
                : "No wording is suggested, because the right answer depends on your company."}
            </p>
          </div>
        )}
        {finding.remainingRisk && decision?.kind !== "edited" && <RemainingRisk text={finding.remainingRisk} />}
        {finding.suggestionNote && !wording && (
          <p className="mt-2 text-sm font-medium">{finding.suggestionNote}</p>
        )}
      </div>

      <dl className="mt-4 grid gap-3">
        <div>
          <dt className="text-sm font-medium text-muted">Rule</dt>
          <dd>{rule ? `${rule.title}: ${rule.plain}` : "No rule covers this wording."}</dd>
        </div>
        {finding.escalateReason && (
          <div>
            <dt className="text-sm font-medium text-muted">Why escalate?</dt>
            <dd>{finding.escalateReason} Get senior or legal sign-off.</dd>
          </div>
        )}
      </dl>

      <details className="mt-3">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-coral-text underline underline-offset-4 hover:text-ink">
          Why this label?
        </summary>
        <p className="pb-2">{finding.whyLabel}</p>
        {finding.checks && finding.checks.length > 0 && (
          <ul className="grid gap-2 pb-2">
            {finding.checks
              .filter(({ passed }) => passed !== null)
              .map(({ name, passed, note }) => (
                <li key={name}>
                  <strong className="font-semibold">{passed ? "Yes" : "No"}:</strong> {name}
                  {note && <span className="block text-muted">{note}</span>}
                </li>
              ))}
          </ul>
        )}
      </details>

      <div className={`mt-2 border-t border-line ${isBeside ? "py-2.5" : "pt-4"} ${isBeside && !editing ? "sticky bottom-0 bg-white" : ""}`}>
        {/* Keys stop React reusing one button as another, which would lose keyboard focus. */}
        {editing ? (
          <div key="editor">
            <label htmlFor={`${id}-text`} className="font-medium">
              Your wording
            </label>
            <textarea
              id={`${id}-text`}
              autoFocus={acted}
              value={draft}
              rows={6}
              aria-describedby={`${id}-problem`}
              aria-invalid={problem !== null}
              onChange={(event) => {
                onDraft(event.target.value);
                setProblem(null);
              }}
              className="mt-2 block w-full rounded border border-control p-3 leading-relaxed"
            />
            <p id={`${id}-problem`} role="alert" className="mt-2 text-sm font-medium text-label-red empty:hidden">
              {problem}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <AppButton variant="primary" onClick={save}>
                Save wording
              </AppButton>
              <AppButton onClick={() => onDraft(undefined)}>Cancel</AppButton>
            </div>
          </div>
        ) : decision ? (
          <div key="decided" className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 basis-56">
              <WordingSource kind={decision.kind} />
              <p role={acted ? "status" : undefined} className="mt-2">
                {afterDecision[decision.kind]}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <AppButton onClick={() => decide(undefined)}>
                <Icon name="undo" className="size-4.5" /> Undo
              </AppButton>
              {acted && (
                <AppButton variant="primary" autoFocus onClick={onNext}>
                  {nextText}
                </AppButton>
              )}
            </div>
          </div>
        ) : finding.label === "red" ? (
          <div key="red" className="flex flex-wrap gap-2">
            <AppButton variant="primary" autoFocus={acted} onClick={() => decide({ kind: "accepted" })}>
              Accept
            </AppButton>
            <AppButton onClick={openEditor}>Edit</AppButton>
            <AppButton onClick={() => decide({ kind: "rejected" })}>Reject</AppButton>
          </div>
        ) : (
          <div key="yellow" className="flex flex-wrap gap-2">
            <AppButton variant="primary" autoFocus={acted} onClick={() => decide({ kind: "legal" })}>
              Mark for legal
            </AppButton>
            <AppButton onClick={() => decide({ kind: "kept" })}>Keep original</AppButton>
            <AppButton onClick={openEditor}>Write my own</AppButton>
          </div>
        )}
      </div>
    </article>
  );
}
