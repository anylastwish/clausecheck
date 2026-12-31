import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "border-coral bg-coral text-ink hover:border-coral-hover hover:bg-coral-hover",
  outline: "border-control bg-white text-foreground hover:bg-page",
} as const;

export type AppButtonVariant = keyof typeof variants;

export function appButtonClass(variant: AppButtonVariant = "outline"): string {
  return `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-5 font-semibold transition-colors ${variants[variant]}`;
}

export function AppButton({
  variant,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: AppButtonVariant }) {
  return <button type="button" className={`${appButtonClass(variant)} ${className}`} {...props} />;
}
