"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

export function MoreMenu({ actions }: { actions: { text: string; onClick: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label="More actions"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-[#8a8d95] hover:bg-app"
      >
        <Icon name="more" />
      </button>
      {open && (
        <ul className="absolute top-full right-0 z-10 mt-2 w-64 rounded-xl border border-app-line bg-white p-1.5 shadow-lg">
          {actions.map((action) => (
            <li key={action.text}>
              <button
                type="button"
                className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left font-medium hover:bg-app-blue-soft"
                onClick={() => {
                  // Focus first, so a dialog opened by the action can give focus back here.
                  button.current?.focus();
                  setOpen(false);
                  action.onClick();
                }}
              >
                {action.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
