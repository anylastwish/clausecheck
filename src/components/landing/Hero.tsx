import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { appConfig } from "@/lib/config";
import { ProductPreview } from "./ProductPreview";

/** The product on a screen, with the name fading behind it. The few words stand above both. */
export function Hero() {
  return (
    <div className="on-dark hero-glow overflow-hidden text-white">
      <SiteHeader />
      <section aria-labelledby="hero-title" className="container-page">
        <div data-hero-text className="fade-in-first flex flex-wrap items-center justify-between gap-x-12 gap-y-4 pt-2">
          <div>
            <h1 id="hero-title" className="text-xl font-medium">
              Review vendor contracts with clarity and confidence
            </h1>
            <p className="mt-1 text-white/80">AI checks each clause against the Zycus playbook. You make the final decision.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/review">Review a contract</ButtonLink>
            <ButtonLink href="/review?sample=1" variant="outline">
              Try a sample contract
            </ButtonLink>
          </div>
        </div>
        {/* Sized from the container width, so the name always fits on one line. */}
        <div className="@container mt-6">
          <p
            data-hero-name
            aria-hidden="true"
            className="hero-name pointer-events-none text-center font-serif text-[16.6cqw] leading-none tracking-tight whitespace-nowrap select-none"
          >
            {appConfig.name}
          </p>
        </div>
        <figure className="relative mx-auto -mt-[7.5%] max-w-[72rem] rounded-t-xl bg-black px-2.5">
          <figcaption className="py-1.5 text-center text-sm text-white/80">Saved example</figcaption>
          <div className="h-[31rem] overflow-hidden rounded-t xl:h-[37rem]">
            <ProductPreview />
          </div>
        </figure>
      </section>
    </div>
  );
}
