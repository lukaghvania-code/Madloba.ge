import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { SellerProfileForm } from "@/components/seller-profile-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;

  let hours: string | null = null;
  if (seller.hours_json) {
    try {
      hours = (JSON.parse(seller.hours_json) as { text?: string }).text ?? null;
    } catch {
      hours = null;
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{shop.seller.settings}</h2>
        <p className="text-[12px] text-muted">{shop.seller.payoutNote}</p>
      </div>
      <SellerProfileForm
        locale={locale}
        t={t}
        seller={{
          business_name: seller.business_name,
          seller_type: seller.seller_type,
          description: seller.description,
          legal_name: seller.legal_name,
          tax_id: seller.tax_id,
          logo_image_id: seller.logo_image_id,
          phone: seller.phone,
          region: seller.region,
          city: seller.city,
          address: seller.address,
          service_areas: seller.service_areas,
          hours,
          slug: seller.slug,
        }}
      />
    </div>
  );
}
