"use client";

import { useState } from "react";
import { playbookRules, type RuleId } from "@/data/playbook";

const columns: { id: RuleId; colour: string; height: string }[] = [
  { id: "payment", colour: "bg-lavender", height: "h-52 lg:h-[21rem]" },
  { id: "termination", colour: "bg-pink", height: "h-44 lg:h-[17.5rem]" },
  { id: "renewal", colour: "bg-mint", height: "h-48 lg:h-[19rem]" },
  { id: "liability", colour: "bg-aqua", height: "h-56 lg:h-[16.5rem]" },
  { id: "data-ownership", colour: "bg-lavender", height: "h-52 lg:h-[22.5rem]" },
  { id: "governing-law", colour: "bg-peach", height: "h-48 lg:h-[20.5rem]" },
];

const lineWidths = ["w-full", "w-11/12", "w-full", "w-3/5"];

/** Six columns with a contract card each. Hover, focus or tap shows the rule. */
export function HeroCards() {
  const [openId, setOpenId] = useState<RuleId | null>(null);

  return (
    <ul
      aria-label="Examples of the rules"
      className="grid grid-cols-2 items-end gap-x-2 gap-y-4 overflow-hidden sm:grid-cols-3 lg:grid-cols-6"
    >
      {columns.map(({ id, colour, height }, index) => {
        const rule = playbookRules.find((item) => item.id === id)!;
        const isOpen = openId === id;
        return (
          <li key={id} className="overflow-hidden">
            <button
              type="button"
              aria-expanded={isOpen}
              onPointerEnter={(event) => event.pointerType === "mouse" && setOpenId(id)}
              onPointerLeave={(event) => event.pointerType === "mouse" && setOpenId(null)}
              onFocus={() => setOpenId(id)}
              onBlur={() => setOpenId(null)}
              onClick={() => setOpenId(id)}
              onKeyDown={(event) => event.key === "Escape" && setOpenId(null)}
              style={{ animationDelay: `${index * 60}ms` }}
              className={`column-rise relative block w-full cursor-pointer overflow-hidden text-left focus-visible:-outline-offset-4 ${colour} ${height}`}
            >
              <span
                className={`absolute inset-x-3 top-12 -bottom-8 block rounded-t-sm bg-surface p-4 transition-transform duration-300 ease-out ${isOpen ? "-translate-y-8" : ""}`}
              >
                <span className="block text-base leading-tight font-semibold tracking-tight">
                  {rule.topic}
                </span>
                <span className="mt-3 grid">
                  <span
                    aria-hidden="true"
                    className={`col-start-1 row-start-1 block transition-opacity duration-200 ${isOpen ? "opacity-0" : ""}`}
                  >
                    {[0, 1, 2].map((paragraph) => (
                      <span key={paragraph} className="mb-5 block">
                        {lineWidths.map((width, line) => (
                          <span
                            key={line}
                            className={`mb-2 block h-1 ${width} ${paragraph === 0 && line === 1 ? colour : "bg-line"}`}
                          />
                        ))}
                      </span>
                    ))}
                  </span>
                  <span
                    className={`col-start-1 row-start-1 block self-start text-base leading-snug transition-opacity duration-200 ${isOpen ? "delay-100" : "invisible opacity-0"}`}
                  >
                    {rule.short}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
