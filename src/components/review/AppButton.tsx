import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "border-app-blue bg-app-blue text-white hover:bg-app-blue-hover",
  soft: "border-app-blue bg-app-blue-soft text-app-blue hover:bg-white",
  outline: "border-[#8a8d95] bg-white text-foreground hover:bg-app",
} as const;

export type AppButtonVariant = keyof typeof variants;

export function appButtonClass(variant: AppButtonVariant = "outline"): string {
  return `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-5 text-[0.95rem] font-semibold transition-colors ${variants[variant]}`;
}

export function AppButton({
  variant,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: AppButtonVariant }) {
  return <button type="button" className={`${appButtonClass(variant)} ${className}`} {...props} />;
}
