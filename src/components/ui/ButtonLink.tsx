import Link from "next/link";
import type { ReactNode } from "react";

/** For dark backgrounds. `primary` is the one main action of an area. */
const styles = {
  primary: "border-coral bg-coral text-ink hover:border-coral-hover hover:bg-coral-hover",
  outline: "border-white/60 text-white hover:border-white hover:bg-white/10",
} as const;

export function ButtonLink({ href, variant = "primary", children }: { href: string; variant?: keyof typeof styles; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-12 items-center justify-center rounded-full border px-6 font-semibold whitespace-nowrap transition-colors duration-150 ${styles[variant]}`}
    >
      {children}
    </Link>
  );
}
