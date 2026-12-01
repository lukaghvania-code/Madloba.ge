import { ShieldCheck, Clock, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function VerificationBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  if (status === "verified") {
    return (
      <Badge tone="success" className={cn("gap-1", className)} title={label ?? "Verified seller"}>
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        {label ?? "Verified"}
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge tone="warning" className={cn("gap-1", className)}>
        <Clock className="h-3 w-3" aria-hidden="true" />
        {label ?? "Pending"}
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge tone="danger" className={cn("gap-1", className)}>
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        {label ?? "Rejected"}
      </Badge>
    );
  }
  return null;
}
