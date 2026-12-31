import { playbookRules } from "@/data/playbook";
import { appConfig } from "@/lib/config";

/** One sentence that says what the product is. */
export function WhatIs() {
  return (
    <section id="what-is" aria-labelledby="what-is-title" className="folder on-dark bg-ink text-white">
      <div className="container-page pt-16 pb-16 xl:pt-20">
        <h2 id="what-is-title" className="text-center text-night-muted">
          What is {appConfig.name}?
        </h2>
        <p className="mx-auto mt-6 max-w-4xl text-center text-4xl leading-tight font-light tracking-tighter text-balance xl:text-5xl">
          An <span className="text-coral">AI contract reviewer</span> that checks every clause, suggests fixes, and leaves the
          final decision to you.
        </p>
        <div className="relative mt-16 flex h-11 items-center justify-center">
          <span aria-hidden="true" className="absolute inset-x-0 h-px bg-night-muted/60" />
          <span aria-hidden="true" className="absolute left-0 size-1.5 rounded-full bg-white" />
          <span aria-hidden="true" className="absolute right-0 size-1.5 rounded-full bg-white" />
          <p className="relative rounded-full bg-coral px-6 py-2 text-lg font-medium text-ink">
            <span className="font-serif text-xl">{playbookRules.length}</span> playbook rules
          </p>
        </div>
        <p className="mt-14 text-right text-sm">AI • Contract review • Human approval</p>
      </div>
    </section>
  );
}
