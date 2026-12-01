"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ImagePlus, Plus, Save, Send, Trash2, X } from "lucide-react";
import { createListingAction, updateListingAction } from "@/app/actions/seller";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { AVAILABILITY, ITEM_CONDITIONS, LISTING_TYPES, MAX_LISTING_IMAGES } from "@/lib/constants";
import { REGIONS } from "@/lib/locations";
import type { CategoryNode } from "@/lib/data/catalog";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";
import type { ShopStrings } from "@/lib/i18n/shop";
import { cn } from "@/lib/utils";

const initial: ActionState = { ok: false };

export type EditableListing = {
  id: string;
  title: string;
  description: string;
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
  translations: Record<string, { title?: string; description?: string }>;
  attributes: { name: string; value: string }[];
  images: { image_id: string }[];
  status: string;
};

function flattenCategories(categories: CategoryNode[]) {
  return categories;
}

export function SellerListingForm({
  locale,
  t,
  shop,
  categories,
  listing,
}: {
  locale: string;
  t: Dictionary;
  shop: ShopStrings;
  categories: CategoryNode[];
  listing?: EditableListing;
}) {
  const isEdit = Boolean(listing);
  const [state, action, pending] = useActionState(
    isEdit ? updateListingAction : createListingAction,
    initial,
  );

  const [attributes, setAttributes] = useState<{ name: string; value: string }[]>(
    listing?.attributes?.length ? listing.attributes : [{ name: "", value: "" }],
  );
  const [region, setRegion] = useState(listing?.region ?? "");
  const [previews, setPreviews] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);

  const cityOptions = REGIONS.find((r) => r.slug === region)?.cities ?? [];
  const groups = flattenCategories(categories);
  const remainingImages =
    (listing?.images.length ?? 0) - removed.length + previews.length;
  const slots = Math.max(0, MAX_LISTING_IMAGES - remainingImages);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      {listing ? <input type="hidden" name="listing_id" value={listing.id} /> : null}
      <input type="hidden" name="attributes" value={JSON.stringify(attributes)} />

      {state.error ? (
        <p className="rounded-xl bg-[#fdecea] px-3 py-2.5 text-[12px] text-danger">{state.error}</p>
      ) : null}

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.sellerDash.listingTitle}</h2>
        <Field label={t.sellerDash.listingTitle} htmlFor="l-title">
          <Input id="l-title" name="title" defaultValue={listing?.title} required minLength={4} maxLength={150} />
        </Field>
        <Field label={t.sellerDash.listingDescription} htmlFor="l-description">
          <Textarea
            id="l-description"
            name="description"
            defaultValue={listing?.description}
            required
            minLength={20}
            maxLength={6000}
            rows={7}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.listingCategory} htmlFor="l-category">
            <Select id="l-category" name="category_id" defaultValue={listing?.category_id ?? ""} required>
              <option value="" disabled>
                —
              </option>
              {groups.map((group) =>
                group.children.length ? (
                  <optgroup key={group.id} label={group.name}>
                    <option value={group.id}>{group.name}</option>
                    {group.children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.name}
                      </option>
                    ))}
                  </optgroup>
                ) : (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ),
              )}
            </Select>
          </Field>
          <Field label={t.sellerDash.listingType} htmlFor="l-type">
            <Select id="l-type" name="listing_type" defaultValue={listing?.listing_type ?? "product"}>
              {LISTING_TYPES.map((type) => (
                <option key={type} value={type}>
                  {(t.types as Record<string, string>)[type]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.common.price}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={shop.seller.price} htmlFor="l-price">
            <Input id="l-price" name="price" type="number" min={0} step="0.01" required defaultValue={listing?.price ?? ""} />
          </Field>
          <Field label={shop.seller.comparePrice} hint={shop.seller.comparePriceHint} htmlFor="l-compare">
            <Input id="l-compare" name="compare_at_price" type="number" min={0} step="0.01" defaultValue={listing?.compare_at_price ?? ""} />
          </Field>
          <Field label={shop.seller.stock} hint={shop.seller.stockHint} htmlFor="l-stock">
            <Input
              id="l-stock"
              name="stock_quantity"
              type="number"
              min={0}
              step="1"
              required
              defaultValue={listing?.stock_quantity ?? 10}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.sellerDash.listingPriceMax} htmlFor="l-price-max">
            <Input id="l-price-max" name="price_max" type="number" min={0} step="1" defaultValue={listing?.price_max ?? ""} />
          </Field>
          <Field label={shop.seller.sku} htmlFor="l-sku">
            <Input id="l-sku" name="sku" maxLength={60} defaultValue={listing?.sku ?? ""} />
          </Field>
          <Field label={t.sellerDash.listingPriceNote} hint={t.sellerDash.listingPriceNoteHint} htmlFor="l-price-note">
            <Input id="l-price-note" name="price_note" maxLength={80} defaultValue={listing?.price_note ?? ""} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.sellerDash.listingAvailability} htmlFor="l-availability">
            <Select id="l-availability" name="availability" defaultValue={listing?.availability ?? "in_stock"}>
              {AVAILABILITY.map((value) => (
                <option key={value} value={value}>
                  {(t.availability as Record<string, string>)[value]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.sellerDash.listingCondition} htmlFor="l-condition">
            <Select id="l-condition" name="item_condition" defaultValue={listing?.item_condition ?? ""}>
              <option value="">—</option>
              {ITEM_CONDITIONS.map((value) => (
                <option key={value} value={value}>
                  {(t.conditions as Record<string, string>)[value]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.sellerDash.listingBrand} htmlFor="l-brand">
            <Input id="l-brand" name="brand" maxLength={80} defaultValue={listing?.brand ?? ""} />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.common.location}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.sellerDash.listingRegion} htmlFor="l-region">
            <Select
              id="l-region"
              name="region"
              value={region}
              onChange={(event) => setRegion(event.target.value)}
            >
              <option value="">—</option>
              {REGIONS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.names[locale as "ka" | "en" | "ru"] ?? item.names.en}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.sellerDash.listingCity} htmlFor="l-city">
            <Select id="l-city" name="city" defaultValue={listing?.city ?? ""} key={region}>
              <option value="">—</option>
              {cityOptions.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.names[locale as "ka" | "en" | "ru"] ?? city.names.en}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">{t.sellerDash.listingImages}</h2>
          <span className="text-[11px] text-muted">
            {remainingImages}/{MAX_LISTING_IMAGES}
          </span>
        </div>
        <p className="text-[11px] text-muted">{t.sellerDash.listingImagesHint}</p>

        {listing?.images.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {listing.images
              .filter((image) => !removed.includes(image.image_id))
              .map((image) => (
                <div key={image.image_id} className="group relative overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/images/${image.image_id}`} alt="" className="aspect-square w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setRemoved((prev) => [...prev, image.image_id])}
                    className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white"
                    aria-label={t.common.remove}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
          </div>
        ) : null}
        {removed.map((imageId) => (
          <input key={imageId} type="hidden" name="remove_image" value={imageId} />
        ))}
        {previews.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {previews.map((src, index) => (
              <div key={src} className="relative overflow-hidden rounded-xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-square w-full object-cover" />
                <span className="absolute left-1 top-1 rounded bg-ink/60 px-1.5 text-[10px] text-white">{index + 1}</span>
              </div>
            ))}
          </div>
        ) : null}

        {slots > 0 ? (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas px-4 py-6 text-[12px] text-muted transition hover:border-brand/30 hover:text-brand">
            <ImagePlus className="h-4 w-4" />
            {t.common.upload}
            <input
              type="file"
              name="images"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []).slice(0, slots);
                setPreviews(files.map((file) => URL.createObjectURL(file)));
              }}
            />
          </label>
        ) : null}
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold">{t.sellerDash.listingAttributes}</h2>
        <div className="space-y-2">
          {attributes.map((attribute, index) => (
            <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <Input
                value={attribute.name}
                onChange={(event) =>
                  setAttributes((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)),
                  )
                }
                placeholder={t.sellerDash.attributeName}
                maxLength={60}
              />
              <Input
                value={attribute.value}
                onChange={(event) =>
                  setAttributes((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)),
                  )
                }
                placeholder={t.sellerDash.attributeValue}
                maxLength={120}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setAttributes((prev) => prev.filter((_, i) => i !== index))}
                aria-label={t.common.remove}
              >
                <Trash2 className="h-4 w-4 text-muted" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAttributes((prev) => [...prev, { name: "", value: "" }])}
        >
          <Plus className="h-3.5 w-3.5" /> {t.sellerDash.addAttribute}
        </Button>
      </section>

      <details className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <summary className="cursor-pointer list-none text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
          {t.sellerDash.translations}
        </summary>
        <p className="mt-1 text-[11px] text-muted">{t.sellerDash.translationsHint}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{t.common.language}: English</Label>
            <Input name="title_en" defaultValue={listing?.translations.en?.title ?? ""} maxLength={150} placeholder={t.sellerDash.enTitle} />
            <Textarea name="description_en" defaultValue={listing?.translations.en?.description ?? ""} rows={4} maxLength={6000} placeholder={t.sellerDash.enDescription} />
          </div>
          <div className="space-y-2">
            <Label>{t.common.language}: Русский</Label>
            <Input name="title_ru" defaultValue={listing?.translations.ru?.title ?? ""} maxLength={150} placeholder={t.sellerDash.ruTitle} />
            <Textarea name="description_ru" defaultValue={listing?.translations.ru?.description ?? ""} rows={4} maxLength={6000} placeholder={t.sellerDash.ruDescription} />
          </div>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" name="status" value="pending" disabled={pending}>
          <Send className="h-4 w-4" />
          {pending ? t.common.loading : isEdit ? t.sellerDash.updateListing : t.sellerDash.submitReview}
        </Button>
        <Button type="submit" name="status" value="draft" variant="outline" disabled={pending}>
          <Save className="h-4 w-4" /> {t.sellerDash.saveDraft}
        </Button>
        <Link href={`/${locale}/dashboard/listings`} className={cn(buttonVariants({ variant: "ghost" }), "ml-auto")}>
          {t.sellerDash.cancel}
        </Link>
      </div>
    </form>
  );
}
