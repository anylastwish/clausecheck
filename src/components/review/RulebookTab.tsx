import { playbookRules } from "@/data/playbook";

export function RulebookTab() {
  return (
    <section aria-labelledby="rulebook-title" className="card p-4 md:p-6">
      <h2 id="rulebook-title" className="font-serif text-2xl">
        The {playbookRules.length} rules
      </h2>
      <p className="mt-2 text-muted">Every clause is compared with these rules.</p>
      <ol className="mt-4">
        {playbookRules.map((rule, index) => (
          <li key={rule.id} className="flex gap-4 border-t border-line py-4 md:gap-6">
            <span aria-hidden="true" className="w-8 shrink-0 font-serif text-2xl leading-7 text-muted">
              0{index + 1}
            </span>
            <div>
              <h3 className="text-lg font-semibold">{rule.title}</h3>
              <p className="max-w-2xl">{rule.plain}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="border-t border-line pt-4 text-sm text-muted">
        Only clauses that are in the contract are checked. Missing clauses are not reported.
      </p>
    </section>
  );
}
