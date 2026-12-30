export type DiffPart = { text: string; changed: boolean };

function join(words: string[], kept: Set<number>): DiffPart[] {
  const parts: DiffPart[] = [];
  words.forEach((word, index) => {
    const changed = !kept.has(index);
    const last = parts.at(-1);
    if (last && last.changed === changed) last.text += ` ${word}`;
    else parts.push({ text: word, changed });
  });
  return parts;
}

/** Word-by-word comparison (longest common subsequence). */
export function diffWords(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  const a = before.trim().split(/\s+/);
  const b = after.trim().split(/\s+/);
  const length = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      length[i][j] =
        a[i] === b[j] ? length[i + 1][j + 1] + 1 : Math.max(length[i + 1][j], length[i][j + 1]);
    }
  }
  const keptA = new Set<number>();
  const keptB = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      keptA.add(i++);
      keptB.add(j++);
    } else if (length[i + 1][j] >= length[i][j + 1]) i++;
    else j++;
  }
  return { before: join(a, keptA), after: join(b, keptB) };
}
