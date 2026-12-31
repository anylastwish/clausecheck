import type { KeyboardEvent } from "react";

/** Arrow keys, Home and End for a column of tabs. Moves the choice and the focus. */
export function tabKeys(event: KeyboardEvent<HTMLElement>, index: number, count: number, choose: (index: number) => void) {
  const target = { ArrowDown: (index + 1) % count, ArrowUp: (index + count - 1) % count, Home: 0, End: count - 1 }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  choose(target);
  event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[target].focus();
}
