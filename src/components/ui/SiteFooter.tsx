import Link from "next/link";
import { appConfig } from "@/lib/config";
import { pageLinks } from "./SiteHeader";

const links = [{ href: "/", text: "Home" }, ...pageLinks, { href: "/review", text: "Review a contract" }];

export function SiteFooter() {
  return (
    <footer className="folder folder-line on-dark bg-ink text-white">
      <div className="container-page pt-14 pb-8">
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-9 gap-y-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center underline-offset-6 hover:underline">
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* Sized from the container width, so the name always fits on one line. */}
        <div className="@container mt-6">
          <p className="font-serif text-[16.6cqw] leading-none tracking-tight whitespace-nowrap">{appConfig.name}</p>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-x-10 gap-y-2 border-t border-night-line pt-6 text-night-muted">
          <p>Created by Raj Sonawane</p>
          <p>Demo project. Not legal advice. Not an official Zycus product.</p>
        </div>
      </div>
    </footer>
  );
}
