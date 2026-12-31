import type { ReactNode } from "react";

/** One part of the story. Dark and light parts meet with the folder tab. */
export function StorySection({
  id,
  label,
  title,
  dark = false,
  line = false,
  children,
}: {
  id: string;
  label: string;
  title: ReactNode;
  dark?: boolean;
  /** The section above is dark too, so the folder tab is drawn as a line. */
  line?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`folder ${line ? "folder-line" : ""} ${dark ? "on-dark bg-ink text-white" : "bg-page"}`}
    >
      <div className="container-page pt-12 pb-20">
        <p className={dark ? "text-night-muted" : "text-muted"}>{label}</p>
        <h2 id={`${id}-title`} className="mt-3 max-w-4xl text-4xl leading-tight font-light tracking-tighter text-balance xl:text-5xl">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
