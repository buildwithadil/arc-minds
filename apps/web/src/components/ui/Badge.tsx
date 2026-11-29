import { cn } from "@/lib/utils";

type Variant = "success" | "warning" | "danger" | "info" | "neutral";

export function Badge({
  variant = "neutral",
  children,
  className,
}: {
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<Variant, string> = {
    success: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
    warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
    danger:  "bg-[var(--color-danger-bg)]  text-[var(--color-danger)]",
    info:    "bg-[var(--color-info-bg)]    text-[var(--color-info)]",
    neutral: "bg-[var(--color-fill-hover)] text-[var(--color-text-secondary)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-[var(--radius-pill)]",
        "text-[11px] font-medium tracking-wide leading-none",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
