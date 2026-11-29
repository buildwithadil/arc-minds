import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
  hover?: boolean;
}

export function Card({ children, className, padding = "md", hover = false }: CardProps) {
  const pads = { none: "", sm: "p-4", md: "p-5", lg: "p-7" };
  return (
    <div
      className={cn(
        "bg-[var(--color-surface)] rounded-[var(--radius-lg)]",
        "border border-[var(--color-border)]",
        "shadow-[var(--shadow-xs)]",
        hover && "transition-all duration-200 hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5 cursor-pointer",
        pads[padding],
        className
      )}
    >
      {children}
    </div>
  );
}
