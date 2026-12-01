import Link from "next/link";
import { Logo } from "@/components/logo";
import { BadgeCheck, ShieldCheck, Store } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

export function AuthShell({
  locale,
  t,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  locale: string;
  t: Dictionary;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="container flex min-h-[70vh] items-center justify-center py-10">
      <div className={wide ? "grid w-full max-w-4xl gap-8 lg:grid-cols-[1fr_1fr]" : "w-full max-w-md"}>
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <Logo locale={locale} className="lg:hidden" />
          <h1 className="mt-5 text-xl font-semibold tracking-tight lg:mt-0">{title}</h1>
          <p className="mt-1 text-[13px] leading-6 text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-6 border-t border-line pt-4">{footer}</div> : null}
        </div>

        <aside className="hidden flex-col justify-between rounded-3xl bg-brand p-8 text-white lg:flex">
          <Logo locale={locale} tone="light" />
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10">
                <Store className="h-4 w-4" />
              </span>
              <p className="text-[13px] leading-6 text-white/80">{t.auth.sellerDesc}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10">
                <BadgeCheck className="h-4 w-4" />
              </span>
              <p className="text-[13px] leading-6 text-white/80">{t.seller.verificationInfo}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <p className="text-[13px] leading-6 text-white/80">{t.home.heroTrust}</p>
            </div>
          </div>
          <p className="text-[11px] leading-5 text-white/50">{t.common.demoNotice.slice(0, 120)}…</p>
        </aside>
      </div>
    </div>
  );
}
