export type ClauseView = "List" | "Contract";

export function ViewSwitch({ view, onView }: { view: ClauseView; onView: (view: ClauseView) => void }) {
  return (
    <div role="group" aria-label="Show clauses as" className="inline-flex justify-self-start rounded-full border border-control bg-white p-1">
      {(["List", "Contract"] as const).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={view === name}
          onClick={() => onView(name)}
          className={`min-h-9 cursor-pointer rounded-full px-5 font-medium transition-colors duration-150 ${
            view === name ? "bg-ink text-white" : "hover:bg-page"
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
