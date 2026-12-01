"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteAddress,
  insertAddress,
  setDefaultAddress,
  updateAddress,
} from "@/lib/data/commerce";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import { addressSchema, fieldErrors, type ActionState } from "@/lib/validation";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

export async function saveAddressAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const shop = getShop(locale);
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: shop.common.forbidden };

  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: shop.checkout.required, fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;
  const input = {
    label: data.label ?? null,
    recipient: data.recipient,
    phone: data.phone,
    region: data.region,
    city: data.city,
    line1: data.line1,
    line2: data.line2 ?? null,
    postal_code: data.postal_code ?? null,
    is_default: data.is_default === "on" || data.is_default === "1",
  };

  if (data.address_id) {
    if (!updateAddress(user.id, data.address_id, input)) {
      return { ok: false, error: shop.common.notFound };
    }
  } else {
    insertAddress(user.id, input);
  }

  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/checkout`);
  return { ok: true, message: shop.account.addressSaved };
}

export async function deleteAddressAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const id = String(formData.get("address_id") ?? "");
  if (id) deleteAddress(user.id, id);
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account?tab=addresses`);
}

export async function setDefaultAddressAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const id = String(formData.get("address_id") ?? "");
  if (id) setDefaultAddress(user.id, id);
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account?tab=addresses`);
}
