import type { ReactNode } from "react";

/** White card with a number and a serif title. */
export function Card({
  id,
  number,
  title,
  text,
  action,
  children,
}: {
  id: string;
  number: string;
  title: string;
  text?: ReactNode;
  /** Button at the top right. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="card @container flex min-w-0 flex-col p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id={id} className="flex gap-3 font-serif text-2xl">
            <span aria-hidden="true" className="text-muted">
              {number}
            </span>
            {title}
          </h2>
          {text && <p className="mt-2 text-muted">{text}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
