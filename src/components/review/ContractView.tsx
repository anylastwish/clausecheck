"use client";

import { useEffect, useRef, useState } from "react";
import { DecisionTag } from "@/components/ui/DecisionTag";
import { EscalateTag } from "@/components/ui/EscalateTag";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { contractClause, type ContractPart } from "@/lib/contractView";
import type { Decisions } from "@/lib/decisions";
import { shortDecision } from "@/lib/decisionView";
import type { Clause, Finding, ReviewResult } from "@/lib/reviewTypes";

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
    <article ref={document} aria-label="Contract text" className="card px-4 py-6 md:px-8 md:py-8">
      <h2 className="font-serif text-3xl text-balance">{result.contractName}</h2>
      {result.preamble && <p className="mt-4 max-w-[70ch] leading-relaxed whitespace-pre-line">{result.preamble}</p>}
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
      {clause.findings.length === 0 && (
        <div className="mt-2">
          <StatusLabel status="green" />
        </div>
      )}
      {unplaced.length > 0 && (
        <div data-unplaced className="mt-3 rounded border border-line p-3">
          <p className="text-sm text-muted">The exact place of this wording is not certain, so it is not highlighted:</p>
          {unplaced.map((finding) => (
            <p key={finding.id} className="mt-2">
              <Chip clauseId={clause.id} finding={finding} decisions={decisions} onOpen={onOpen} /> {finding.title}
            </p>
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
  const isDecided = findings.every(({ id }) => decisions[id]);
  const showNew = changed && !showOriginal;
  return (
    <>
      {findings.map((finding) => (
        <span key={finding.id}>
          <Chip clauseId={clauseId} finding={finding} decisions={decisions} onOpen={onOpen} />{" "}
        </span>
      ))}
      {/* A click on the text is an extra for the mouse. The label before it is the real button. */}
      <span data-passage={worst.id} onClick={() => onOpen(clauseId, worst.id)} className="cursor-pointer">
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

function Chip({ clauseId, finding, decisions, onOpen }: { clauseId: string; finding: Finding; decisions: Decisions; onOpen: OpenFinding }) {
  const decision = decisions[finding.id];
  return (
    <button
      type="button"
      data-highlight={finding.id}
      onClick={() => onOpen(clauseId, finding.id)}
      className="inline-flex min-h-8 cursor-pointer flex-wrap items-center gap-1 rounded align-middle leading-tight hover:brightness-95"
    >
      {decision && <DecisionTag text={shortDecision[decision.kind]} />}
      <StatusLabel status={finding.label} quiet={Boolean(decision)} />
      {finding.escalateReason && <EscalateTag />}
      <span className="sr-only">: {finding.title}. Open this finding.</span>
    </button>
  );
}
