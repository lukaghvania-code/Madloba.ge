"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  LayoutDashboard,
  ListChecks,
  Package,
  PlusCircle,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  overview: LayoutDashboard,
  listings: ListChecks,
  new: PlusCircle,
  orders: Package,
  analytics: BarChart3,
  profile: Store,
  notifications: Bell,
} as const;

export type DashboardNavItem = {
  key: keyof typeof ICONS;
  href: string;
  label: string;
  badge?: number;
};

export function DashboardNav({ items }: { items: DashboardNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 no-scrollbar lg:flex-col lg:overflow-visible">
      {items.map((item) => {
        const Icon = ICONS[item.key];
        const active =
          item.href === pathname ||
          (item.key !== "overview" && item.key !== "new" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.key}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] transition lg:w-full",
              active ? "bg-brand-soft font-medium text-brand" : "text-ink/80 hover:bg-canvas",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
            {item.badge ? (
              <span className="ml-auto rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white tabular-nums">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
