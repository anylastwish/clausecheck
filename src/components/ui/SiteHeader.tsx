import Link from "next/link";
import { appConfig } from "@/lib/config";
import { ButtonLink } from "./ButtonLink";

export const pageLinks = [
  { href: "/#problem", text: "The problem" },
  { href: "/#playbook", text: "The playbook" },
  { href: "/#how-it-works", text: "How it works" },
] as const;

/** One line: the name, the links in the exact middle, and the two buttons. */
export function SiteHeader() {
  return (
    <header className="container-page flex flex-wrap items-center justify-between gap-x-6 py-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <Link href="/" className="justify-self-start py-2 font-serif text-2xl font-semibold tracking-tight">
        {appConfig.name}
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-x-8">
        {pageLinks.map((link) => (
          <Link key={link.href} href={link.href} className="flex min-h-11 items-center underline-offset-6 hover:underline">
            {link.text}
          </Link>
        ))}
      </nav>
      <div className="flex gap-2.5 justify-self-end">
        <ButtonLink small href="/review?sample=1" variant="outline">
          Try a sample contract
        </ButtonLink>
        <ButtonLink small href="/review">
          Review a contract
        </ButtonLink>
      </div>
    </header>
  );
}
