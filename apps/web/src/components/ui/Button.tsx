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
    const base = [
      "inline-flex items-center justify-center gap-2 font-medium select-none",
      "rounded-[var(--radius-md)] outline-none",
      "transition-all duration-[80ms] ease-out",
      "active:scale-[0.97]",
      "focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] focus-visible:ring-offset-2",
      "disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100",
    ].join(" ");

    const variants = {
      primary: "bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)]",
      secondary: "bg-[var(--color-brand-tint)] text-[var(--color-brand)] hover:bg-[var(--color-brand-tint-hover)]",
      ghost: "text-[var(--color-text-secondary)] hover:bg-[var(--color-fill)] hover:text-[var(--color-text)]",
      danger: "bg-[var(--color-danger)] text-white hover:bg-red-600",
    };

    const sizes = {
      sm: "h-8 px-3 text-sm",
      md: "h-10 px-4 text-sm",
      lg: "h-[50px] px-6 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading ? <Spinner size="sm" /> : children}
      </button>
    );
  }
);
Button.displayName = "Button";
