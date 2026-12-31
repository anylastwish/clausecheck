import type { ReactNode } from "react";
import type { ReviewState } from "@/lib/decisionView";
import type { ReviewResult } from "@/lib/reviewTypes";
import { CountRing } from "./CountRing";

/** Ring, contract name, state and both parties. The buttons go on the right. */
export function ContractHeader({
  result,
  state,
  isPicture = false,
  children,
}: {
  result: ReviewResult;
  state: ReviewState;
  /** true in the landing page's preview, which must not add a second page heading. */
  isPicture?: boolean;
  children: ReactNode;
}) {
  const Title = isPicture ? "p" : "h1";
  const parties = `${result.details.vendor ?? "Vendor not found"} and ${result.details.customer ?? "customer not found"}`;
  return (
    <section aria-labelledby="contract-title" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-2 md:py-4">
      <div className="flex min-w-0 flex-1 basis-80 items-center gap-4 md:gap-6">
        <CountRing count={result.clauses.filter((clause) => clause.findings.length === 0).length} total={result.clauses.length} />
        <div className="min-w-0">
          <Title id="contract-title" className="font-serif text-[1.65rem] leading-tight text-balance wrap-break-word md:text-3xl">
            {result.contractName}
          </Title>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted">
            <span
              data-badge
              className={`rounded-full border border-ink px-3 py-0.5 text-sm font-semibold ${state.ready ? "bg-ink text-white" : "text-ink"}`}
            >
              {state.text}
            </span>
            <span className="hidden sm:inline">{parties}</span>
          </p>
        </div>
      </div>
      <p className="w-full text-muted sm:hidden">{parties}</p>
      {children}
    </section>
  );
}
