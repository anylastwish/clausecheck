import type { Decisions } from "./decisions.ts";
import type { Clause, Finding } from "./reviewTypes.ts";
import { verifyQuote } from "../pipeline/verifyQuote.ts";
import { clauseEdits } from "./textEdits.ts";

/** A piece of new wording. `added` marks the words that were not in the original. */
export type Piece = { text: string; added: boolean };

export type ContractPart =
  | { kind: "text"; text: string }
  | {
      kind: "flagged";
      findings: Finding[];
      original: string;
      /** The new wording, or null while the original stays. */
      changed: Piece[] | null;
      /** Two changes touch the same words, so no new wording can be shown. */
      conflict: boolean;
    };

export type ContractClause = {
  parts: ContractPart[];
  /** Findings whose place in the text is not certain. They are listed, never highlighted. */
  unplaced: Finding[];
};

function place(text: string, quote: string): { start: number; end: number } | null {
  const found = verifyQuote(text, quote);
  // The same words twice: we cannot know which ones are meant.
  return found.found && found.once ? { start: found.start, end: found.end } : null;
}

/** Cuts a clause into plain text and flagged passages. Findings on overlapping words share one passage. */
export function contractClause(clause: Clause, decisions: Decisions): ContractClause {
  const { text } = clause;
  const unplaced: Finding[] = [];
  const placed: { start: number; end: number; findings: Finding[] }[] = [];
  for (const finding of clause.findings) {
    const found = place(text, finding.quote);
    if (found) placed.push({ ...found, findings: [finding] });
    else unplaced.push(finding);
  }
  placed.sort((x, y) => x.start - y.start);

  const passages: typeof placed = [];
  for (const next of placed) {
    const last = passages.at(-1);
    if (last && next.start < last.end) {
      last.end = Math.max(last.end, next.end);
      last.findings.push(...next.findings);
    } else passages.push(next);
  }

  const parts: ContractPart[] = [];
  let at = 0;
  for (const { start, end, findings } of passages) {
    if (start > at) parts.push({ kind: "text", text: text.slice(at, start) });
    const result = clauseEdits(text, { ...clause, findings }, decisions);
    let changed: Piece[] | null = null;
    if (result.ok && result.edits.length > 0) {
      changed = [];
      let from = start;
      for (const edit of result.edits) {
        if (edit.start > from) changed.push({ text: text.slice(from, edit.start), added: false });
        const space = edit.text.length - edit.text.trimStart().length;
        if (space > 0) changed.push({ text: edit.text.slice(0, space), added: false });
        if (edit.text.length > space) changed.push({ text: edit.text.slice(space), added: true });
        from = edit.end;
      }
      if (from < end) changed.push({ text: text.slice(from, end), added: false });
    }
    parts.push({ kind: "flagged", findings, original: text.slice(start, end), changed, conflict: !result.ok });
    at = end;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return { parts, unplaced };
}
