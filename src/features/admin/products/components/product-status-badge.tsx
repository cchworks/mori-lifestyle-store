import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import type { ProductStatus } from "../schemas";

const tone = { draft: "neutral", active: "matcha", archived: "fuji" } as const;

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge tone={tone[status]} className="whitespace-nowrap">
      {t.admin.products.status[status]}
    </Badge>
  );
}
