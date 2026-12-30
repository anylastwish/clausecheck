import type { ReactNode } from "react";

const tones = {
  plain: "",
  lavender: "bg-lavender",
  dark: "on-dark bg-band text-white",
} as const;

/** Page section with a small label on the left and content on the right. */
export function Section({
  id,
  label,
  title,
  tone = "plain",
  children,
}: {
  id: string;
  label: string;
  title: ReactNode;
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={tones[tone]}>
      <div className="container-page grid gap-x-8 gap-y-5 py-20 md:grid-cols-[10rem_1fr] md:py-28 lg:grid-cols-[17rem_1fr]">
        <p className="text-xs font-medium tracking-wide uppercase md:pt-3">{label}</p>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="headline max-w-2xl text-3xl md:text-[2.75rem]">
            {title}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}
