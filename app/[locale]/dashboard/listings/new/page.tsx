import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getCategoryTree } from "@/lib/data/catalog";
import { getShop } from "@/lib/i18n/shop";
import { SellerListingForm } from "@/components/seller-listing-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function NewListingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  await requireSeller(locale);
  const categories = getCategoryTree(locale);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.sellerDash.newListing}</h2>
        <p className="text-[12px] text-muted">{t.seller.legalDisclaimer}</p>
      </div>
      <SellerListingForm locale={locale} t={t} shop={shop} categories={categories} />
    </div>
  );
}
