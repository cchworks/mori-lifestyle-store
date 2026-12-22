import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import type { OrderStatus } from "../types";
import { statusTone } from "../utils";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={statusTone[status]} className="whitespace-nowrap">
      {t.orders.status[status]}
    </Badge>
  );
}
