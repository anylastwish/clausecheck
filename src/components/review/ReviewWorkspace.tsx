"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  allItems,
  changeSummary,
  newWording,
  plural,
  undecidedItems,
  type Decision,
  type Decisions,
  type LabelFilter,
} from "@/lib/decisions";
import type { ReviewResult } from "@/lib/reviewTypes";
import { AppButton, appButtonClass } from "./AppButton";
import { AppLink } from "./AppLink";
import { ChangesTab } from "./ChangesTab";
import { ClausePanel, type Drafts } from "./ClausePanel";
import { ClausesTab } from "./ClausesTab";
import { ClearDialog, DownloadDialog } from "./Dialogs";
import { Icon } from "./Icon";
import { MoreMenu } from "./MoreMenu";
import { OverviewTab } from "./OverviewTab";
import { RulebookTab } from "./RulebookTab";
import { Stepper } from "./Stepper";
import { TopBar } from "./TopBar";

const tabs = ["Overview", "Clauses", "Changes", "Rulebook"] as const;
type Tab = (typeof tabs)[number];

type OpenDialog = { name: "download" } | { name: "clear"; action: string; href: string | null } | null;

/** Decisions live only in this component's memory. Nothing is stored. */
export function ReviewWorkspace({ result, isExample }: { result: ReviewResult; isExample: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Overview");
  const [decisions, setDecisions] = useState<Decisions>({});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [filter, setFilter] = useState<LabelFilter>("all");
  const [query, setQuery] = useState("");
  const [openClause, setOpenClause] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const tabList = useRef<HTMLDivElement>(null);

  const items = allItems(result);
  const undecided = undecidedItems(result, decisions);
  const decided = items.length - undecided.length;
  const unsaved = Object.values(drafts).filter((draft) => draft !== undefined).length;
  const forLegal = items.filter(({ finding }) => decisions[finding.id]?.kind === "legal").length;
  const changes = items.filter(({ finding }) => newWording(finding, decisions[finding.id])).length;
  const hasWork = decided + unsaved > 0;
  const panelClause = result.clauses.find((clause) => clause.id === openClause);

  // Refreshing or closing the page would lose the decisions, so the browser asks first.
  useEffect(() => {
    if (!hasWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasWork]);

  function setDraft(findingId: string, text: string | undefined) {
    setDrafts((now) => ({ ...now, [findingId]: text }));
  }

  function decide(findingId: string, decision: Decision | undefined) {
    setDecisions((now) => {
      const next = { ...now };
      if (decision) next[findingId] = decision;
      else delete next[findingId];
      return next;
    });
    setDraft(findingId, undefined);
  }

  function clearFilters() {
    setFilter("all");
    setQuery("");
  }

  function reset() {
    setDecisions({});
    setDrafts({});
    clearFilters();
    setTab("Overview");
    setDialog(null);
  }

  function goTo(href: string): boolean {
    if (!hasWork) return false;
    setDialog({ name: "clear", action: "Leave this review", href });
    return true;
  }

  function downloadSummary() {
    const blob = new Blob(["\uFEFF", changeSummary(result, decisions, isExample)], {
      type: "text/plain;charset=utf-8",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = isExample ? "example-change-summary.txt" : "change-summary.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function moveTab(event: KeyboardEvent) {
    const index = tabs.indexOf(tab);
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setTab(tabs[target]);
    tabList.current?.querySelectorAll("button")[target].focus();
  }

  return (
    <div className="in-app flex-1 bg-app">
      <TopBar goTo={goTo}>
        <label className="order-last flex min-h-11 w-full items-center gap-2 rounded-full border border-[#8a8d95] px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--focus) md:order-none md:max-w-md">
          <Icon name="search" className="size-5 text-app-muted" />
          <span className="sr-only">Search clauses</span>
          <input
            type="search"
            placeholder="Search clauses"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (event.target.value.trim()) setTab("Clauses");
            }}
            className="w-full bg-transparent outline-none placeholder:text-app-muted"
          />
        </label>
        <AppLink goTo={goTo} href="/review" className={appButtonClass("soft")}>
          New review
        </AppLink>
      </TopBar>

      <main id="main" className="mx-auto grid w-full max-w-[92rem] grid-cols-1 gap-4 px-3 pt-4 pb-14 md:px-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 px-1 text-[0.95rem] text-app-muted">
            <li>
              <AppLink goTo={goTo} href="/" className="inline-block py-2 hover:underline">
                Home
              </AppLink>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="chevron" className="size-4" />
              <AppLink goTo={goTo} href="/review" className="inline-block py-2 hover:underline">
                Review
              </AppLink>
            </li>
            <li aria-current="page" className="flex items-center gap-2 font-medium text-app-blue">
              <Icon name="chevron" className="size-4" />
              {result.contractName}
            </li>
          </ol>
        </nav>

        {isExample && (
          <div className="flex gap-3 rounded-xl border border-app-blue bg-app-blue-soft px-4 py-3">
            <Icon name="info" className="mt-0.5 size-5 text-app-blue" />
            <p>
              <strong>Example data.</strong> These results were prepared by hand for the sample
              contract. No AI was used.
            </p>
          </div>
        )}

        <section aria-labelledby="contract-title" className="card flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-4 md:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 id="contract-title" className="text-2xl font-semibold tracking-tight md:text-[1.75rem]">
                {result.contractName}
              </h1>
              <span
                data-badge
                className={`rounded border px-2 py-0.5 text-sm font-semibold ${
                  undecided.length > 0
                    ? "border-app-blue bg-app-blue-soft text-app-blue"
                    : "border-app-blue bg-app-blue text-white"
                }`}
              >
                {undecided.length > 0 ? "In review" : "Ready"}
              </span>
            </div>
            <p className="mt-1 text-app-muted">
              {result.details.vendor ?? "Vendor not found"} and{" "}
              {result.details.customer ?? "customer not found"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p data-left role="status" className="w-full text-sm font-medium sm:mr-2 sm:w-auto">
              {undecided.length > 0 ? `${plural(undecided.length, "item")} left to decide` : "Nothing left to decide"}
            </p>
            <div className="flex w-full items-center gap-3 sm:w-auto">
              <AppButton
              variant="primary"
              className="flex-1 flex-wrap gap-y-0.5 py-1.5 sm:flex-none"
              onClick={() => setDialog({ name: "download" })}
            >
              Download contract
              <span className="rounded-full bg-white px-2 py-0.5 text-xs text-app-blue">Coming later</span>
            </AppButton>
            <MoreMenu
              actions={[
                { text: "Download change summary", onClick: downloadSummary },
                {
                  text: "Start over",
                  onClick: () =>
                    hasWork ? setDialog({ name: "clear", action: "Start over", href: null }) : reset(),
                },
              ]}
            />
            </div>
          </div>
        </section>

        <div className="card grid grid-cols-1 gap-4 p-3 md:p-5">
          <div
            ref={tabList}
            role="tablist"
            aria-label="Review sections"
            onKeyDown={moveTab}
            className="flex flex-wrap justify-between sm:justify-start sm:gap-3"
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
                onClick={() => setTab(name)}
                className={`min-h-11 cursor-pointer shrink-0 rounded-full border-2 px-2 text-sm sm:px-4 sm:text-[0.95rem] ${
                  tab === name
                    ? "border-app-blue bg-app-blue-soft font-semibold text-app-blue"
                    : "border-transparent text-app-muted hover:text-foreground"
                }`}
              >
                {name}
                {name === "Changes" && changes > 0 && ` (${changes})`}
              </button>
            ))}
          </div>
          {/* On a phone the stepper is tall, so it shows on the Overview only. */}
          <div className={tab === "Overview" ? "" : "hidden md:block"}>
            <Stepper left={undecided.length} forLegal={forLegal} isExample={isExample} />
          </div>
        </div>

        <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="grid grid-cols-1 gap-4">
          {tab === "Overview" && (
            <OverviewTab result={result} decisions={decisions} onOpen={setOpenClause} />
          )}
          {tab === "Clauses" && (
            <ClausesTab
              result={result}
              decisions={decisions}
              filter={filter}
              query={query}
              onFilter={setFilter}
              onClear={clearFilters}
              onOpen={setOpenClause}
            />
          )}
          {tab === "Changes" && (
            <ChangesTab
              result={result}
              decisions={decisions}
              onUndo={(findingId) => {
                decide(findingId, undefined);
                tabList.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
              }}
            />
          )}
          {tab === "Rulebook" && <RulebookTab />}
        </div>
        <p className="px-1 text-sm text-app-muted">Demo project. Not legal advice.</p>
      </main>

      {panelClause && (
        <ClausePanel
          clauses={result.clauses}
          clause={panelClause}
          decisions={decisions}
          drafts={drafts}
          left={undecided.length}
          isExample={isExample}
          onDecide={decide}
          onDraft={setDraft}
          onOpen={setOpenClause}
          onClose={() => setOpenClause(null)}
        />
      )}
      {dialog?.name === "download" && (
        <DownloadDialog
          undecided={undecided}
          forLegal={forLegal}
          onClose={() => setDialog(null)}
          onOpenClause={(clauseId) => {
            setDialog(null);
            setOpenClause(clauseId);
          }}
        />
      )}
      {dialog?.name === "clear" && (
        <ClearDialog
          decided={decided}
          unsaved={unsaved}
          action={dialog.action}
          onClose={() => setDialog(null)}
          onConfirm={() => {
            const { href } = dialog;
            reset();
            if (href) router.push(href);
          }}
        />
      )}
    </div>
  );
}
