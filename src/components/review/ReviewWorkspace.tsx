"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  allItems,
  changeSummary,
  mergeRetry,
  newWording,
  plural,
  retryableClauses,
  uncheckedCount,
  undecidedItems,
  type Decision,
  type Decisions,
  type LabelFilter,
} from "@/lib/decisions";
import type { RetryReason } from "@/lib/ai";
import { reviewState } from "@/lib/decisionView";
import { startLiveReview } from "@/lib/liveReview";
import type { ReviewError, ReviewInput, ReviewProgress, ReviewResult } from "@/lib/reviewTypes";
import { clauseEdits } from "@/lib/textEdits";
import { AppButton } from "./AppButton";
import { ChangesTab } from "./ChangesTab";
import { ClauseFindings, ClausePanel, type Drafts, type Target } from "./ClausePanel";
import { ClausesTab } from "./ClausesTab";
import { ContractView } from "./ContractView";
import { CountRing } from "./CountRing";
import { ClearDialog, DownloadDialog } from "./Dialogs";
import { FinishSummary } from "./FinishSummary";
import { Icon } from "./Icon";
import { MoreMenu } from "./MoreMenu";
import { OverviewTab } from "./OverviewTab";
import { RulebookTab } from "./RulebookTab";
import { Sidebar, type Tab } from "./Sidebar";
import { UncheckedNotice } from "./UncheckedNotice";
import { ViewSwitch, type ClauseView } from "./ViewSwitch";

