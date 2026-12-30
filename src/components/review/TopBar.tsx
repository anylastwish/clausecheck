import type { ReactNode } from "react";
import { appConfig } from "@/lib/config";
import { AppLink, type GoTo } from "./AppLink";

export function TopBar({ goTo, children }: { goTo?: GoTo; children?: ReactNode }) {
  return (
    <header className="border-b border-app-line bg-white">
      <div className="mx-auto flex w-full max-w-[92rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 md:px-6">
        <AppLink goTo={goTo} href="/" className="py-2 text-xl font-semibold tracking-tight">
          {appConfig.name}
        </AppLink>
        {children}
      </div>
    </header>
  );
}
