import { verifyQuote } from "../pipeline/verifyQuote.ts";
import { newWording, type Decisions } from "./decisions.ts";
import type { Clause, Finding } from "./reviewTypes.ts";

/** Replace the characters from `start` to `end` with `text`. */
export type TextEdit = { start: number; end: number; text: string };

type Word = { key: string; start: number; end: number };

/** Curly and straight quote marks count as the same word, so they never show up as a change. */
const words = (text: string): Word[] =>
  [...text.matchAll(/\S+/g)].map((match) => ({
    key: match[0].replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"'),
    start: match.index,
    end: match.index + match[0].length,
  }));

const largestTable = 4_000_000;

/** The smallest word-by-word edits that turn `before` into `after`. */
export function wordEdits(before: string, after: string): TextEdit[] {
  const a = words(before);
  const b = words(after);
  let head = 0;
  while (head < a.length && head < b.length && a[head].key === b[head].key) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail].key === b[b.length - 1 - tail].key) tail++;
  const rows = a.length - head - tail;
  const columns = b.length - head - tail;

  // Matched pairs between the common start and end (longest common subsequence).
  const pairs: [number, number][] = [];
  if (rows > 0 && columns > 0 && rows * columns <= largestTable) {
    const width = columns + 1;
    const length = new Uint32Array((rows + 1) * width);
    for (let i = rows - 1; i >= 0; i--)
      for (let j = columns - 1; j >= 0; j--)
        length[i * width + j] =
          a[head + i].key === b[head + j].key
            ? length[(i + 1) * width + j + 1] + 1
            : Math.max(length[(i + 1) * width + j], length[i * width + j + 1]);
    for (let i = 0, j = 0; i < rows && j < columns; ) {
      if (a[head + i].key === b[head + j].key) pairs.push([head + i++, head + j++]);
      else if (length[(i + 1) * width + j] >= length[i * width + j + 1]) i++;
      else j++;
    }
  }
  pairs.push([a.length - tail, b.length - tail]);

  const edits: TextEdit[] = [];
  let i = head;
  let j = head;
  for (const [nextI, nextJ] of pairs) {
    const removes = nextI > i;
    const adds = nextJ > j;
    if (removes && adds) {
      edits.push({ start: a[i].start, end: a[nextI - 1].end, text: after.slice(b[j].start, b[nextJ - 1].end) });
    } else if (adds && i > 0) {
      const at = a[i - 1].end;
      edits.push({ start: at, end: at, text: after.slice(b[j - 1].end, b[nextJ - 1].end) });
    } else if (adds) {
      const at = a[0]?.start ?? 0;
      edits.push({ start: at, end: at, text: after.slice(b[j].start, b[nextJ]?.start ?? b[nextJ - 1].end) });
    } else if (removes) {
      edits.push(
        i > 0
          ? { start: a[i - 1].end, end: a[nextI - 1].end, text: "" }
          : { start: a[0].start, end: a[nextI]?.start ?? a[nextI - 1].end, text: "" },
      );
    }
    i = nextI + 1;
    j = nextJ + 1;
  }
  return edits;
}

export function applyEdits(text: string, edits: TextEdit[]): string {
  return [...edits]
    .sort((x, y) => y.start - x.start || y.end - x.end)
    .reduce((now, edit) => now.slice(0, edit.start) + edit.text + now.slice(edit.end), text);
}

const same = (x: TextEdit, y: TextEdit) => x.start === y.start && x.end === y.end && x.text === y.text;
const clash = (x: TextEdit, y: TextEdit) =>
  (x.start < y.end && y.start < x.end) || (x.start === x.end && y.start === y.end && x.start === y.start);

export type ClauseEdits =
  /** `combined` means several decisions changed the same passage, so a person should read the result. */
  | { ok: true; edits: TextEdit[]; combined: boolean }
  | { ok: false; findings: Finding[] };

/** Finds a passage in a text. Forgives only spacing and quote marks. */
export function locate(text: string, passage: string): { start: number; end: number } | null {
  const start = text.indexOf(passage);
  if (start >= 0) return { start, end: start + passage.length };
  const found = verifyQuote(text, passage);
  return found.found ? found : null;
}

/**
 * All accepted and edited wording of one clause, as edits on `text`.
 * Two changes to the same words are never guessed at: the user must choose.
 */
export function clauseEdits(text: string, clause: Clause, decisions: Decisions): ClauseEdits {
  const taken: { finding: Finding; edits: TextEdit[]; start: number; end: number }[] = [];
  const problems = new Set<Finding>();
  let combined = false;
  for (const finding of clause.findings) {
    const wording = newWording(finding, decisions[finding.id]);
    if (!wording) continue;
    const place = locate(text, finding.quote);
    if (!place) {
      problems.add(finding);
      continue;
    }
    const edits = wordEdits(text.slice(place.start, place.end), wording).map((edit) => ({
      ...edit,
      start: edit.start + place.start,
      end: edit.end + place.start,
    }));
    for (const other of taken) {
      if (place.start < other.end && other.start < place.end) combined = true;
      if (edits.some((x) => other.edits.some((y) => clash(x, y) && !same(x, y)))) {
        problems.add(other.finding);
        problems.add(finding);
      }
    }
    taken.push({ finding, edits, ...place });
  }
  if (problems.size > 0) return { ok: false, findings: [...problems] };
  const edits: TextEdit[] = [];
  for (const edit of taken.flatMap((item) => item.edits)) if (!edits.some((other) => same(edit, other))) edits.push(edit);
  return { ok: true, edits: edits.sort((x, y) => x.start - y.start || x.end - y.end), combined };
}
