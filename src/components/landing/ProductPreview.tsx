"use client";

import { useRef } from "react";
import { AppButton } from "@/components/review/AppButton";
import { ContractHeader } from "@/components/review/ContractHeader";
import { OverviewTab } from "@/components/review/OverviewTab";
import { Sidebar } from "@/components/review/Sidebar";
import saved from "@/data/savedSample.json";
import { reviewState } from "@/lib/decisionView";
import { allItems, plural } from "@/lib/decisions";
import type { ReviewResult } from "@/lib/reviewTypes";

const result = saved.result as ReviewResult;
const nothing = () => {};

/** The review page's real parts with the saved example. A picture: no keyboard, mouse or screen reader. */
export function ProductPreview() {
  const tabList = useRef<HTMLDivElement>(null);
  return (
    <div data-preview inert aria-hidden="true" className="on-light pointer-events-none grid grid-cols-[17.5rem_minmax(0,1fr)] bg-page text-foreground select-none [zoom:0.8]">
      <Sidebar tab="Overview" onTab={nothing} tabList={tabList} changes={0} clauses={result.clauses} decisions={{}} openClause={null} onOpen={nothing} goTo={() => true} />
      <div className="grid content-start gap-4 px-8 pt-4">
        <ContractHeader isPicture result={result} state={reviewState(result, {})}>
          <div className="flex items-center gap-5">
            <p className="font-medium">{plural(allItems(result).length, "item")} left to decide</p>
            <AppButton>Download contract</AppButton>
          </div>
        </ContractHeader>
        <OverviewTab result={result} decisions={{}} unchecked={0} isSaved={false} onOpen={nothing} onFilter={nothing} onNext={nothing} />
      </div>
    </div>
  );
}
