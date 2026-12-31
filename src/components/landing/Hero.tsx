import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteHeader } from "@/components/ui/SiteHeader";
import saved from "@/data/savedSample.json";
import { appConfig } from "@/lib/config";
import { ProductPreview } from "./ProductPreview";

export function Hero() {
  return (
    <div className="on-dark hero-glow relative overflow-hidden text-white">
      <p
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[4.5rem] text-center font-serif text-[17vw] leading-none tracking-tight whitespace-nowrap text-coral/12 select-none"
      >
        {appConfig.name}
      </p>
      <div className="relative">
        <SiteHeader />
        <section aria-labelledby="hero-title" className="container-page fade-in-first pt-8 xl:pt-12">
          <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <h1 id="hero-title" className="text-5xl leading-[1.08] tracking-tight text-balance xl:text-6xl">
              Review vendor contracts with clarity and confidence
            </h1>
            <div>
              <p className="text-lg leading-relaxed text-white/85">
                {appConfig.name} is an AI agent that checks vendor contracts against the Zycus playbook, suggests
                fixes for risky clauses, and leaves the final decision to you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="/review">Review a contract</ButtonLink>
                <ButtonLink href="/review?sample=1" variant="outline">
                  Try a sample contract
                </ButtonLink>
              </div>
            </div>
          </div>
          <figure className="mt-10">
            <figcaption className="mb-3 flex items-center gap-3">
              <span className="rounded border border-white/60 px-3 py-0.5 font-medium">Saved example</span>
              <span>The review page with an earlier real result for the sample contract, {saved.recordedOn}</span>
            </figcaption>
            <div className="h-[30rem] overflow-hidden rounded-t-lg border-x-10 border-t-10 border-black xl:h-[36rem]">
              <ProductPreview />
            </div>
          </figure>
        </section>
      </div>
    </div>
  );
}
