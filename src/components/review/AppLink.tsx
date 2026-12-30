"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** Returns true when it will handle the navigation, for example by asking first. */
export type GoTo = (href: string) => boolean;

export function AppLink({
  href,
  goTo,
  className,
  children,
}: {
  href: string;
  goTo?: GoTo;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={(event) => {
        const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
        if (!newTab && goTo?.(href)) event.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
