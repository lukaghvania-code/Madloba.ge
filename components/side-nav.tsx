"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type SideNavItem = {
  href: string;
  label: string;
  badge?: number;
  exact?: boolean;
};

export function SideNav({ items }: { items: SideNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 no-scrollbar lg:flex-col lg:overflow-visible">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] transition lg:w-full",
              active ? "bg-brand-soft font-medium text-brand" : "text-ink/80 hover:bg-canvas",
            )}
          >
            <span>{item.label}</span>
            {item.badge ? (
              <span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white tabular-nums">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
