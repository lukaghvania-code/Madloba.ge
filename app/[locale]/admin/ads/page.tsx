import type { Metadata } from "next";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listAdsAdmin } from "@/lib/data/admin";
import { deleteAdAction } from "@/app/actions/admin";
import { AdForm } from "@/components/admin-forms";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminAdsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const sp = await searchParams;
  const editId = typeof sp.edit === "string" ? sp.edit : null;
  const ads = listAdsAdmin().map((ad) => ({ ...ad }));
  const editing = editId ? ads.find((ad) => ad.id === editId) ?? null : null;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.ads}</h2>
        <p className="text-[12px] text-muted">{t.legal.advertising}</p>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="mb-3 text-[14px] font-semibold">{editing ? t.common.edit : t.admin.addBanner}</h3>
        <AdForm locale={locale} t={t} editing={editing} />
      </section>

      <ul className="space-y-2.5">
        {ads.map((ad) => (
          <li key={ad.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <span className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
              {ad.image_id ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/images/${ad.image_id}`} alt="" className="h-full w-full object-cover" />
              ) : null}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{ad.title}</p>
              <p className="text-[11px] text-muted">
                {ad.placement} · {ad.href ?? "—"}
              </p>
            </div>
            <Badge tone={ad.is_active ? "success" : "neutral"}>
              {ad.is_active ? t.admin.adActive : t.status.suspended}
            </Badge>
            <Link
              href={`${localePath(locale, "/admin/ads")}?edit=${ad.id}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-7 px-2 text-[11px]")}
            >
              {t.common.edit}
            </Link>
            <form action={deleteAdAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="id" value={ad.id} />
              <button type="submit" className="text-muted hover:text-danger" aria-label={t.common.delete}>
                <Trash2 className="h-4 w-4" />
              </button>
            </form>
          </li>
        ))}
        {ads.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-[13px] text-muted">
            {t.admin.noItems}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
