import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listPendingListings } from "@/lib/data/admin";
import { moderateListingAction } from "@/app/actions/admin";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ModerationPage({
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
  const pending = listPendingListings(40);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.moderation}</h2>
        <p className="text-[12px] text-muted">{t.admin.moderationSubtitle}</p>
      </div>

      {sp.done ? (
        <p className="flex items-center gap-2 rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.confirmed}
        </p>
      ) : null}

      {pending.length ? (
        <ul className="space-y-3">
          {pending.map((listing) => (
            <li key={listing.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap gap-3">
                <span className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-canvas">
                  {listing.image_id ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/images/${listing.image_id}`} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{listing.title}</p>
                  <p className="text-[11px] text-muted">
                    {listing.business_name} · {listing.category_name} · {formatDate(listing.created_at, locale)}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-[12px] leading-5 text-muted">{listing.description}</p>
                  <div className="mt-1.5 flex gap-3">
                    <Link href={`/${locale}/listing/${listing.slug}`} className="flex items-center gap-1 text-[11px] font-medium text-brand hover:underline">
                      {t.admin.viewListing} <ExternalLink className="h-3 w-3" />
                    </Link>
                    <span className="text-[11px] text-muted">{listing.business_name}</span>
                  </div>
                </div>
              </div>

              <form action={moderateListingAction} className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-end">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="listing_id" value={listing.id} />
                <Textarea name="note" rows={1} placeholder={t.admin.decisionNote} className="min-h-10 sm:flex-1" maxLength={500} />
                <div className="flex gap-2">
                  <Button type="submit" name="decision" value="approve" size="sm" className="bg-success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.approve}
                  </Button>
                  <Button type="submit" name="decision" value="reject" size="sm" variant="danger">
                    {t.admin.reject}
                  </Button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-[13px] text-muted">
          {t.admin.noItems}
        </p>
      )}
    </div>
  );
}
