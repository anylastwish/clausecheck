"use client";

import { useEffect, useRef, useState } from "react";
import { contractClause, type ContractPart } from "@/lib/contractView";
import type { Decisions } from "@/lib/decisions";
import { allDecided } from "@/lib/decisionView";
import type { Clause, ReviewResult } from "@/lib/reviewTypes";
import { ClauseLabels } from "./ClauseRow";

type OpenFinding = (clauseId: string, findingId: string) => void;

const colour = {
  red: "bg-label-red-bg decoration-label-red",
  yellow: "bg-label-yellow-bg decoration-label-yellow",
} as const;

/** The whole contract as a clean document. Every flagged quote is highlighted at its exact place. */
export function ContractView({
  result,
  decisions,
  openClause,
  onOpen,
}: {
  result: ReviewResult;
  decisions: Decisions;
  openClause: string | null;
  onOpen: OpenFinding;
}) {
  const document = useRef<HTMLElement>(null);

  // Opening a clause elsewhere, for example in the sidebar, brings it into view here.
  useEffect(() => {
    if (openClause) document.current?.querySelector(`[data-text="${CSS.escape(openClause)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [openClause]);

  return (
    <article ref={document} aria-label="Contract text" className="card relative h-full overflow-y-auto px-4 py-5 md:px-7">
      <h2 className="font-serif text-2xl text-balance">{result.contractName}</h2>
      {result.preamble && <p className="mt-2 max-w-[70ch] leading-relaxed whitespace-pre-line">{result.preamble}</p>}
      {result.clauses.map((clause) => (
        <ClauseText key={clause.id} clause={clause} decisions={decisions} isOpen={clause.id === openClause} onOpen={onOpen} />
      ))}
    </article>
  );
}

function ClauseText({ clause, decisions, isOpen, onOpen }: { clause: Clause; decisions: Decisions; isOpen: boolean; onOpen: OpenFinding }) {
  const { parts, unplaced } = contractClause(clause, decisions);
  return (
    <section
      data-text={clause.id}
      aria-labelledby={`text-${clause.id}`}
      className={`-mx-3 mt-5 scroll-m-6 rounded border-l-3 px-3 py-2 transition-colors duration-150 ${isOpen ? "border-coral" : "border-transparent"}`}
    >
      <h3 id={`text-${clause.id}`} className="font-serif text-xl">
        {clause.number}. {clause.title}
      </h3>
      <div data-clause-labels className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <ClauseLabels clause={clause} decisions={decisions} />
      </div>
      {unplaced.length > 0 && (
        <div data-unplaced className="mt-3 rounded border border-line p-3">
          <p className="text-sm text-muted">The exact place of this wording is not certain, so it is not highlighted:</p>
          {unplaced.map((finding) => (
            <button
              key={finding.id}
              type="button"
              data-highlight={finding.id}
              onClick={() => onOpen(clause.id, finding.id)}
              className="mt-1 flex min-h-9 cursor-pointer items-center rounded text-left font-medium text-coral-text underline underline-offset-4 hover:text-ink"
            >
              {finding.title}
            </button>
          ))}
        </div>
      )}
      <div className="mt-2 max-w-[70ch] leading-loose whitespace-pre-line wrap-anywhere">
        {parts.map((part, index) =>
          part.kind === "text" ? (
            <span key={index}>{part.text}</span>
          ) : (
            <Flagged key={index} clauseId={clause.id} part={part} decisions={decisions} onOpen={onOpen} />
          ),
        )}
      </div>
    </section>
  );
}

function Flagged({
  clauseId,
  part,
  decisions,
  onOpen,
}: {
  clauseId: string;
  part: Extract<ContractPart, { kind: "flagged" }>;
  decisions: Decisions;
  onOpen: OpenFinding;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const { findings, changed } = part;
  const worst = findings.find(({ label }) => label === "red") ?? findings[0];
  const isDecided = allDecided(findings, decisions);
  const open = () => onOpen(clauseId, worst.id);
  const showNew = changed && !showOriginal;
  return (
    <>
      {/* Not a real button element: that would keep a long quote from breaking across lines like text. */}
      <span
        role="button"
        tabIndex={0}
        data-highlight={worst.id}
        onClick={open}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          open();
        }}
        className="cursor-pointer rounded-xs hover:brightness-95"
      >
        {showNew ? (
          changed.map((piece, index) =>
            piece.added ? (
              <ins key={index} className="rounded-xs bg-coral-soft px-0.5 decoration-coral-text decoration-1 underline-offset-4">
                {piece.text}
              </ins>
            ) : (
              <span key={index}>{piece.text}</span>
            ),
          )
        ) : (
          <mark className={`box-decoration-clone rounded-xs px-0.5 py-0.5 text-ink underline decoration-1 underline-offset-4 ${isDecided ? "bg-page decoration-control" : colour[worst.label]}`}>
            {part.original}
          </mark>
        )}
        <span className="sr-only"> (Finding: {findings.map(({ title }) => title).join("; ")}. Open it.)</span>
      </span>
      {changed && (
        <>
          {" "}
          <button
            type="button"
            onClick={() => setShowOriginal(!showOriginal)}
            className="min-h-8 cursor-pointer rounded text-sm font-medium text-coral-text underline underline-offset-4 hover:text-ink"
          >
            {showOriginal ? "Show new wording" : "Show original"}
          </button>
        </>
      )}
      {part.conflict && (
        <span className="block text-sm font-medium text-label-red">
          Two changes touch the same words, so the original is shown. Undo or edit one of them.
        </span>
      )}
    </>
  );
}
