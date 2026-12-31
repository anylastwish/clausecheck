import type { ReactNode } from "react";

/** One part of the story. Dark and light parts meet with the folder tab. */
export function StorySection({
  id,
  label,
  title,
  dark = false,
  tabRight = false,
  children,
}: {
  id: string;
  label: string;
  title: ReactNode;
  dark?: boolean;
  tabRight?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`folder ${tabRight ? "folder-right" : ""} ${dark ? "on-dark bg-ink text-white" : "bg-page"}`}
    >
      <div className="container-page pt-12 pb-28 xl:pt-16 xl:pb-32">
        <p className={dark ? "text-night-muted" : "text-muted"}>{label}</p>
        <h2 id={`${id}-title`} className="mt-3 max-w-4xl text-4xl leading-tight tracking-tight text-balance xl:text-5xl">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
