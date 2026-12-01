import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/auth";
import { getCart, listAddresses } from "@/lib/data/commerce";
import { paymentOptions, bankTransferDetails } from "@/lib/payments";
import { REGIONS } from "@/lib/locations";
import { CheckoutForm, type CheckoutPaymentOption } from "@/components/checkout-form";
import { buttonVariants } from "@/components/ui/button";
import { formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  const user = await getCurrentUser();
  const cart = await getCart("delivery");

  if (!cart.count) {
    return (
      <div className="container py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-line bg-surface p-10 text-center">
          <h1 className="text-xl font-semibold tracking-tight">{shop.checkout.emptyCart}</h1>
          <Link href={localePath(locale, "/search")} className={cn(buttonVariants({ variant: "primary" }), "mt-5")}>
            {shop.cart.startShopping}
          </Link>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container py-16">
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <LockKeyhole className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">{shop.checkout.loginRequired}</h1>
          <p className="mt-1.5 text-[13px] text-muted">{shop.cart.loginHint}</p>
          <div className="mt-4 rounded-2xl bg-canvas p-4 text-left">
            <p className="text-[12px] text-muted">
              {shop.cart.itemCount.replace("{count}", String(cart.count))} ·{" "}
              <span className="font-semibold text-ink">{formatPrice(cart.total, "GEL", locale)}</span>
            </p>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href={`${localePath(locale, "/login")}?next=${encodeURIComponent(`/${locale}/checkout`)}`}
              className={buttonVariants({ variant: "primary" })}
            >
              {shop.common.signIn} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`${localePath(locale, "/register")}?next=${encodeURIComponent(`/${locale}/checkout`)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              {shop.common.signUp}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const addresses = listAddresses(user.id);
  const options = paymentOptions().filter((option) => option.enabled);
  const payments: CheckoutPaymentOption[] = options.map((option) => ({
    id: option.id,
    isTest: option.isTest,
    label:
      option.id === "cod"
        ? shop.checkout.cod
        : option.id === "bank_transfer"
          ? shop.checkout.bankTransfer
          : shop.checkout.testCard,
    hint:
      option.id === "cod"
        ? shop.checkout.codHint
        : option.id === "bank_transfer"
          ? shop.checkout.bankTransferHint
          : shop.checkout.testCardHint,
  }));

  const regions = REGIONS.map((region) => ({
    slug: region.slug,
    name: region.names[locale],
    cities: region.cities.map((city) => ({ slug: city.slug, name: city.names[locale] })),
  }));

  const labels = {
    contactTitle: shop.checkout.contactTitle,
    fullName: shop.checkout.fullName,
    email: shop.checkout.email,
    phone: shop.checkout.phone,
    addressTitle: shop.checkout.addressTitle,
    savedAddress: shop.checkout.savedAddress,
    newAddress: shop.checkout.newAddress,
    addressLabel: shop.checkout.addressLabel,
    recipient: shop.checkout.recipient,
    region: shop.checkout.region,
    city: shop.checkout.city,
    line1: shop.checkout.line1,
    line2: shop.checkout.line2,
    postal: shop.checkout.postal,
    saveAddress: shop.checkout.saveAddress,
    deliveryTitle: shop.checkout.deliveryTitle,
    delivery: shop.checkout.delivery,
    deliveryHint: shop.checkout.deliveryHint,
    pickup: shop.checkout.pickup,
    pickupHint: shop.checkout.pickupHint,
    paymentTitle: shop.checkout.paymentTitle,
    bankDetails: shop.checkout.bankDetails,
    testModeNotice: shop.checkout.testModeNotice,
    summaryTitle: shop.checkout.summaryTitle,
    items: shop.checkout.items,
    deliveryFee: shop.checkout.deliveryFee,
    total: shop.checkout.total,
    note: shop.checkout.note,
    notePlaceholder: shop.checkout.notePlaceholder,
    placeOrder: shop.checkout.placeOrder,
    placing: shop.checkout.placing,
    terms: shop.checkout.terms,
    required: shop.checkout.required,
    free: shop.cart.free,
    noAddress: shop.checkout.noAddress,
  };

  return (
    <div className="container py-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{shop.checkout.title}</h1>
        <p className="mt-1.5 text-[13px] text-muted">
          {shop.checkout.subtitle} · {shop.checkout.sellerGroups.replace("{count}", String(cart.groups.length))}
        </p>
      </div>

      <div className="mt-6">
        <CheckoutForm
          locale={locale}
          labels={labels}
          addresses={addresses.map((address) => ({
            id: address.id,
            label: address.label,
            recipient: address.recipient,
            phone: address.phone,
            region: address.region,
            city: address.city,
            line1: address.line1,
            line2: address.line2,
            postal_code: address.postal_code,
            is_default: address.is_default,
          }))}
          defaults={{ name: user.full_name, email: user.email, phone: user.phone ?? "" }}
          groups={cart.groups.map((group) => ({
            seller_id: group.seller_id,
            business_name: group.business_name,
            subtotal: group.subtotal,
            shipping_fee: group.shipping_fee,
            lines: group.lines.map((line) => ({
              id: line.id,
              title: line.title,
              quantity: line.quantity,
              unit_price: line.price,
              image_id: line.image_id,
            })),
          }))}
          subtotal={cart.subtotal}
          deliveryTotal={cart.shipping_total}
          regions={regions}
          payments={payments}
          bankDetails={bankTransferDetails()}
        />
      </div>

      <p className="mt-6 text-center text-[11px] text-muted">{t.listing.disclaimer}</p>
    </div>
  );
}
