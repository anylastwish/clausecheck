import { Hero } from "@/components/landing/Hero";
import { HiddenRisks } from "@/components/landing/HiddenRisks";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { PlaybookExplorer } from "@/components/landing/PlaybookExplorer";
import { StorySection } from "@/components/landing/StorySection";
import { WhatIs } from "@/components/landing/WhatIs";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteFooter } from "@/components/ui/SiteFooter";

/** One story, told with the sample contract: what it is, why it matters, what we check, how it helps. */
export default function HomePage() {
  return (
    <>
      <main id="main" className="flex-1">
        <Hero />
        <WhatIs />
        <StorySection
          dark
          line
          id="problem"
          label="The problem"
          title={
            <>
              <span className="text-coral">Risky terms</span> hide in ordinary sentences
            </>
          }
        >
          <HiddenRisks />
        </StorySection>
        <StorySection id="playbook" label="The Zycus standard playbook" title="Seven rules. Every clause checked.">
          <PlaybookExplorer />
        </StorySection>
        <StorySection dark id="how-it-works" label="The solution" title="AI does the first check. You make the final call.">
          <HowItWorks />
          <div className="mt-10 text-center">
            <ButtonLink href="/review">Review a contract</ButtonLink>
          </div>
        </StorySection>
      </main>
      <SiteFooter />
    </>
  );
}
