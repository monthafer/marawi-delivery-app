import { Badge } from "@/components/ui/primitives";
import type { OrderStatus } from "@/types/domain";

const STATUS_STYLE: Record<
  OrderStatus,
  { label: string; variant: "neutral" | "success" | "warning" | "danger" | "info" | "orange" }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  ASSIGNED: { label: "Assigned", variant: "info" },
  ACCEPTED: { label: "Rider Accepted", variant: "orange" },
  PICKUP: { label: "At Pickup", variant: "orange" },
  IN_TRANSIT: { label: "In Transit", variant: "orange" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
  FAILED: { label: "Failed", variant: "danger" },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_STYLE[status] ?? { label: status, variant: "neutral" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
