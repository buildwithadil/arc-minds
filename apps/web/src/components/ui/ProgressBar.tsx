import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  className?: string;
}

export function ProgressBar({ value, max = 100, color, className }: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn("h-1 w-full bg-[var(--color-fill-hover)] rounded-[var(--radius-pill)] overflow-hidden", className)}>
      <div
        className="h-full rounded-[var(--radius-pill)] transition-all duration-500 ease-out"
        style={{ width: `${pct}%`, background: color || "var(--color-brand)" }}
      />
    </div>
  );
}
