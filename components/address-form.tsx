"use client";

import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { saveAddressAction } from "@/app/actions/addresses";
import { Field, Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";

const initial: ActionState = { ok: false };

export type AddressFormValues = {
  id: string;
  label: string | null;
  recipient: string;
  phone: string;
  region: string;
  city: string;
  line1: string;
  line2: string | null;
  postal_code: string | null;
  is_default: number;
};

export function AddressForm({
  locale,
  address,
  regions,
  labels,
}: {
  locale: string;
  address?: AddressFormValues;
  regions: { slug: string; name: string; cities: { slug: string; name: string }[] }[];
  labels: {
    title: string;
    label: string;
    recipient: string;
    phone: string;
    region: string;
    city: string;
    line1: string;
    line2: string;
    postal: string;
    default: string;
    save: string;
    saving: string;
    cancel: string;
  };
}) {
  const [state, action, pending] = useActionState(saveAddressAction, initial);
  const [region, setRegion] = useState(address?.region ?? "tbilisi");
  const [city, setCity] = useState(address?.city ?? "");
  const cities = regions.find((item) => item.slug === region)?.cities ?? [];

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <input type="hidden" name="locale" value={locale} />
      {address ? <input type="hidden" name="address_id" value={address.id} /> : null}
      <h3 className="text-[14px] font-semibold">{labels.title}</h3>

      {state.error ? (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-[12px] text-danger">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {state.message}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={labels.recipient} htmlFor="address-recipient">
          <Input id="address-recipient" name="recipient" defaultValue={address?.recipient} required minLength={2} />
        </Field>
        <Field label={labels.phone} htmlFor="address-phone">
          <Input id="address-phone" name="phone" type="tel" defaultValue={address?.phone} required minLength={6} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={labels.region} htmlFor="address-region">
          <Select
            id="address-region"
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
        <Field label={labels.city} htmlFor="address-city">
          <Select id="address-city" name="city" value={city} onChange={(event) => setCity(event.target.value)} required>
            <option value="">—</option>
            {cities.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label={labels.line1} htmlFor="address-line1">
        <Input id="address-line1" name="line1" defaultValue={address?.line1} required minLength={5} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={labels.line2} htmlFor="address-line2">
          <Input id="address-line2" name="line2" defaultValue={address?.line2 ?? ""} />
        </Field>
        <Field label={labels.postal} htmlFor="address-postal">
          <Input id="address-postal" name="postal_code" defaultValue={address?.postal_code ?? ""} />
        </Field>
      </div>
      <Field label={labels.label} htmlFor="address-label">
        <Input id="address-label" name="label" defaultValue={address?.label ?? ""} maxLength={60} placeholder="—" />
      </Field>

      <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
        <input
          type="checkbox"
          name="is_default"
          value="on"
          defaultChecked={address?.is_default === 1}
          className="h-4 w-4 rounded border-line text-brand"
        />
        {labels.default}
      </label>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? labels.saving : labels.save}
      </Button>
    </form>
  );
}
