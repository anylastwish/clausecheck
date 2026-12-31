import type { RefObject } from "react";
import { allItems, type Decision, type Decisions } from "@/lib/decisions";
import type { ReviewResult } from "@/lib/reviewTypes";

/** Shown when nothing is left to decide. "Marked for legal" is never called approved. */
export function FinishSummary({
  result,
  decisions,
  titleRef,
  compact = false,
}: {
  result: ReviewResult;
  decisions: Decisions;
  titleRef: RefObject<HTMLHeadingElement | null>;
  /** One line, for the Clauses section. */
  compact?: boolean;
}) {
  const kinds = allItems(result).map(({ finding }) => decisions[finding.id]?.kind);
  const count = (...wanted: Decision["kind"][]) => kinds.filter((kind) => kind && wanted.includes(kind)).length;
  const legal = count("legal");
  const numbers = [
    { name: "Accepted", value: count("accepted") },
    { name: "Edited by you", value: count("edited") },
    { name: "Original kept", value: count("rejected", "kept") },
    { name: "Waiting for legal", value: legal },
  ];
  if (compact)
    return (
      <section data-finish aria-labelledby="finish-title" className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4">
        <h2 id="finish-title" ref={titleRef} tabIndex={-1} className="font-semibold outline-none">
          Everything is decided
        </h2>
        <p className="text-sm text-muted">
          {numbers.map(({ name, value }) => `${name} ${value}`).join(", ")}
          {legal > 0 && " (not approved)"}
        </p>
      </section>
    );
  return (
    <section data-finish aria-labelledby="finish-title" className="on-dark rounded-md bg-charcoal p-4 text-white md:p-6">
      <h2 id="finish-title" ref={titleRef} tabIndex={-1} className="font-serif text-2xl outline-none">
        Everything is decided
      </h2>
      <p className="mt-1 text-night-muted">
        {legal > 0
          ? "Items waiting for legal are not approved. Their original wording stays until your legal team answers."
          : "The contract is ready to download. Read it once more before you sign."}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
        {numbers.map(({ name, value }) => (
          <div key={name} className="flex flex-col-reverse border-l border-night-line pl-4">
            <dt className="text-night-muted">{name}</dt>
            <dd className="font-serif text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
