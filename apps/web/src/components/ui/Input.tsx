import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text-secondary)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full h-11 px-3 text-sm rounded-[var(--radius-md)]",
            "bg-[var(--color-fill)] border border-[var(--color-border)]",
            "text-[var(--color-text)] placeholder:text-[var(--color-text-placeholder)]",
            "outline-none transition-all duration-[var(--dur-fast)]",
            "focus:bg-[var(--color-surface)] focus:border-[var(--color-border-focus)]",
            error
              ? "border-[var(--color-danger)] focus:border-[var(--color-danger)]"
              : "",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}
        {hint && !error && <p className="text-xs text-[var(--color-text-tertiary)]">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
