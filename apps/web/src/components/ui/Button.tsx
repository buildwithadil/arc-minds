import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, disabled, className, children, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none";
    const variants = {
      primary:
        "bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] focus-visible:ring-[var(--color-brand)] active:scale-[0.98]",
      secondary:
        "bg-[var(--color-bg-secondary)] text-[var(--color-text)] hover:bg-[var(--color-border)] focus-visible:ring-[var(--color-border-strong)]",
      ghost:
        "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] focus-visible:ring-[var(--color-border-strong)]",
      danger:
        "bg-[var(--color-danger)] text-white hover:bg-red-700 focus-visible:ring-[var(--color-danger)] active:scale-[0.98]",
    };
    const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2 text-sm", lg: "px-6 py-3 text-base" };
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading && <Spinner size="sm" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
