export type SplitClause = { id: string; number: number; title: string; text: string };

export type SplitResult =
  | {
      ok: true;
      contractName: string;
      /** false when the first line was not a title, so the name is a general one. */
      hasName: boolean;
      preamble: string;
      clauses: SplitClause[];
      /** The input with plain line ends, and where each clause (number and title included) stands in it. */
      source: string;
      regions: Record<string, { start: number; end: number }>;
    }
  | { ok: false; message: string };

/** `raw` is everything the clause came from, so we can prove nothing was lost. */
type Block = { number: number; firstLine: string; rest: string; raw: string };

const compact = (text: string) => text.replace(/\s+/g, "");
const wordCount = (text: string) => text.trim().split(/\s+/).length;

/** "3. Payment", "3) Payment", "Section 3: Payment", "Article 3 Payment". Not "3.1 Payment" or "30 days". */
const numbered =
  /^\s*(?:#+\s*)?(?:\*\*)?(?:(?:section|article|clause)\s+(\d{1,3})(?:\s*[.):–—-]\s*|\s+|$)|(\d{1,3})\s*[.)](?!\d)\s*)(.*)$/i;

/** A sentence, not a title. */
const verb = /\b(shall|will|must|may|is|are|be|agrees?|has|have|can|cannot)\b/i;

function looksLikeTitle(text: string): boolean {
  const value = text.trim();
  return value.length > 0 && value.length <= 70 && wordCount(value) <= 9 && !verb.test(value);
}

/** A short line without a full stop, in capitals or Title Case, for contracts without numbers. */
function isPlainHeading(line: string): boolean {
  const value = line.trim().replace(/^#+\s*/, "").replace(/:$/, "");
  if (!looksLikeTitle(value) || /[.;,:_]$/.test(value) || !/^[A-Z]/.test(value)) return false;
  return value.split(/\s+/).every((word) => word.length < 4 || /^[^a-z]/.test(word));
}

function titleAndText(block: Block): { title: string; text: string } {
  const first = block.firstLine.trim();
  const inline = first.match(/^(.{2,70}?)(?:\.|:| [–—-])\s+(\S.*)$/);
  if (inline && looksLikeTitle(inline[1])) {
    return { title: inline[1].trim(), text: `${inline[2]}${block.rest}`.trim() };
  }
  const alone = first.replace(/\*\*/g, "").replace(/[.:]$/, "");
  if (looksLikeTitle(alone) && block.rest.trim()) return { title: alone, text: block.rest.trim() };
  return { title: `Clause ${block.number}`, text: `${block.firstLine}${block.rest}`.trim() };
}

function toBlocks(lines: string[], starts: { line: number; number: number; firstLine: string }[]): Block[] {
  return starts.map((start, index) => {
    const body = lines.slice(start.line, starts[index + 1]?.line);
    const rest = body.slice(1).join("\n");
    return { number: start.number, firstLine: start.firstLine, rest: rest ? `\n${rest}` : "", raw: body.join("\n") };
  });
}

function readableName(line: string): string {
  const name = line.trim().replace(/^#+\s*/, "");
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

const unreliable = (detail: string): SplitResult => ({
  ok: false,
  message: `The contract could not be split into clauses safely. ${detail} Number the clauses 1, 2, 3, each on a new line, and try again.`,
});

/** Splits a contract into its top-level clauses. Sub-clauses such as 3.1 stay inside clause 3. */
export function splitContract(input: string): SplitResult {
  const source = input.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "");
  if (!source.trim()) return { ok: false, message: "The contract is empty." };
  const lines = source.split("\n");

  let starts = lines.flatMap((line, index) => {
    const match = line.match(numbered);
    return match ? [{ line: index, number: Number(match[1] ?? match[2]), firstLine: match[3] }] : [];
  });

  if (starts.length >= 2) {
    const jump = starts.findIndex((start, index) => index > 0 && start.number !== starts[index - 1].number + 1);
    if (jump > 0) {
      return unreliable(`The numbering goes from ${starts[jump - 1].number} to ${starts[jump].number}.`);
    }
  } else {
    const firstText = lines.findIndex((line) => line.trim());
    const headings = lines.flatMap((line, index) => {
      if (index === firstText || !isPlainHeading(line)) return [];
      const next = lines.slice(index + 1).find((other) => other.trim());
      return next && !isPlainHeading(next) ? [{ line: index, firstLine: line.trim() }] : [];
    });
    if (headings.length < 2) return unreliable("No numbered clauses or clear headings were found.");
    starts = headings.map((heading, index) => ({ ...heading, number: index + 1 }));
  }

  const blocks = toBlocks(lines, starts);
  const before = lines.slice(0, starts[0].line);
  const nameLine = before.findIndex((line) => line.trim());
  const hasName = nameLine >= 0 && looksLikeTitle(before[nameLine]);
  const contractName = hasName ? readableName(before[nameLine]) : "Contract";
  const preamble = before.slice(hasName ? nameLine + 1 : 0).join("\n").trim();

  const clauses = blocks.map((block) => ({
    id: `c${block.number}`,
    number: block.number,
    ...titleAndText(block),
  }));

  // Proof that nothing went missing: the pieces must add up to the input, and each clause to its piece.
  const whole = compact(before.join("\n")) + blocks.map(({ raw }) => compact(raw)).join("");
  const kept = clauses.every(({ text }, index) => {
    const raw = compact(blocks[index].raw);
    return text.length > 0 && raw.endsWith(compact(text)) && raw.length - compact(text).length <= 100;
  });
  if (whole !== compact(source) || !kept) return unreliable("Some text would have been lost.");

  const lineStart = (line: number) => lines.slice(0, line).reduce((sum, { length }) => sum + length + 1, 0);
  const bounds = [...starts.map(({ line }) => lineStart(line)), source.length];
  const regions = Object.fromEntries([
    ["c0", { start: 0, end: bounds[0] }],
    ...clauses.map(({ id }, index) => [id, { start: bounds[index], end: bounds[index + 1] }]),
  ]);
  return { ok: true, contractName, hasName, preamble, clauses, source, regions };
}
