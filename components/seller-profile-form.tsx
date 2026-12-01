"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, ImagePlus, Save } from "lucide-react";
import { saveSellerProfileAction } from "@/app/actions/seller";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SELLER_TYPES } from "@/lib/constants";
import { REGIONS } from "@/lib/locations";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";

const initial: ActionState = { ok: false };

export type SellerProfileValues = {
  business_name: string;
  seller_type: string;
  description: string | null;
  legal_name: string | null;
  tax_id: string | null;
  logo_image_id: string | null;
  phone: string | null;
  region: string | null;
  city: string | null;
  address: string | null;
  service_areas: string | null;
  hours: string | null;
  slug: string;
};

export function SellerProfileForm({
  locale,
  t,
  seller,
}: {
  locale: string;
  t: Dictionary;
  seller: SellerProfileValues;
}) {
  const [state, action, pending] = useActionState(saveSellerProfileAction, initial);
  const [region, setRegion] = useState(seller.region ?? "");
  const cities = REGIONS.find((item) => item.slug === region)?.cities ?? [];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      {state.ok ? (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2.5 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {state.message}
        </p>
      ) : null}
      {state.error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12px] text-danger">{state.error}</p> : null}

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.businessName} htmlFor="p-business">
            <Input id="p-business" name="business_name" defaultValue={seller.business_name} required minLength={2} />
          </Field>
          <Field label={t.sellerDash.sellerType} htmlFor="p-type">
            <Select id="p-type" name="seller_type" defaultValue={seller.seller_type}>
              {SELLER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {(t.sellerTypes as Record<string, string>)[type]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label={t.sellerDash.businessDescription} htmlFor="p-description">
          <Textarea id="p-description" name="description" defaultValue={seller.description ?? ""} rows={5} maxLength={2000} />
        </Field>
        <p className="text-[11px] text-muted">{t.seller.legalDisclaimer}</p>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.sellerDash.logo}</h2>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-canvas p-3 text-[12px] text-muted hover:border-brand/30">
          {seller.logo_image_id ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/images/${seller.logo_image_id}`} alt="" className="h-12 w-12 rounded-lg object-cover" />
          ) : (
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-surface">
              <ImagePlus className="h-4 w-4" />
            </span>
          )}
          <span>
            {t.sellerDash.logo}
            <span className="mt-0.5 block text-[10px]">{t.sellerDash.listingImagesHint}</span>
          </span>
          <input type="file" name="logo" accept="image/*" className="sr-only" />
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.sellerDash.contactPhone}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.contactPhone} htmlFor="p-phone">
            <Input id="p-phone" name="phone" type="tel" defaultValue={seller.phone ?? ""} />
          </Field>
        </div>
        <p className="text-[11px] leading-5 text-muted">{t.seller.legalDisclaimer}</p>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.common.location}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.region} htmlFor="p-region">
            <Select id="p-region" name="region" value={region} onChange={(event) => setRegion(event.target.value)}>
              <option value="">—</option>
              {REGIONS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.names[locale as "ka" | "en" | "ru"] ?? item.names.en}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.sellerDash.city} htmlFor="p-city">
            <Select id="p-city" name="city" defaultValue={seller.city ?? ""} key={region}>
              <option value="">—</option>
              {cities.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.names[locale as "ka" | "en" | "ru"] ?? city.names.en}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label={t.sellerDash.address} htmlFor="p-address">
          <Input id="p-address" name="address" defaultValue={seller.address ?? ""} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.serviceAreas} hint={t.sellerDash.serviceAreasHint} htmlFor="p-areas">
            <Input id="p-areas" name="service_areas" defaultValue={seller.service_areas ?? ""} />
          </Field>
          <Field label={t.sellerDash.hours} hint={t.sellerDash.hoursHint} htmlFor="p-hours">
            <Input id="p-hours" name="hours" defaultValue={seller.hours ?? ""} />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.sellerDash.legalName}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.legalName} htmlFor="p-legal">
            <Input id="p-legal" name="legal_name" defaultValue={seller.legal_name ?? ""} />
          </Field>
          <Field label={t.sellerDash.taxId} htmlFor="p-tax">
            <Input id="p-tax" name="tax_id" defaultValue={seller.tax_id ?? ""} />
          </Field>
        </div>
        <p className="text-[11px] leading-5 text-muted">{t.seller.verificationInfo}</p>
      </section>

      <Button type="submit" disabled={pending}>
        <Save className="h-4 w-4" /> {pending ? t.common.loading : t.sellerDash.saveProfile}
      </Button>
    </form>
  );
}
