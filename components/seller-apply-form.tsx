"use client";

import { useActionState, useState } from "react";
import { applySellerAction } from "@/app/actions/seller-account";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";

const initial: ActionState = { ok: false };

export function SellerApplyForm({
  locale,
  labels,
  sellerTypes,
  regions,
}: {
  locale: string;
  labels: {
    businessName: string;
    sellerType: string;
    region: string;
    city: string;
    phone: string;
    description: string;
    submit: string;
    saving: string;
  };
  sellerTypes: { value: string; label: string }[];
  regions: { slug: string; name: string; cities: { slug: string; name: string }[] }[];
}) {
  const [state, action, pending] = useActionState(applySellerAction, initial);
  const [region, setRegion] = useState("tbilisi");
  const [city, setCity] = useState("");
  const cities = regions.find((item) => item.slug === region)?.cities ?? [];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.error ? (
        <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12px] text-danger">{state.error}</p>
      ) : null}

      <Field label={labels.businessName} htmlFor="apply-business">
        <Input id="apply-business" name="business_name" required minLength={2} maxLength={120} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={labels.sellerType} htmlFor="apply-type">
          <Select id="apply-type" name="seller_type" defaultValue="company">
            {sellerTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={labels.phone} htmlFor="apply-phone">
          <Input id="apply-phone" name="phone" type="tel" required minLength={6} maxLength={40} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={labels.region} htmlFor="apply-region">
          <Select
            id="apply-region"
            name="region"
            value={region}
            onChange={(event) => {
              setRegion(event.target.value);
              setCity("");
            }}
            required
          >
            {regions.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={labels.city} htmlFor="apply-city">
          <Select id="apply-city" name="city" value={city} onChange={(event) => setCity(event.target.value)} required>
            <option value="">—</option>
            {cities.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label={labels.description} htmlFor="apply-description">
        <Textarea id="apply-description" name="description" rows={4} maxLength={2000} />
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? labels.saving : labels.submit}
      </Button>
    </form>
  );
}
