import { ExampleSwitch } from "@/components/landing/ExampleSwitch";
import { HeroCards } from "@/components/landing/HeroCards";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "@/components/ui/Section";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { StatusLabel, type Status } from "@/components/ui/StatusLabel";
import { playbookRules } from "@/data/playbook";
import { appConfig } from "@/lib/config";

const promises = ["Shows the exact quote", "Explains every flag", "You make the final call"];

const steps = [
  {
    title: "Upload",
    text: "Add a contract. It is sent to Google Gemini, so do not use a confidential one.",
    icon: "M8 3h11l7 7v19H8zM19 3v7h7M17 24v-9m-4 4 4-4 4 4",
  },
  {
    title: "Review",
    text: "Each clause is compared with the rules. Where one is broken, you see the quote, the reason and suggested wording.",
    icon: "M14 5a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM20.5 20.5 28 28M10 12h8m-8 4h5",
  },
  {
    title: "Decide",
    text: "Accept, edit or reject each suggestion, then download the contract as a Word file.",
    icon: "M5 9l3 3 5-6M5 22l3 3 5-6M18 9h9M18 22h9",
  },
];

const labels: { status: Status; text: string }[] = [
  {
    status: "red",
    text: "The wording clearly goes against a rule, so you get a suggested replacement.",
  },
  {
    status: "yellow",
    text: "The wording is unclear, or the choice is a business one, so a person should look.",
  },
  {
    status: "green",
    text: "No conflict with the rules was found. This is not a legal approval.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="container-page pt-14 pb-12 text-center md:pt-16">
          <h1 className="headline text-[2.5rem] sm:text-6xl lg:text-7xl">
            <span className="block text-headline-soft">Review vendor contracts</span>{" "}
            <span className="block">With clarity and confidence</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted text-pretty">
            {appConfig.name} compares each clause with your company&apos;s rules, suggests clearer
            wording, and leaves every final decision to you.
          </p>
          <div className="mt-8 mb-14 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/review">Review a contract</ButtonLink>
            <ButtonLink href="/review?sample=1" variant="outline">
              Try a sample contract
            </ButtonLink>
          </div>
          <HeroCards />
        </section>

        <Section id="about" label="About" title="A second pair of eyes for every contract">
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Vendor contracts are long, and one short phrase can change what you agree to.{" "}
            {appConfig.name} reads the contract clause by clause, points to the wording that matters,
            and tells you when it is not sure.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {promises.map((promise) => (
              <li key={promise} className="rounded-full border border-foreground/50 px-4 py-2 text-sm font-medium">
                {promise}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="example" label="Example" title="A small change in wording, a big change in time" tone="dark">
          <ExampleSwitch />
        </Section>

        <Section id="how-it-works" label="How it works" title="From upload to decision in three steps">
          <ol className="mt-10 grid gap-3 lg:grid-cols-3">
            {steps.map((step) => (
              <li key={step.title} className="rounded-md border border-line p-6 lg:min-h-64">
                <svg
                  viewBox="0 0 34 34"
                  className="size-10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={step.icon} />
                </svg>
                <h3 className="mt-8 text-xl font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <div className="container-page">
          <hr className="border-line" />
        </div>

        <Section id="what-we-check" label="What we check" title="Seven rules, in plain language">
          <dl className="mt-10 border-b border-line">
            {playbookRules.map((rule) => (
              <div key={rule.id} className="grid gap-x-8 gap-y-1 border-t border-line py-5 sm:grid-cols-[11rem_1fr]">
                <dt className="text-lg font-semibold tracking-tight">{rule.title}</dt>
                <dd className="max-w-xl text-muted sm:pt-0.5">{rule.plain}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-xl text-sm text-muted">
            {appConfig.name} checks the clauses that are in the contract. It does not tell you when a
            clause is missing.
          </p>
        </Section>

        <Section id="labels" label="Labels" title="Three labels, so you know where to look" tone="lavender">
          <ul className="mt-10 grid gap-3 lg:grid-cols-3">
            {labels.map((label) => (
              <li key={label.status} className="rounded-md bg-surface p-6">
                <StatusLabel status={label.status} />
                <p className="mt-6">{label.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <section className="container-page py-24 text-center md:py-36">
          <h2 className="headline mx-auto max-w-3xl text-4xl md:text-6xl">
            Ready to review your first contract?
          </h2>
          <div className="mt-9">
            <ButtonLink href="/review">Review a contract</ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
