import Link from "next/link";
import { appConfig } from "@/lib/config";
import { pageLinks } from "./SiteHeader";

const links = [
  { href: "/", text: "Home" },
  ...pageLinks,
  { href: "/review", text: "Review a contract" },
];

export function SiteFooter() {
  return (
    <footer className="on-dark overflow-hidden bg-night text-white">
      <div className="container-page grid gap-10 pt-16 md:grid-cols-2 md:pt-20">
        <p className="max-w-xs text-night-muted">
          Compares each clause in a vendor contract with your company&apos;s rules.
        </p>
        <nav aria-label="Footer" className="md:justify-self-end">
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-xl font-medium tracking-tight underline-offset-4 hover:underline"
                >
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="container-page">
        {/* Sized from the container width, so the wordmark always fits on one line. */}
        <div className="@container mt-10">
          <p className="headline text-[17cqw] whitespace-nowrap">{appConfig.name}</p>
        </div>
        <p className="mt-6 border-t border-night-line py-6 text-sm text-night-muted">
          Demo project. Not legal advice.
        </p>
      </div>
    </footer>
  );
}
