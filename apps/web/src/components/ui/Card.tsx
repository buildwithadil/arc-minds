import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
}

export function Card({ children, className, padding = "md" }: CardProps) {
  const pads = { none: "", sm: "p-4", md: "p-6", lg: "p-8" };
  return (
    <div
      className={cn(
        "bg-[var(--color-surface)] rounded-[16px] shadow-[var(--shadow-sm)]",
        pads[padding],
        className
      )}
    >
      {children}
    </div>
  );
}
