"use client";

import { plural, type Decision, type Decisions } from "@/lib/decisions";
import type { Clause } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { ClauseLabels } from "./ClauseRow";
import { FindingCard } from "./FindingCard";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

export type Drafts = Record<string, string | undefined>;

export function ClausePanel({
  clauses,
  clause,
  decisions,
  drafts,
  left,
  isSaved,
  onDecide,
  onDraft,
  onOpen,
  onClose,
}: {
  clauses: Clause[];
  clause: Clause;
  decisions: Decisions;
  drafts: Drafts;
  left: number;
  isSaved: boolean;
  onDecide: (findingId: string, decision: Decision | undefined) => void;
  onDraft: (findingId: string, text: string | undefined) => void;
  onOpen: (clauseId: string) => void;
  onClose: () => void;
}) {
  const index = clauses.indexOf(clause);
  const previous = clauses[index - 1];
  const next = clauses[index + 1];

  return (
    <Modal side labelledBy="clause-title" onClose={onClose}>
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-app-line px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <p className="text-sm text-app-muted">
              Clause {index + 1} of {clauses.length}
              {isSaved && <span className="font-medium text-app-blue"> (Saved example)</span>}
            </p>
            <h2 id="clause-title" aria-live="polite" className="text-xl font-semibold tracking-tight">
              {clause.number}. {clause.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-app-line hover:bg-app"
          >
            <Icon name="close" />
          </button>
        </header>

        <div key={clause.id} data-panel-body className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
          <div className="grid grid-cols-1 gap-4">
            {clause.findings.length === 0 ? (
              <>
                <div className="flex">
                  <ClauseLabels clause={clause} />
                </div>
                <p className="leading-relaxed whitespace-pre-line">{clause.text}</p>
                <details>
                  <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-app-blue underline-offset-4 hover:underline">
                    Why this label?
                  </summary>
                  <p>{clause.greenReason}</p>
                </details>
                <p className="text-sm text-app-muted">
                  Nothing to decide here. This label is not a legal approval.
                </p>
              </>
            ) : (
              <>
                <details>
                  <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-app-blue underline-offset-4 hover:underline">
                    Read the full clause
                  </summary>
                  <p className="leading-relaxed whitespace-pre-line">{clause.text}</p>
                </details>
                {clause.findings.map((finding) => (
                  <FindingCard
                    key={finding.id}
                    finding={finding}
                    decision={decisions[finding.id]}
                    draft={drafts[finding.id]}
                    onDecide={(decision) => onDecide(finding.id, decision)}
                    onDraft={(text) => onDraft(finding.id, text)}
                  />
                ))}
              </>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-app-line px-4 py-3 md:px-6">
          <AppButton
            aria-disabled={!previous}
            className="aria-disabled:cursor-not-allowed aria-disabled:border-app-line aria-disabled:text-app-muted"
            onClick={() => previous && onOpen(previous.id)}
          >
            Previous <span className="sr-only">clause</span>
          </AppButton>
          <p role="status" className="text-sm font-medium">
            {left > 0 ? `${plural(left, "decision")} left` : "All decided"}
          </p>
          <AppButton
            aria-disabled={!next}
            className="aria-disabled:cursor-not-allowed aria-disabled:border-app-line aria-disabled:text-app-muted"
            onClick={() => next && onOpen(next.id)}
          >
            Next <span className="sr-only">clause</span>
          </AppButton>
        </footer>
      </div>
    </Modal>
  );
}
