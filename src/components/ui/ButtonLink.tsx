import Link from "next/link";
import type { ReactNode } from "react";

const styles = {
  primary: "border-foreground bg-foreground text-white hover:bg-band-hover",
  outline: "border-foreground/35 hover:border-foreground",
} as const;

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  children,
}: {
  href: string;
  variant?: keyof typeof styles;
  size?: "sm" | "md";
  children: ReactNode;
}) {
  const padding = size === "sm" ? "min-h-11 px-4 text-sm" : "min-h-12 px-5 text-base";
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-md border font-medium whitespace-nowrap transition-colors ${padding} ${styles[variant]}`}
    >
      {children}
    </Link>
  );
}