/** Wide enough to read the contract and its findings side by side. */
const wideScreen = "(min-width: 75rem)";
function watchWidth(changed: () => void) {
  const query = window.matchMedia(wideScreen);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

type OpenDialog = { name: "download" } | { name: "clear"; action: string; then: () => void } | null;

/** Decisions live only in this component's memory. Nothing is stored. */
export function ReviewWorkspace({
  initial,
  input,
  savedOn,
  onSaved,
}: {
  initial: ReviewResult;
  /** Kept in memory for the Word download and for a retry. */
  input: ReviewInput;
  /** Date of the recorded run, or null for a live result. */
  savedOn: string | null;
  /** Opens the saved example. Only given for the sample contract. */
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [result, setResult] = useState(initial);
  const [tab, setTab] = useState<Tab>("Overview");
  const [decisions, setDecisions] = useState<Decisions>({});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [filter, setFilter] = useState<LabelFilter>("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<ClauseView>("List");
  const [openClause, setOpenClause] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const isWide = useSyncExternalStore(watchWidth, () => window.matchMedia(wideScreen).matches, () => false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [retry, setRetry] = useState<{ progress: ReviewProgress | null; waiting?: RetryReason | null } | null>(null);
  const [retryError, setRetryError] = useState<ReviewError | null>(null);
  const retrying = useRef<AbortController | null>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const finishTitle = useRef<HTMLHeadingElement>(null);

  const isSaved = savedOn !== null;
  const touched = (findingId: string) => decisions[findingId] !== undefined || drafts[findingId] !== undefined;
  // The retry finishes later, so it needs the decisions of that moment.
  const latestTouched = useRef(touched);
  useEffect(() => {
    latestTouched.current = touched;
  });
  useEffect(() => () => retrying.current?.abort(), []);

  const items = allItems(result);
  const undecided = undecidedItems(result, decisions);
  const unchecked = uncheckedCount(result);
  const decided = items.length - undecided.length;
  const unsaved = Object.values(drafts).filter((draft) => draft !== undefined).length;
  const changes = items.filter(({ finding }) => newWording(finding, decisions[finding.id])).length;
  const state = reviewState(result, decisions);
  const hasWork = decided + unsaved > 0;
  const readsContract = tab === "Clauses" && view === "Contract";
  const sideBySide = readsContract && isWide;
  const shownClause =
    result.clauses.find((clause) => clause.id === openClause) ??
    (sideBySide ? (undecided[0]?.clause ?? result.clauses[0]) : undefined);

  // Refreshing or closing the page would lose the decisions, so the browser asks first.
  useEffect(() => {
    if (!hasWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasWork]);

  async function retryUnchecked() {
    const controller = new AbortController();
    retrying.current = controller;
    setRetryError(null);
    setRetry({ progress: null });
    try {
      const outcome = await startLiveReview(input, {
        signal: controller.signal,
        only: retryableClauses(result, touched).map(({ id }) => id),
        onProgress: (progress, waiting) => setRetry({ progress, waiting }),
      });
      if (outcome.ok) setResult((now) => mergeRetry(now, outcome.result, latestTouched.current));
      else setRetryError(outcome.error);
    } catch {
      // Cancelled by the user. Everything stays as it was.
    }
    setRetry(null);
  }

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
    close();
    setView("List");
    setTab("Overview");
    setDialog(null);
  }

  function goTo(href: string): boolean {
    if (!hasWork) return false;
    setDialog({ name: "clear", action: "Leave this review", then: () => router.push(href) });
    return true;
  }

  function save(parts: BlobPart[], type: string, name: string) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(parts, { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function downloadSummary() {
    save(
      ["\uFEFF", changeSummary(result, decisions, isSaved)],
      "text/plain;charset=utf-8",
      isSaved ? "saved-example-change-summary.txt" : "change-summary.txt",
    );
  }

  /** The Word file is made in the browser, so the contract is not sent again. */
  async function downloadWord() {
    setDownloadError(null);
    try {
      const { exportContract, fileName } = await import("@/lib/exportContract");
      const source =
        input.kind === "file"
          ? { kind: "file" as const, bytes: new Uint8Array(await input.file.arrayBuffer()) }
          : input;
      const bytes = exportContract(source, result, decisions);
      save(
        [bytes as BlobPart],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        fileName(result.contractName),
      );
      setDialog(null);
    } catch (error) {
      setDownloadError(
        error instanceof Error && error.name === "NotReadableError"
          ? "Your original file was moved or changed. Put it back, or start a new review."
          : error instanceof Error && error.message
            ? error.message
            : "The Word file could not be created.",
      );
    }
  }

  function open(clauseId: string, findingId?: string) {
    setOpenClause(clauseId);
    setTarget(findingId ? { findingId } : null);
  }

  function close() {
    setOpenClause(null);
    setTarget(null);
  }

  function showTab(next: Tab) {
    close();
    setTab(next);
  }

  function showFilter(next: LabelFilter) {
    showTab("Clauses");
    setView("List");
    setQuery("");
    setFilter(next);
    // The clicked number disappears, so focus moves to the list it opened.
    setTimeout(() => panel.current?.focus());
  }

  /** The next open finding after this one, starting again at the top when needed. */
  function openNext(findingId?: string) {
    const from = items.findIndex(({ finding }) => finding.id === findingId) + 1;
    const next = [...items.slice(from), ...items.slice(0, from)].find(({ finding }) => !decisions[finding.id]);
    if (next) return open(next.clause.id, next.finding.id);
    close();
    setTimeout(() => finishTitle.current?.focus());
  }

  const findingProps = shownClause && {
    clauses: result.clauses,
    clause: shownClause,
    decisions,
    drafts,
    left: undecided.length,
    isSaved,
    target,
    onDecide: decide,
    onDraft: setDraft,
    onOpen: (clauseId: string) => open(clauseId),
  };

  return (
    <div className="flex-1 bg-page lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <Sidebar
        tab={tab}
        onTab={showTab}
        tabList={tabList}
        changes={changes}
        clauses={result.clauses}
        decisions={decisions}
        openClause={shownClause?.id ?? null}
        onOpen={open}
        goTo={goTo}
      />

      <main id="main" className="mx-auto grid w-full max-w-[96rem] grid-cols-1 content-start gap-4 px-3 pt-4 pb-14 md:px-6 lg:pl-8">
        <label className="card flex min-h-12 items-center gap-3 border border-control px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--focus)">
          <Icon name="search" className="size-5 text-muted" />
          <span className="sr-only">Search clauses</span>
          <input
            type="search"
            placeholder="Search clauses"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (!event.target.value.trim() || (tab === "Clauses" && view === "List")) return;
              // A search from another place looks at all clauses, not at an old filter.
              setFilter("all");
              showTab("Clauses");
              setView("List");
            }}
            className="w-full bg-transparent py-2 outline-none placeholder:text-muted"
          />
        </label>

        {isSaved && (
          <div className="flex gap-3 rounded-md border border-coral-text bg-coral-soft px-4 py-3">
            <Icon name="info" className="mt-0.5 size-5 text-ink" />
            <p>
              <strong>Saved example, not a live result.</strong> The AI gave these results for the sample
              contract on {savedOn}.
            </p>
          </div>
        )}
        {(result.warnings ?? []).map((warning) => (
          <div key={warning} data-warning className="flex gap-3 rounded-md border border-ink bg-white px-4 py-3">
            <Icon name="info" className="mt-0.5 size-5" />
            <p>{warning}</p>
          </div>
        ))}
        {(unchecked > 0 || retry) && !isSaved && (
          <UncheckedNotice
            unchecked={unchecked}
            retryable={retryableClauses(result, touched).length}
            problem={retryError ?? result.problem ?? null}
            retry={retry}
            onRetry={retryUnchecked}
            onCancel={() => retrying.current?.abort()}
            onSaved={
              onSaved &&
              (() => (hasWork ? setDialog({ name: "clear", action: "Open the saved example", then: onSaved }) : onSaved()))
            }
          />
        )}

        <section aria-labelledby="contract-title" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-2 md:py-4">
          <div className="flex min-w-0 flex-1 basis-80 items-center gap-4 md:gap-6">
            <CountRing
              count={result.clauses.filter((clause) => clause.findings.length === 0).length}
              total={result.clauses.length}
            />
            <div className="min-w-0">
              <h1 id="contract-title" className="font-serif text-[1.65rem] leading-tight text-balance wrap-break-word md:text-3xl">
                {result.contractName}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted">
                <span
                  data-badge
                  className={`rounded-full border border-ink px-3 py-0.5 text-sm font-semibold ${
                    state.ready ? "bg-ink text-white" : "text-ink"
                  }`}
                >
                  {state.text}
                </span>
                <span className="hidden sm:inline">
                  {result.details.vendor ?? "Vendor not found"} and {result.details.customer ?? "customer not found"}
                </span>
              </p>
            </div>
          </div>
          <p className="w-full text-muted sm:hidden">
            {result.details.vendor ?? "Vendor not found"} and {result.details.customer ?? "customer not found"}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p data-left role="status" className="w-full font-medium sm:mr-2 sm:w-auto">
              {undecided.length > 0 ? `${plural(undecided.length, "item")} left to decide` : "Nothing left to decide"}
            </p>
            <div className="flex w-full items-center gap-3 sm:w-auto">
              <AppButton
              variant={undecided.length > 0 ? "outline" : "primary"}
              className="flex-1 flex-wrap gap-y-0.5 py-1.5 sm:flex-none"
              onClick={() => {
                setDownloadError(null);
                setDialog({ name: "download" });
              }}
            >
              Download contract
            </AppButton>
            <MoreMenu
              actions={[
                { text: "Download change summary", onClick: downloadSummary },
                {
                  text: "Start over",
                  onClick: () =>
                    hasWork ? setDialog({ name: "clear", action: "Start over", then: () => {} }) : reset(),
                },
              ]}
            />
            </div>
          </div>
        </section>

        {items.length > 0 && undecided.length === 0 && (
          <FinishSummary result={result} decisions={decisions} titleRef={finishTitle} />
        )}

        <div
          ref={panel}
          id="tab-panel"
          role="tabpanel"
          tabIndex={-1}
          aria-labelledby={`tab-${tab}`}
          className="grid scroll-mt-4 grid-cols-1 gap-4 outline-none"
        >
          {tab === "Overview" && (
            <OverviewTab
              result={result}
              decisions={decisions}
              unchecked={unchecked}
              isSaved={isSaved}
              onOpen={open}
              onFilter={showFilter}
              onNext={() => openNext()}
            />
          )}
          {tab === "Clauses" && (
            <ViewSwitch
              view={view}
              onView={(next) => {
                close();
                setView(next);
              }}
            />
          )}
          {readsContract && (
            <div className={sideBySide ? "grid grid-cols-[minmax(0,1fr)_27rem] items-start gap-4" : ""}>
              <ContractView result={result} decisions={decisions} openClause={shownClause?.id ?? null} onOpen={open} />
              {sideBySide && findingProps && (
                <section
                  aria-labelledby="clause-title"
                  data-side
                  className="card sticky top-4 h-[calc(100dvh-2rem)] overflow-hidden"
                >
                  <ClauseFindings {...findingProps} onNext={openNext} />
                </section>
              )}
            </div>
          )}
          {tab === "Clauses" && !readsContract && (
            <ClausesTab
              result={result}
              decisions={decisions}
              filter={filter}
              query={query}
              onFilter={setFilter}
              onClear={clearFilters}
              onOpen={open}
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
        <p className="px-1 text-sm text-muted">Demo project. Not legal advice.</p>
      </main>

      {!sideBySide && findingProps && <ClausePanel {...findingProps} onNext={openNext} onClose={close} />}
      {dialog?.name === "download" && (
        <DownloadDialog
          undecided={undecided}
          forLegal={items.filter(({ finding }) => decisions[finding.id]?.kind === "legal")}
          rejected={items.filter(({ finding }) => ["rejected", "kept"].includes(decisions[finding.id]?.kind ?? ""))}
          changes={changes}
          clauses={result.clauses.map((clause) => ({ clause, edits: clauseEdits(clause.text, clause, decisions) }))}
          error={downloadError}
          onDownload={downloadWord}
          onSummary={downloadSummary}
          onClose={() => setDialog(null)}
          onOpenClause={(clauseId) => {
            setDialog(null);
            open(clauseId);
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
            reset();
            dialog.then();
          }}
        />
      )}
    </div>
  );
}
