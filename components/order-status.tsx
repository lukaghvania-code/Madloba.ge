import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_TONE } from "@/lib/commerce";
import type { ShopStrings } from "@/lib/i18n/shop";
import { cn } from "@/lib/utils";

export function OrderStatusBadge({
  status,
  shop,
  className,
}: {
  status: string;
  shop: ShopStrings;
  className?: string;
}) {
  const tone = ORDER_STATUS_TONE[status] ?? "neutral";
  return (
    <Badge tone={tone} className={cn(className)}>
      {(shop.status as Record<string, string>)[status] ?? status}
    </Badge>
  );
}
