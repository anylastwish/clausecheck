import { SiteHeader } from "@/components/ui/SiteHeader";
import { appConfig } from "@/lib/config";
import { ProductPreview } from "./ProductPreview";

/** The large name with the product on a screen in front of it. No other words. */
export function Hero() {
  return (
    <div className="on-dark hero-glow overflow-hidden text-white">
      <SiteHeader />
      <section aria-labelledby="hero-title" className="container-page">
        {/* Sized from the container width, so the name always fits on one line.
            It takes no clicks: the invisible box around such large letters reaches over the nav bar. */}
        <div className="@container">
          <h1 id="hero-title" className="hero-name pointer-events-none text-center font-serif text-[16.6cqw] leading-none tracking-tight whitespace-nowrap">
            {appConfig.name}
          </h1>
        </div>
        {/* Covers only the lowest part of the letters. */}
        <figure className="relative mx-auto -mt-[5.2%] max-w-[72rem] rounded-t-xl bg-graphite px-2.5 pt-2.5">
          <figcaption className="sr-only">Picture of the review page with the sample contract</figcaption>
          <div className="h-[31rem] overflow-hidden rounded-t xl:h-[37rem]">
            <ProductPreview />
          </div>
        </figure>
      </section>
    </div>
  );
}
