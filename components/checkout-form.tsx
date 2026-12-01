"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, MapPin, Store, Truck } from "lucide-react";
import { placeOrderAction } from "@/app/actions/checkout";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import { cn, formatPrice } from "@/lib/utils";

const initial: ActionState = { ok: false };

export type CheckoutAddress = {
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

export type CheckoutGroup = {
  seller_id: string;
  business_name: string;
  lines: { id: string; title: string; quantity: number; unit_price: number | null; image_id: string | null }[];
  subtotal: number;
  shipping_fee: number;
};

export type CheckoutPaymentOption = {
  id: string;
  label: string;
  hint: string;
  isTest: boolean;
};

export type CheckoutRegion = {
  slug: string;
  name: string;
  cities: { slug: string; name: string }[];
};

export function CheckoutForm({
  locale,
  labels,
  addresses,
  defaults,
  groups,
  subtotal,
  deliveryTotal,
  regions,
  payments,
  bankDetails,
}: {
  locale: string;
  labels: {
    contactTitle: string;
    fullName: string;
    email: string;
    phone: string;
    addressTitle: string;
    savedAddress: string;
    newAddress: string;
    addressLabel: string;
    recipient: string;
    region: string;
    city: string;
    line1: string;
    line2: string;
    postal: string;
    saveAddress: string;
    deliveryTitle: string;
    delivery: string;
    deliveryHint: string;
    pickup: string;
    pickupHint: string;
    paymentTitle: string;
    bankDetails: string;
    testModeNotice: string;
    summaryTitle: string;
    items: string;
    deliveryFee: string;
    total: string;
    note: string;
    notePlaceholder: string;
    placeOrder: string;
    placing: string;
    terms: string;
    required: string;
    free: string;
    noAddress: string;
  };
  addresses: CheckoutAddress[];
  defaults: { name: string; email: string; phone: string };
  groups: CheckoutGroup[];
  subtotal: number;
  deliveryTotal: number;
  regions: CheckoutRegion[];
  payments: CheckoutPaymentOption[];
  bankDetails: { iban: string; bank: string | null; recipient: string | null } | null;
}) {
  const [state, action, pending] = useActionState(placeOrderAction, initial);
  const fallbackAddress = addresses.find((address) => address.is_default === 1) ?? addresses[0];
  const [addressMode, setAddressMode] = useState<string>(fallbackAddress?.id ?? "new");
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState(payments[0]?.id ?? "cod");
  const initialRegion = fallbackAddress?.region ?? "tbilisi";
  const [region, setRegion] = useState(initialRegion);
  const [city, setCity] = useState(fallbackAddress?.city ?? "");
  const cities = regions.find((item) => item.slug === region)?.cities ?? [];
  const selectedPayment = payments.find((option) => option.id === paymentMethod);
  const shipping = deliveryMethod === "pickup" ? 0 : deliveryTotal;
  const total = subtotal + shipping;

  return (
    <form action={action} className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
      <input type="hidden" name="locale" value={locale} />

      <div className="space-y-4">
        {state.error ? (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
          </p>
        ) : null}

        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-[14px] font-semibold">{labels.contactTitle}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label={labels.fullName} htmlFor="checkout-name">
              <Input id="checkout-name" name="full_name" defaultValue={defaults.name} required minLength={2} autoComplete="name" />
            </Field>
            <Field label={labels.phone} htmlFor="checkout-phone">
              <Input id="checkout-phone" name="phone" type="tel" defaultValue={defaults.phone} required minLength={6} autoComplete="tel" />
            </Field>
          </div>
          <div className="mt-3">
            <Field label={labels.email} htmlFor="checkout-email">
              <Input id="checkout-email" name="email" type="email" defaultValue={defaults.email} required autoComplete="email" />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-[14px] font-semibold">{labels.deliveryTitle}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(
              [
                { id: "delivery", icon: Truck, label: labels.delivery, hint: labels.deliveryHint },
                { id: "pickup", icon: Store, label: labels.pickup, hint: labels.pickupHint },
              ] as const
            ).map((option) => (
              <label
                key={option.id}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                  deliveryMethod === option.id
                    ? "border-brand bg-brand-soft/60 ring-1 ring-brand/20"
                    : "border-line bg-canvas hover:border-brand/30",
                )}
              >
                <input
                  type="radio"
                  name="delivery_method"
                  value={option.id}
                  checked={deliveryMethod === option.id}
                  onChange={() => setDeliveryMethod(option.id)}
                  className="mt-1 h-4 w-4 text-brand"
                />
                <span>
                  <span className="flex items-center gap-1.5 text-[13px] font-medium">
                    <option.icon className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-muted">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {deliveryMethod === "delivery" ? (
          <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
              {labels.addressTitle}
            </h2>

            {addresses.length ? (
              <div className="mt-3 space-y-2">
                {addresses.map((address) => (
                  <label
                    key={address.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                      addressMode === address.id
                        ? "border-brand bg-brand-soft/60 ring-1 ring-brand/20"
                        : "border-line bg-canvas hover:border-brand/30",
                    )}
                  >
                    <input
                      type="radio"
                      name="saved_address"
                      value={address.id}
                      checked={addressMode === address.id}
                      onChange={() => setAddressMode(address.id)}
                      className="mt-1 h-4 w-4 text-brand"
                    />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                        {address.label || labels.savedAddress}
                        {address.is_default ? (
                          <span className="rounded-full bg-brand/10 px-1.5 text-[10px] text-brand">✓</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-4 text-muted">
                        {address.recipient} · {address.phone}
                      </span>
                      <span className="block text-[11px] leading-4 text-muted">
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ""}, {address.city}
                      </span>
                    </span>
                  </label>
                ))}
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-[13px] transition",
                    addressMode === "new"
                      ? "border-brand bg-brand-soft/60 ring-1 ring-brand/20"
                      : "border-line bg-canvas hover:border-brand/30",
                  )}
                >
                  <input
                    type="radio"
                    name="saved_address"
                    value="new"
                    checked={addressMode === "new"}
                    onChange={() => setAddressMode("new")}
                    className="h-4 w-4 text-brand"
                  />
                  {labels.newAddress}
                </label>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-muted">{labels.noAddress}</p>
            )}

            {addressMode === "new" ? (
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={labels.recipient} htmlFor="checkout-recipient">
                    <Input id="checkout-recipient" name="recipient" defaultValue={defaults.name} required minLength={2} />
                  </Field>
                  <Field label={labels.addressLabel} htmlFor="checkout-label">
                    <Input id="checkout-label" name="address_label" maxLength={60} placeholder="—" />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={labels.region} htmlFor="checkout-region">
                    <Select
                      id="checkout-region"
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
                  <Field label={labels.city} htmlFor="checkout-city">
                    <Select
                      id="checkout-city"
                      name="city"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      required
                    >
                      <option value="">—</option>
                      {cities.map((item) => (
                        <option key={item.slug} value={item.slug}>
                          {item.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label={labels.line1} htmlFor="checkout-line1">
                  <Input id="checkout-line1" name="line1" required minLength={5} maxLength={200} autoComplete="street-address" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={labels.line2} htmlFor="checkout-line2">
                    <Input id="checkout-line2" name="line2" maxLength={120} />
                  </Field>
                  <Field label={labels.postal} htmlFor="checkout-postal">
                    <Input id="checkout-postal" name="postal_code" maxLength={20} autoComplete="postal-code" />
                  </Field>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
                  <input type="checkbox" name="save_address" value="on" defaultChecked className="h-4 w-4 rounded border-line text-brand" />
                  {labels.saveAddress}
                </label>
              </div>
            ) : (
              <input type="hidden" name="address_id" value={addressMode} />
            )}
          </section>
        ) : null}

        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-[14px] font-semibold">{labels.paymentTitle}</h2>
          <div className="mt-3 space-y-2">
            {payments.map((option) => (
              <label
                key={option.id}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                  paymentMethod === option.id
                    ? "border-brand bg-brand-soft/60 ring-1 ring-brand/20"
                    : "border-line bg-canvas hover:border-brand/30",
                )}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value={option.id}
                  checked={paymentMethod === option.id}
                  onChange={() => setPaymentMethod(option.id)}
                  className="mt-1 h-4 w-4 text-brand"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium">
                    {option.label}
                    {option.isTest ? (
                      <span className="rounded-full bg-accent-soft px-1.5 text-[10px] font-semibold text-accent">
                        TEST
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-muted">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>

          {selectedPayment?.isTest ? (
            <p className="mt-3 rounded-lg bg-accent-soft px-2.5 py-2 text-[11px] leading-4 text-accent">
              {labels.testModeNotice}
            </p>
          ) : null}

          {selectedPayment?.id === "bank_transfer" && bankDetails ? (
            <div className="mt-3 rounded-lg border border-line bg-canvas p-3 text-[11px] leading-5 text-muted">
              <p className="font-semibold text-ink">{labels.bankDetails}</p>
              <p>IBAN: {bankDetails.iban}</p>
              {bankDetails.bank ? <p>{bankDetails.bank}</p> : null}
              {bankDetails.recipient ? <p>{bankDetails.recipient}</p> : null}
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <Label htmlFor="checkout-note">{labels.note}</Label>
          <Textarea id="checkout-note" name="note" rows={3} maxLength={1000} placeholder={labels.notePlaceholder} className="mt-1.5" />
        </section>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-40">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-[14px] font-semibold">{labels.summaryTitle}</h2>
          <div className="mt-3 space-y-3">
            {groups.map((group) => (
              <div key={group.seller_id} className="rounded-xl border border-line bg-canvas/60 p-2.5">
                <p className="text-[11px] font-medium text-muted">
                  {labels.items} · {group.business_name}
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {group.lines.map((line) => (
                    <li key={line.id} className="flex items-center gap-2 text-[12px]">
                      <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-surface">
                        {line.image_id ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/api/images/${line.image_id}`} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{line.title}</span>
                      <span className="shrink-0 text-muted">×{line.quantity}</span>
                      <span className="shrink-0 tabular-nums">
                        {formatPrice((line.unit_price ?? 0) * line.quantity, "GEL", locale)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-1.5 flex items-center justify-between border-t border-line pt-1 text-[11px] text-muted">
                  <span>{labels.deliveryFee}</span>
                  <span>{group.shipping_fee === 0 ? labels.free : formatPrice(group.shipping_fee, "GEL", locale)}</span>
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-4 space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <dt className="text-muted">{labels.items}</dt>
              <dd className="tabular-nums">{formatPrice(subtotal, "GEL", locale)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">{labels.deliveryFee}</dt>
              <dd className="tabular-nums">
                {shipping === 0 ? <span className="font-medium text-success">{labels.free}</span> : formatPrice(shipping, "GEL", locale)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-2 text-[16px] font-semibold">
              <dt>{labels.total}</dt>
              <dd className="tabular-nums">{formatPrice(total, "GEL", locale)}</dd>
            </div>
          </dl>

          <Button type="submit" size="md" disabled={pending} className="mt-4 w-full">
            {pending ? labels.placing : labels.placeOrder}
          </Button>
          <p className="mt-2 text-[11px] leading-4 text-muted">{labels.terms}</p>
        </div>

        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-4 text-muted">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
          {labels.terms}
        </p>
      </aside>
    </form>
  );
}
