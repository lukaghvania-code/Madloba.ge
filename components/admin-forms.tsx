"use client";

import { useActionState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import {
  saveAdAction,
  saveBannerAction,
  saveCategoryAction,
  saveSettingsAction,
} from "@/app/actions/admin";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const initial: ActionState = { ok: false };

function Feedback({ state, okLabel, errorLabel }: { state: ActionState; okLabel: string; errorLabel: string }) {
  if (state.ok) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">
        <CheckCircle2 className="h-3.5 w-3.5" /> {okLabel}
      </p>
    );
  }
  if (state.error) {
    return <p className="rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-danger">{errorLabel}</p>;
  }
  return null;
}

export type AdminCategory = {
  id: string;
  slug: string;
  parent_id: string | null;
  icon: string | null;
  sort_order: number;
  is_active: number;
  name_ka: string | null;
  name_en: string | null;
  name_ru: string | null;
};

export function CategoryForm({
  locale,
  t,
  categories,
  editing,
}: {
  locale: string;
  t: Dictionary;
  categories: AdminCategory[];
  editing?: AdminCategory | null;
}) {
  const [state, action, pending] = useActionState(saveCategoryAction, initial);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
      <Feedback state={state} okLabel={t.admin.confirmed} errorLabel={t.errors.validation} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t.admin.categoryNameKa} htmlFor="cat-ka">
          <Input id="cat-ka" name="name_ka" defaultValue={editing?.name_ka ?? ""} required />
        </Field>
        <Field label={t.admin.categoryNameEn} htmlFor="cat-en">
          <Input id="cat-en" name="name_en" defaultValue={editing?.name_en ?? ""} required />
        </Field>
        <Field label={t.admin.categoryNameRu} htmlFor="cat-ru">
          <Input id="cat-ru" name="name_ru" defaultValue={editing?.name_ru ?? ""} required />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={t.admin.categorySlug} htmlFor="cat-slug">
          <Input id="cat-slug" name="slug" defaultValue={editing?.slug ?? ""} required pattern="[a-z0-9-]+" />
        </Field>
        <Field label={t.admin.categoryParent} htmlFor="cat-parent">
          <Select id="cat-parent" name="parent_id" defaultValue={editing?.parent_id ?? "none"}>
            <option value="none">—</option>
            {categories
              .filter((category) => !category.parent_id && category.id !== editing?.id)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka ?? category.slug}
                </option>
              ))}
          </Select>
        </Field>
        <Field label={t.admin.categoryIcon} htmlFor="cat-icon">
          <Input id="cat-icon" name="icon" defaultValue={editing?.icon ?? ""} placeholder="tech, sofa, lamp…" />
        </Field>
        <Field label={t.admin.categoryOrder} htmlFor="cat-order">
          <Input id="cat-order" name="sort_order" type="number" min={0} defaultValue={editing?.sort_order ?? 0} />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-[12px]">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={editing ? editing.is_active === 1 : true}
          className="h-4 w-4 rounded border-line text-brand"
        />
        {t.admin.categoryActive}
      </label>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          <Save className="h-3.5 w-3.5" /> {pending ? t.common.loading : t.common.save}
        </Button>
        {editing ? (
          <a href={`/${locale}/admin/categories`} className="flex items-center px-2 text-[12px] text-muted hover:text-ink">
            {t.common.cancel}
          </a>
        ) : null}
      </div>
    </form>
  );
}

export function BannerForm({
  locale,
  t,
  editing,
}: {
  locale: string;
  t: Dictionary;
  editing?: {
    id: string;
    title: string;
    subtitle: string | null;
    cta_label: string | null;
    href: string | null;
    placement: string;
    sort_order: number;
    is_active: number;
  } | null;
}) {
  const [state, action, pending] = useActionState(saveBannerAction, initial);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
      <Feedback state={state} okLabel={t.admin.confirmed} errorLabel={t.errors.validation} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.admin.bannerTitle} htmlFor="b-title">
          <Input id="b-title" name="title" defaultValue={editing?.title ?? ""} required />
        </Field>
        <Field label={t.admin.bannerSubtitle} htmlFor="b-subtitle">
          <Input id="b-subtitle" name="subtitle" defaultValue={editing?.subtitle ?? ""} />
        </Field>
        <Field label={t.admin.bannerCta} htmlFor="b-cta">
          <Input id="b-cta" name="cta_label" defaultValue={editing?.cta_label ?? ""} />
        </Field>
        <Field label={t.admin.bannerHref} htmlFor="b-href">
          <Input id="b-href" name="href" defaultValue={editing?.href ?? ""} placeholder="/ka/search" />
        </Field>
        <Field label={t.admin.bannerPlacement} htmlFor="b-placement">
          <Select id="b-placement" name="placement" defaultValue={editing?.placement ?? "home_hero"}>
            <option value="home_hero">home_hero</option>
            <option value="home_promo">home_promo</option>
            <option value="seller_sidebar">seller_sidebar</option>
          </Select>
        </Field>
        <Field label={t.admin.categoryOrder} htmlFor="b-order">
          <Input id="b-order" name="sort_order" type="number" min={0} defaultValue={editing?.sort_order ?? 0} />
        </Field>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-[12px]">
        <input type="file" name="image" accept="image/*" className="text-[11px]" />
        {t.common.image}
      </label>
      <label className="flex items-center gap-2 text-[12px]">
        <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active === 1 : true} className="h-4 w-4 rounded border-line text-brand" />
        {t.admin.bannerActive}
      </label>
      <Button type="submit" size="sm" disabled={pending}>
        <Save className="h-3.5 w-3.5" /> {t.common.save}
      </Button>
    </form>
  );
}

