import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireUser, getSellerForUser } from "@/lib/auth";
import { REGIONS } from "@/lib/locations";
import { SellerApplyForm } from "@/components/seller-apply-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerActivationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  const user = await requireUser(locale, `/${locale}/account/seller`);
  const seller = getSellerForUser(user.id);

  const regions = REGIONS.map((region) => ({
    slug: region.slug,
    name: region.names[locale],
    cities: region.cities.map((city) => ({ slug: city.slug, name: city.names[locale] })),
  }));

  return (
    <div className="container py-10">
      <div className="mx-auto max-w-2xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white">
          <Store className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{shop.sellerApply.title}</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-muted">{shop.sellerApply.subtitle}</p>

        {seller ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-semibold">{seller.business_name}</p>
                <p className="mt-0.5 text-[12px] text-muted">
                  {seller.approval_status === "approved"
                    ? shop.account.sellerApproved
                    : seller.approval_status === "pending"
                      ? shop.account.sellerPending
                      : shop.account.sellerRejected}
                </p>
              </div>
              <Badge
                tone={
                  seller.approval_status === "approved"
                    ? "success"
                    : seller.approval_status === "pending"
                      ? "warning"
                      : "danger"
                }
              >
                {seller.approval_status}
              </Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={localePath(locale, "/dashboard")} className={buttonVariants({ variant: "primary", size: "sm" })}>
                {shop.account.openSeller}
              </Link>
              <Link href={localePath(locale, "/account")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {shop.account.overview}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
            <p className="mb-4 rounded-xl bg-brand-soft px-3 py-2.5 text-[12px] leading-5 text-brand">
              {shop.sellerApply.info}
            </p>
            <SellerApplyForm
              locale={locale}
              labels={{
                businessName: shop.sellerApply.businessName,
                sellerType: shop.sellerApply.sellerType,
                region: shop.sellerApply.region,
                city: shop.sellerApply.city,
                phone: shop.sellerApply.phone,
                description: shop.sellerApply.description,
                submit: shop.sellerApply.submit,
                saving: shop.common.saving,
              }}
              sellerTypes={Object.entries(t.sellerTypes).map(([value, label]) => ({ value, label }))}
              regions={regions}
            />
          </div>
        )}
      </div>
    </div>
  );
}
