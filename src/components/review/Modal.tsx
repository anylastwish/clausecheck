"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Native dialog: keeps keyboard focus inside, closes with Esc, and gives focus back. */
export function Modal({
  labelledBy,
  onClose,
  side = false,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  side?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`overscroll-contain bg-white p-0 text-foreground on-light backdrop:bg-black/50 ${
        side
          ? "panel-in m-0 ml-auto h-dvh max-h-none w-full max-w-none sm:max-w-[38rem]"
          : "m-auto w-[calc(100%-2rem)] max-w-lg rounded-md"
      }`}
    >
      {children}
    </dialog>
  );
}
