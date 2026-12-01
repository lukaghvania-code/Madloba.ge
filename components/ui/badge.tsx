import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-5",
  {
    variants: {
      tone: {
        neutral: "bg-canvas text-muted border border-line",
        brand: "bg-brand-soft text-brand",
        accent: "bg-accent-soft text-[#8a5a12]",
        success: "bg-[#e8f5ee] text-success",
        danger: "bg-[#fdecea] text-danger",
        warning: "bg-[#fdf3e0] text-warning",
        dark: "bg-ink text-white",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
