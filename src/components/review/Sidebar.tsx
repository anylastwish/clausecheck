"use client";

import type { KeyboardEvent, RefObject } from "react";
import { StatusIcon, statusLabels, type Status } from "@/components/ui/StatusLabel";
import { appConfig } from "@/lib/config";
import { clauseLabel, type Decisions } from "@/lib/decisions";
import { labelStates } from "@/lib/decisionView";
import type { Clause } from "@/lib/reviewTypes";
import { AppLink, type GoTo } from "./AppLink";
import { Icon } from "./Icon";

export const tabs = ["Overview", "Clauses", "Changes", "Rulebook"] as const;
export type Tab = (typeof tabs)[number];

const icons = { Overview: "overview", Clauses: "clauses", Changes: "changes", Rulebook: "rulebook" } as const;

/** Light versions of the label colours, for the dark sidebar. */
const iconColour: Record<Status, string> = { red: "text-[#ff9d94]", yellow: "text-[#ffd866]", green: "text-[#8fdca6]" };

/** On a laptop a sidebar, on a phone and tablet a top bar with the same four sections. */
export function Sidebar({
  tab,
  onTab,
  tabList,
  changes,
  clauses,
  decisions,
  openClause,
  onOpen,
  goTo,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  tabList: RefObject<HTMLDivElement | null>;
  changes: number;
  clauses: Clause[];
  decisions: Decisions;
  openClause: string | null;
  onOpen: (clauseId: string) => void;
  goTo: GoTo;
}) {
  function move(event: KeyboardEvent) {
    const index = tabs.indexOf(tab);
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowDown: (index + 2) % tabs.length,
      ArrowUp: (index + 2) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onTab(tabs[target]);
    tabList.current?.querySelectorAll("button")[target].focus();
  }

  const link = "flex min-h-11 items-center gap-2.5 rounded px-2 font-medium text-white hover:bg-charcoal-soft";

  return (
    <aside className="on-dark z-10 bg-charcoal px-3 pt-2 pb-3 text-white md:px-6 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-4 lg:pt-5 lg:pb-4">
      <div className="flex items-center justify-between gap-3">
        <AppLink goTo={goTo} href="/" className="px-1 py-2 font-serif text-2xl font-semibold tracking-tight">
          {appConfig.name}
        </AppLink>
        <AppLink goTo={goTo} href="/review" className={`${link} lg:hidden`}>
          <Icon name="plus" className="size-4.5" /> New review
        </AppLink>
      </div>

      <div className="side-tab lg:relative lg:-mx-4 lg:mt-3 lg:px-4 lg:py-4 max-lg:after:hidden">
        <div
          ref={tabList}
          role="tablist"
          aria-label="Review sections"
          onKeyDown={move}
          className="mt-1 grid grid-cols-4 gap-1.5 sm:gap-2 lg:mt-0 lg:grid-cols-2"
        >
          {tabs.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`tab-${name}`}
              aria-selected={tab === name}
              aria-controls="tab-panel"
              tabIndex={tab === name ? 0 : -1}
              onClick={() => onTab(name)}
              className={`relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded px-1 text-sm transition-colors duration-150 sm:min-h-12 sm:flex-row sm:gap-2 lg:min-h-16 lg:flex-col lg:items-start lg:gap-1.5 lg:px-3 ${
                tab === name ? "bg-white font-semibold text-ink" : "bg-charcoal-soft text-[#dddce0] hover:text-white"
              }`}
            >
              <Icon name={icons[name]} className="size-4.5" />
              {name}
              {name === "Changes" && changes > 0 && (
                <span className="absolute top-1 right-1 min-w-5.5 rounded-full bg-coral px-1.5 text-center text-sm font-semibold text-ink lg:top-2.5 lg:right-2.5">
                  <span className="sr-only">(</span>
                  {changes}
                  <span className="sr-only">)</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <nav aria-label="Clauses in this contract" className="mt-3 hidden min-h-0 flex-1 flex-col lg:flex">
        <h2 className="px-1 text-base font-semibold">Clauses</h2>
        <ol className="tree mt-1 ml-1.5 min-h-0 overflow-y-auto pr-1 pb-1 [scrollbar-color:#7a7980_transparent] [scrollbar-width:thin]">
          {clauses.map((clause) => {
            const label = clauseLabel(clause);
            const states = labelStates(clause.findings, decisions);
            const isDecided = states.length > 0 && states.every(({ open }) => !open);
            const decided = [...new Set(states.flatMap((state) => state.decided))].join(", ");
            return (
              <li key={clause.id}>
                <button
                  type="button"
                  data-tree={clause.id}
                  aria-current={openClause === clause.id || undefined}
                  onClick={() => onOpen(clause.id)}
                  className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-left text-[0.9375rem] leading-snug text-[#dddce0] -outline-offset-2 hover:bg-charcoal-soft hover:text-white aria-current:bg-charcoal-soft aria-current:font-semibold aria-current:text-white"
                >
                  <span title={`AI: ${statusLabels[label].text}`} className={isDecided ? "text-[#8d8b92]" : iconColour[label]}>
                    <StatusIcon status={label} className="size-4.5" />
                  </span>
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {clause.number}. {clause.title}
                    {decided && (
                      <span data-tree-decided className="block text-sm font-normal text-night-muted">
                        {decided}
                        {!isDecided && ", more to decide"}
                      </span>
                    )}
                  </span>
                  <span className="sr-only">, AI label: {statusLabels[label].text}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-3 hidden border-t border-night-line pt-3 lg:block">
        <AppLink goTo={goTo} href="/review" className={link}>
          <Icon name="plus" className="size-4.5" /> New review
        </AppLink>
        <AppLink goTo={goTo} href="/" className={link}>
          <Icon name="home" className="size-4.5" /> Home
        </AppLink>
      </div>
    </aside>
  );
}
