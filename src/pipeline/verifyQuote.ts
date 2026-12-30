/** Straight and curly quote marks count as the same character. Nothing else is forgiven. */
function sameQuoteMarks(character: string): string {
  if (/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/.test(character)) return '"';
  if (/[\u2018\u2019\u201A\u201B\u00B4`]/.test(character)) return "'";
  return character;
}

/** Text with single spaces, plus the position of every character in the original. */
function flatten(text: string): { flat: string; at: number[] } {
  let flat = "";
  const at: number[] = [];
  for (let index = 0; index < text.length; index++) {
    const space = /\s/.test(text[index]);
    if (space && (flat === "" || flat.endsWith(" "))) continue;
    flat += space ? " " : sameQuoteMarks(text[index]);
    at.push(index);
  }
  return { flat, at };
}

export type QuoteCheck = { found: true; exact: string; once: boolean; start: number; end: number } | { found: false };

/** Is the AI's quote really in the clause? Returns the clause's own characters, not the AI's copy. */
export function verifyQuote(clauseText: string, quote: string): QuoteCheck {
  const clause = flatten(clauseText);
  const wanted = flatten(quote).flat.trim();
  if (wanted.length < 5) return { found: false };
  const start = clause.flat.indexOf(wanted);
  if (start < 0) return { found: false };
  const from = clause.at[start];
  const to = clause.at[start + wanted.length - 1] + 1;
  return {
    found: true,
    exact: clauseText.slice(from, to),
    once: clause.flat.indexOf(wanted, start + 1) < 0,
    start: from,
    end: to,
  };
}
