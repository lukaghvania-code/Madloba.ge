import type { Metadata } from "next";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listBannersAdmin } from "@/lib/data/admin";
import { deleteBannerAction } from "@/app/actions/admin";
import { BannerForm } from "@/components/admin-forms";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminBannersPage({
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
  const banners = listBannersAdmin().map((banner) => ({ ...banner }));
  const editing = editId ? banners.find((banner) => banner.id === editId) ?? null : null;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.banners}</h2>
        <p className="text-[12px] text-muted">{t.home.featuredOffersSub}</p>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="mb-3 text-[14px] font-semibold">{editing ? t.common.edit : t.admin.addBanner}</h3>
        <BannerForm locale={locale} t={t} editing={editing} />
      </section>

      <ul className="space-y-2.5">
        {banners.map((banner) => (
          <li key={banner.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <span className="h-12 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
              {banner.image_id ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/images/${banner.image_id}`} alt="" className="h-full w-full object-cover" />
              ) : null}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{banner.title}</p>
              <p className="text-[11px] text-muted">
                {banner.placement} · {banner.href ?? "—"}
              </p>
            </div>
            <Badge tone={banner.is_active ? "success" : "neutral"}>
              {banner.is_active ? t.admin.bannerActive : t.status.suspended}
            </Badge>
            <Link
              href={`${localePath(locale, "/admin/banners")}?edit=${banner.id}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-7 px-2 text-[11px]")}
            >
              {t.common.edit}
            </Link>
            <form action={deleteBannerAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="id" value={banner.id} />
              <button type="submit" className="text-muted hover:text-danger" aria-label={t.common.delete}>
                <Trash2 className="h-4 w-4" />
              </button>
            </form>
          </li>
        ))}
        {banners.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-[13px] text-muted">
            {t.admin.noItems}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
