import Link from "next/link";
import type { ReactNode } from "react";

/** For dark backgrounds. `primary` is the one main action of an area. */
const styles = {
  primary: "border-coral bg-coral text-ink hover:border-coral-hover hover:bg-coral-hover",
  outline: "border-white/60 text-white hover:border-white hover:bg-white/10",
} as const;

export function ButtonLink({ href, variant = "primary", small = false, children }: { href: string; variant?: keyof typeof styles; small?: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-full border font-semibold whitespace-nowrap transition-colors duration-150 ${small ? "min-h-11 px-4.5 text-[0.9375rem]" : "min-h-12 px-6"} ${styles[variant]}`}
    >
      {children}
    </Link>
  );
}
