import Link from "next/link";
import { appConfig } from "@/lib/config";

export const pageLinks = [
  { href: "/#problem", text: "The problem" },
  { href: "/#playbook", text: "The playbook" },
  { href: "/#how-it-works", text: "How it works" },
] as const;

export function SiteHeader() {
  return (
    <header className="container-page flex flex-wrap items-center justify-between gap-x-8 py-5">
      <Link href="/" className="py-2 font-serif text-2xl font-semibold tracking-tight">
        {appConfig.name}
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-x-9">
        {pageLinks.map((link) => (
          <Link key={link.href} href={link.href} className="flex min-h-11 items-center underline-offset-6 hover:underline">
            {link.text}
          </Link>
        ))}
      </nav>
    </header>
  );
}
