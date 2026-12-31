import type { ReactNode } from "react";

/** White card with a number and a serif title. */
export function Card({
  id,
  number,
  title,
  text,
  children,
}: {
  id: string;
  number: string;
  title: string;
  text?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="card @container flex min-w-0 flex-col p-4 md:p-6">
      <h2 id={id} className="flex gap-3 font-serif text-2xl">
        <span aria-hidden="true" className="text-muted">
          {number}
        </span>
        {title}
      </h2>
      {text && <p className="mt-2 text-muted">{text}</p>}
      {children}
    </section>
  );
}
