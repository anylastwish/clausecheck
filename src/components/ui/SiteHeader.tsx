import Link from "next/link";
import { appConfig } from "@/lib/config";
import { ButtonLink } from "./ButtonLink";

export const pageLinks = [
  { href: "/#how-it-works", text: "How it works" },
  { href: "/#what-we-check", text: "What we check" },
  { href: "/#labels", text: "Labels" },
] as const;

export function SiteHeader() {
  return (
    <header className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-1 pt-4 pb-2 md:py-6">
      <Link href="/" className="py-2 text-xl font-semibold tracking-tight">
        {appConfig.name}
      </Link>
      <nav
        aria-label="Main"
        className="order-last flex w-full justify-between md:order-none md:ml-auto md:w-auto md:gap-8"
      >
        {pageLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
          >
            {link.text}
          </Link>
        ))}
      </nav>
      <ButtonLink href="/review" size="sm">
        Review a contract
      </ButtonLink>
    </header>
  );
}
