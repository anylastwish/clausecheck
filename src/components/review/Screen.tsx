import type { ReactNode } from "react";
import { appConfig } from "@/lib/config";
import { AppLink } from "./AppLink";

/** The start, progress and error screens: a dark heading, and a light part that joins it with a folder tab. */
export function Screen({
  title,
  intro,
  wide = false,
  focusTitle = false,
  children,
}: {
  title: string;
  intro: ReactNode;
  wide?: boolean;
  focusTitle?: boolean;
  children: ReactNode;
}) {
  const width = `mx-auto w-full px-4 md:px-6 ${wide ? "max-w-5xl" : "max-w-3xl"}`;
  return (
    <div className="flex flex-1 flex-col bg-ink">
      <header className="on-dark text-white">
        <div className={`${width} pt-4`}>
          <AppLink href="/" className="inline-block py-2 font-serif text-2xl font-semibold tracking-tight">
            {appConfig.name}
          </AppLink>
        </div>
      </header>
      <main id="main" className="flex flex-1 flex-col">
        <div className={`on-dark text-white ${width} pt-8 pb-16 md:pt-12 md:pb-20`}>
          <h1
            tabIndex={focusTitle ? -1 : undefined}
            ref={focusTitle ? (node) => node?.focus() : undefined}
            className="text-4xl leading-tight tracking-tight text-balance outline-none md:text-5xl"
          >
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-night-muted">{intro}</p>
        </div>
        <div className="folder flex-1 bg-page">
          <div className={`${width} pt-6 pb-14`}>{children}</div>
        </div>
      </main>
    </div>
  );
}
