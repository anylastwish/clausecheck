/** What the person decided. Shown beside the AI's label, in black and white so it is never read as a label. */
export function DecisionTag({ text }: { text: string }) {
  return (
    <span data-decision className="inline-flex items-center rounded border border-ink bg-white px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-ink">
      {text}
    </span>
  );
}