export function AdForm({
  locale,
  t,
  editing,
}: {
  locale: string;
  t: Dictionary;
  editing?: {
    id: string;
    title: string;
    subtitle: string | null;
    href: string | null;
    placement: string;
    sort_order: number;
    is_active: number;
  } | null;
}) {
  const [state, action, pending] = useActionState(saveAdAction, initial);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
      <Feedback state={state} okLabel={t.admin.confirmed} errorLabel={t.errors.validation} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.admin.adTitle} htmlFor="a-title">
          <Input id="a-title" name="title" defaultValue={editing?.title ?? ""} required />
        </Field>
        <Field label={t.admin.bannerSubtitle} htmlFor="a-subtitle">
          <Input id="a-subtitle" name="subtitle" defaultValue={editing?.subtitle ?? ""} />
        </Field>
        <Field label={t.admin.adLink} htmlFor="a-href">
          <Input id="a-href" name="href" defaultValue={editing?.href ?? ""} placeholder="/ka/become-a-seller" />
        </Field>
        <Field label={t.admin.adPlacement} htmlFor="a-placement">
          <Select id="a-placement" name="placement" defaultValue={editing?.placement ?? "home_mid"}>
            <option value="home_mid">home_mid</option>
            <option value="search_sidebar">search_sidebar</option>
            <option value="footer">footer</option>
          </Select>
        </Field>
        <Field label={t.admin.categoryOrder} htmlFor="a-order">
          <Input id="a-order" name="sort_order" type="number" min={0} defaultValue={editing?.sort_order ?? 0} />
        </Field>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-[12px]">
        <input type="file" name="image" accept="image/*" className="text-[11px]" />
        {t.common.image}
      </label>
      <label className="flex items-center gap-2 text-[12px]">
        <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active === 1 : true} className="h-4 w-4 rounded border-line text-brand" />
        {t.admin.adActive}
      </label>
      <Button type="submit" size="sm" disabled={pending}>
        <Save className="h-3.5 w-3.5" /> {t.common.save}
      </Button>
    </form>
  );
}

export function SettingsForm({
  locale,
  t,
  settings,
}: {
  locale: string;
  t: Dictionary;
  settings: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(saveSettingsAction, initial);

  const toggles: { key: string; label: string }[] = [
    { key: "listings_require_approval", label: t.admin.requireListingApproval },
    { key: "reviews_enabled", label: t.admin.reviewsEnabled },
    { key: "payments_enabled", label: t.admin.paymentsEnabled },
    { key: "demo_mode", label: t.admin.demoMode },
  ];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <Feedback state={state} okLabel={t.admin.settingsSaved} errorLabel={t.errors.generic} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="site_name" htmlFor="s-name">
          <Input id="s-name" name="site_name" defaultValue={settings.site_name} />
        </Field>
        <Field label="contact_email" htmlFor="s-email">
          <Input id="s-email" name="contact_email" type="email" defaultValue={settings.contact_email} />
        </Field>
        <Field label="contact_phone" htmlFor="s-phone">
          <Input id="s-phone" name="contact_phone" defaultValue={settings.contact_phone} />
        </Field>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {toggles.map((toggle) => (
          <label
            key={toggle.key}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[12px]",
            )}
          >
            <span>{toggle.label}</span>
            <input
              type="checkbox"
              name={toggle.key}
              defaultChecked={settings[toggle.key] === "1"}
              className="h-4 w-4 rounded border-line text-brand"
            />
          </label>
        ))}
      </div>

      <p className="rounded-xl bg-canvas px-3 py-2 text-[11px] leading-5 text-muted">{t.admin.settingsSubtitle}</p>

      <Button type="submit" size="sm" disabled={pending}>
        <Save className="h-3.5 w-3.5" /> {t.admin.settingsTitle}
      </Button>
    </form>
  );
}
