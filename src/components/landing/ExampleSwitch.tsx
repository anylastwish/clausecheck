"use client";

import { useState } from "react";

const versions = {
  original: { text: "Original", notice: "7 days' written notice", mark: "bg-peach" },
  suggested: { text: "Suggested", notice: "30 days' written notice", mark: "bg-aqua" },
} as const;

type Version = keyof typeof versions;

export function ExampleSwitch() {
  const [version, setVersion] = useState<Version>("original");
  const current = versions[version];

  return (
    <div className="mt-10">
      <div
        role="group"
        aria-label="Choose which wording to show"
        className="inline-flex rounded-md border border-white/40 p-1"
      >
        {(Object.keys(versions) as Version[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={version === key}
            onClick={() => setVersion(key)}
            className={`min-h-11 cursor-pointer rounded px-5 font-medium transition-colors ${
              version === key ? "bg-white text-foreground" : "text-white hover:bg-white/10"
            }`}
          >
            {versions[key].text}
          </button>
        ))}
      </div>

      <p
        aria-live="polite"
        className="mt-8 max-w-3xl text-2xl leading-snug font-medium tracking-tight md:text-4xl md:leading-snug"
      >
        Either party may terminate for convenience upon{" "}
        <mark className={`rounded-sm box-decoration-clone px-1.5 text-foreground ${current.mark}`}>
          {current.notice}
        </mark>
        .
      </p>

      <div className="mt-10 max-w-xl border-t border-night-line pt-5">
        <h3 className="font-semibold">Why change it?</h3>
        <p className="mt-1 text-night-muted">
          The rule asks for at least 30 days&apos; written notice. With 7 days, there is little time
          to move your work to another supplier.
        </p>
      </div>
    </div>
  );
}
