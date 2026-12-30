import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { appConfig } from "@/lib/config";

export const metadata: Metadata = { title: `Review a contract | ${appConfig.name}` };

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string | string[] }>;
}) {
  const wantsSample = (await searchParams).sample === "1";

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-page flex flex-1 flex-col items-center justify-center py-24 text-center md:py-36">
        <h1 className="headline text-4xl md:text-6xl">
          <span className="block text-headline-soft">
            {wantsSample ? "The sample contract" : "Contract review"}
          </span>{" "}
          <span className="block">is coming soon</span>
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
          {wantsSample
            ? "The sample contract will open here once the review tool is built. For now, the home page has a short example."
            : "The review tool is still being built, so you cannot upload a contract yet. For now, the home page has a short example."}
        </p>
        <div className="mt-8">
          <ButtonLink href="/#example">See the example</ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
