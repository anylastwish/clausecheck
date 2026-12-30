import { splitContract, type SplitResult } from "../pipeline/splitter.ts";
import type { Decisions } from "./decisions.ts";
import { DocxError, editDocx, makeDocx, readDocx, type Paragraph } from "./docx.ts";
import type { ReviewResult } from "./reviewTypes.ts";
import { applyEdits, clauseEdits, locate, type TextEdit } from "./textEdits.ts";

export type ContractSource = { kind: "file"; bytes: Uint8Array } | { kind: "text"; text: string };

const squash = (text: string) => text.replace(/\s+/g, "");

/**
 * The contract as a Word file, with accepted and edited wording.
 * Everything else keeps the original wording. Runs in the browser, so the contract is not sent again.
 */
export function exportContract(source: ContractSource, result: ReviewResult, decisions: Decisions): Uint8Array {
  const input = source.kind === "file" ? readDocx(source.bytes).text : source.text;
  const split = splitContract(input);
  if (!split.ok) throw new DocxError("The contract could not be read again, so no file was created.");
  const { source: text, regions } = split;

  const edits: TextEdit[] = [];
  const bodies = new Map<string, number>();
  for (const clause of result.clauses) {
    const region = regions[clause.id];
    const place = region && locate(text.slice(region.start, region.end), clause.text);
    if (!place) throw new DocxError("A clause was not found in the contract, so no file was created.");
    const start = region.start + place.start;
    bodies.set(clause.id, start);
    const own = clauseEdits(text.slice(start, region.start + place.end), clause, decisions);
    if (!own.ok) throw new DocxError(`Clause ${clause.number} has two changes to the same words.`);
    edits.push(...own.edits.map((edit) => ({ ...edit, start: edit.start + start, end: edit.end + start })));
  }

  const wanted = applyEdits(text, edits);
  const bytes = source.kind === "file" ? editDocx(source.bytes, edits) : makeDocx(paragraphs(split, bodies, edits));

  // Proof before the user gets the file: read it back and compare. Changes that remove whole
  // paragraphs can also remove or shift automatic numbers, so those are compared in parts.
  const crossesLines = edits.some((edit) => text.slice(edit.start, edit.end).includes("\n"));
  const got = squash(readDocx(bytes).text);
  const correct = crossesLines ? edits.every((edit) => got.includes(squash(edit.text))) : got === squash(wanted);
  if (!correct) throw new DocxError("The Word file did not pass its check, so it was not given to you.");
  return bytes;
}

/** Pasted text has no styles, so the title and the clause headings get simple ones. */
function paragraphs(split: SplitResult & { ok: true }, bodies: Map<string, number>, edits: TextEdit[]): Paragraph[] {
  const { source, regions } = split;
  const result: Paragraph[] = [];
  const pieces: { start: number; end: number; bold: boolean }[] = [];
  for (const [id, region] of Object.entries(regions).sort(([, x], [, y]) => x.start - y.start)) {
    const body = id === "c0" ? region.start : (bodies.get(id) ?? region.start);
    pieces.push({ start: region.start, end: body, bold: true }, { start: body, end: region.end, bold: false });
  }
  let line: Paragraph["runs"] = [];
  const endLine = () => {
    if (line.some(({ text }) => text.trim())) result.push({ runs: line });
    line = [];
  };
  for (const { start, end, bold } of pieces) {
    const inside = edits.filter((edit) => edit.start >= start && edit.end <= end && !bold);
    const text = applyEdits(
      source.slice(start, end),
      inside.map((edit) => ({ ...edit, start: edit.start - start, end: edit.end - start })),
    );
    text.split("\n").forEach((part, index) => {
      if (index > 0) endLine();
      if (part) line.push({ text: part, bold });
    });
  }
  endLine();
  if (split.hasName && result[0]) result[0].title = true;
  return result;
}

export function fileName(contractName: string): string {
  const name = contractName.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 60);
  return `${name || "contract"}-reviewed.docx`;
}
