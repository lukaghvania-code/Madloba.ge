import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getCategoryTree, getListingAttributes, getListingImages } from "@/lib/data/catalog";
import { getShop } from "@/lib/i18n/shop";
import { get } from "@/lib/db";
import { SellerListingForm, type EditableListing } from "@/components/seller-listing-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;

  const row = get<{
    id: string;
    title: string;
    description: string;
    translations: string | null;
    category_id: string;
    listing_type: string;
    price: number | null;
    price_max: number | null;
    compare_at_price: number | null;
    stock_quantity: number;
    sku: string | null;
    price_note: string | null;
    availability: string | null;
    item_condition: string | null;
    brand: string | null;
    region: string | null;
    city: string | null;
    status: string;
  }>(
    `SELECT id, title, description, translations, category_id, listing_type, price, price_max,
            compare_at_price, stock_quantity, sku, price_note, availability, item_condition,
            brand, region, city, status
     FROM listings WHERE id = ? AND seller_id = ?`,
    id,
    seller.id,
  );
  if (!row) notFound();

  let translations: EditableListing["translations"] = {};
  if (row.translations) {
    try {
      translations = JSON.parse(row.translations);
    } catch {
      translations = {};
    }
  }

  const listing: EditableListing = {
    ...row,
    translations,
    attributes: getListingAttributes(row.id).map((attribute) => ({
      name: attribute.name,
      value: attribute.value,
    })),
    images: getListingImages(row.id).map((image) => ({ image_id: image.image_id })),
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.sellerDash.editListing}</h2>
        <p className="text-[12px] text-muted">{t.sellerDash.moderationNote}: {t.status.pending}</p>
      </div>
      <SellerListingForm
        locale={locale}
        t={t}
        shop={shop}
        categories={getCategoryTree(locale)}
        listing={listing}
      />
    </div>
  );
}
