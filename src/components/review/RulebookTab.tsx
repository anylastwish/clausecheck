import { playbookRules } from "@/data/playbook";

export function RulebookTab() {
  return (
    <section aria-labelledby="rulebook-title" className="card p-4 md:p-5">
      <div className="card-inner px-4 pt-4 md:px-5">
        <h2 id="rulebook-title" className="border-b border-app-line pb-4 text-lg font-semibold">
          The {playbookRules.length} rules
        </h2>
        <ol>
          {playbookRules.map((rule, index) => (
            <li key={rule.id} className="flex gap-3 border-b border-app-line py-4 last:border-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-app text-sm font-semibold">
                {index + 1}
              </span>
              <div>
                <h3 className="font-semibold">{rule.title}</h3>
                <p className="max-w-2xl text-app-muted">{rule.plain}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-4 px-1 text-sm text-app-muted">
        Only clauses that are in the contract are checked. Missing clauses are not reported.
      </p>
    </section>
  );
}
