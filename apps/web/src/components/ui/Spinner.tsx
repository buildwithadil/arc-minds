import { cn } from "@/lib/utils";

interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Spinner({ size = "md", className }: SpinnerProps) {
  const sizes = { sm: "w-4 h-4 border-[1.5px]", md: "w-5 h-5 border-2", lg: "w-7 h-7 border-2" };
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block rounded-full animate-spin",
        "border-[var(--color-brand)] border-t-transparent",
        sizes[size],
        className
      )}
    />
  );
}
