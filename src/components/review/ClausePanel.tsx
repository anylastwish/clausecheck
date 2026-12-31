"use client";

import { useEffect, useRef } from "react";
import { plural, type Decision, type Decisions } from "@/lib/decisions";
import { allDecided } from "@/lib/decisionView";
import type { Clause } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { ClauseLabels } from "./ClauseRow";
import { FindingCard } from "./FindingCard";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

export type Drafts = Record<string, string | undefined>;

/** Which finding to jump to. A new object each time, so the same finding can be asked for twice. */
export type Target = { findingId: string };

type Props = {
  clauses: Clause[];
  clause: Clause;
  decisions: Decisions;
  drafts: Drafts;
  left: number;
  isSaved: boolean;
  target: Target | null;
  onDecide: (findingId: string, decision: Decision | undefined) => void;
  onDraft: (findingId: string, text: string | undefined) => void;
  onOpen: (clauseId: string) => void;
  /** After a decision: go to the next open finding, or to the summary when none is left. */
  onNext: (findingId: string) => void;
};

/** The findings of one clause, in a window at the side. */
export function ClausePanel({ onClose, ...props }: Props & { onClose: () => void }) {
  return (
    <Modal side labelledBy="clause-title" onClose={onClose}>
      <ClauseFindings {...props} onClose={onClose} />
    </Modal>
  );
}

/** The findings of one clause. Fills the height it is given. Without `onClose` it stands beside the contract. */
export function ClauseFindings({
  clauses,
  clause,
  decisions,
  drafts,
  left,
  isSaved,
  target,
  onDecide,
  onDraft,
  onOpen,
  onNext,
  onClose,
}: Props & { onClose?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (target) box.current?.querySelector<HTMLElement>(`[data-finding="${CSS.escape(target.findingId)}"] h3`)?.focus();
  }, [target]);

  const isBeside = !onClose;
  const index = clauses.indexOf(clause);
  const previous = clauses[index - 1];
  const next = clauses[index + 1];

  return (
      <div ref={box} className="flex h-full min-h-0 flex-col">
        <header className={`findings-head flex justify-between gap-3 border-b border-line px-4 md:px-6 ${isBeside ? "items-center py-2" : "items-start py-3"}`}>
          <div className="min-w-0">
            {!isBeside && (
              <p className="text-sm text-muted">
                Clause {index + 1} of {clauses.length}
                {isSaved && <span className="font-medium text-ink"> (Saved example)</span>}
              </p>
            )}
            <h2 id="clause-title" aria-live="polite" className="font-serif text-2xl">
              {clause.number}. {clause.title}
            </h2>
          </div>
          {isBeside && (
            <div className="flex shrink-0 items-center gap-2">
              {[
                { name: "Previous clause", turn: "rotate-180", target: previous },
                { name: "Next clause", turn: "", target: next },
              ].map(({ name, turn, target: to }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  title={name}
                  aria-disabled={!to}
                  onClick={() => to && onOpen(to.id)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-control bg-white hover:bg-page aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-control"
                >
                  <Icon name="chevron" className={`size-4.5 ${turn}`} />
                </button>
              ))}
            </div>
          )}
          {onClose && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-control bg-white hover:bg-page"
            >
              <Icon name="close" />
            </button>
          )}
        </header>

        <div key={clause.id} data-panel-body className={`flex-1 overflow-y-auto ${isBeside ? "scroll-pb-24" : "px-4 py-4 md:px-6"}`}>
          <div className={`grid grid-cols-1 ${!isBeside ? "gap-4" : clause.findings.length === 0 ? "gap-4 px-6 py-4" : ""}`}>
            {clause.findings.length === 0 ? (
              <>
                <div className="flex">
                  <ClauseLabels clause={clause} decisions={decisions} />
                </div>
                <p className="leading-relaxed whitespace-pre-line">{clause.text}</p>
                <details>
                  <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-coral-text underline underline-offset-4 hover:text-ink">
                    Why this label?
                  </summary>
                  <p>{clause.greenReason}</p>
                </details>
                <p className="text-sm text-muted">
                  Nothing to decide here. This label is not a legal approval.
                </p>
              </>
            ) : (
              <>
                {!isBeside && (
                  <details>
                    <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-coral-text underline underline-offset-4 hover:text-ink">
                      Read the full clause
                    </summary>
                    <p className="leading-relaxed whitespace-pre-line">{clause.text}</p>
                  </details>
                )}
                {clause.findings.map((finding) => (
                  <FindingCard
                    key={finding.id}
                    finding={finding}
                    decision={decisions[finding.id]}
                    draft={drafts[finding.id]}
                    onDecide={(decision) => onDecide(finding.id, decision)}
                    onDraft={(text) => onDraft(finding.id, text)}
                    clauseDecided={allDecided(clause.findings, decisions)}
                    isBeside={isBeside}
                    nextText={left > 0 ? "Next undecided" : "See the summary"}
                    onNext={() => onNext(finding.id)}
                  />
                ))}
              </>
            )}
          </div>
        </div>

        {!isBeside && (
          <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-3 md:px-6">
            <AppButton
              aria-disabled={!previous}
              className="max-sm:px-4 aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-muted"
              onClick={() => previous && onOpen(previous.id)}
            >
              Previous <span className="sr-only">clause</span>
            </AppButton>
            <p role="status" className="text-sm font-medium">
              {left > 0 ? `${plural(left, "decision")} left` : "All decided"}
            </p>
            <AppButton
              aria-disabled={!next}
              className="max-sm:px-4 aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-muted"
              onClick={() => next && onOpen(next.id)}
            >
              Next <span className="sr-only">clause</span>
            </AppButton>
          </footer>
        )}
      </div>
  );
}
