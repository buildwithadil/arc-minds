import { Badge } from "./Badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "success" | "danger" | "warning" | "info" | "neutral" }
> = {
  compliant: { label: "Compliant", variant: "success" },
  non_compliant: { label: "Non-Compliant", variant: "danger" },
  needs_review: { label: "Needs Review", variant: "warning" },
  processing: { label: "Processing", variant: "info" },
  error: { label: "Processing Error", variant: "neutral" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] || { label: status, variant: "neutral" as const };
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
