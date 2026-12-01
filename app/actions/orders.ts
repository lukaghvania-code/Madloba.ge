"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser, getSellerForUser, requireAdmin, logAdminAction } from "@/lib/auth";
import { cancelBuyerOrder, updateSellerOrderStatus, markPaymentStatus } from "@/lib/data/commerce";
import { get } from "@/lib/db";
import { normalizeLocale } from "@/lib/i18n/config";
import { cancelOrderSchema, orderStatusSchema } from "@/lib/validation";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

export async function updateSellerOrderAction(formData: FormData) {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/dashboard/orders`)}`);
  const seller = getSellerForUser(user.id);
  if (!seller) redirect(`/${locale}/account/seller`);

  const parsed = orderStatusSchema.safeParse(raw);
  if (!parsed.success) {
    redirect(`/${locale}/dashboard/orders/${raw.seller_order_id}?error=transition`);
  }

  const result = updateSellerOrderStatus({
    sellerId: seller.id,
    sellerOrderId: parsed.data.seller_order_id,
    next: parsed.data.next,
    note: parsed.data.note ?? null,
    actorId: user.id,
    actorRole: "seller",
  });

  revalidatePath(`/${locale}/dashboard`);
  revalidatePath(`/${locale}/dashboard/orders`);
  revalidatePath(`/${locale}/account/orders`);
  redirect(
    `/${locale}/dashboard/orders/${parsed.data.seller_order_id}?${result.ok ? "updated=1" : "error=transition"}`,
  );
}

export async function cancelOrderAction(formData: FormData) {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/account`)}`);

  const parsed = cancelOrderSchema.safeParse(raw);
  if (!parsed.success) redirect(`/${locale}/account/orders/${raw.order_id}?error=cancel`);

  const result = cancelBuyerOrder({
    buyerId: user.id,
    orderId: parsed.data.order_id,
    reason: parsed.data.reason ?? null,
  });

  revalidatePath(`/${locale}/account/orders`);
  revalidatePath(`/${locale}/dashboard/orders`);
  redirect(
    `/${locale}/account/orders/${parsed.data.order_id}?${result.ok ? "cancelled=1" : "error=cancel"}`,
  );
}

export async function updatePaymentAction(formData: FormData) {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const admin = await requireAdmin(locale);
  const paymentId = String(raw.payment_id ?? "");
  const status = raw.status === "refunded" ? "refunded" : "succeeded";
  const payment = get<{ order_id: string }>(`SELECT order_id FROM payments WHERE id = ?`, paymentId);
  if (!payment) redirect(`/${locale}/admin/payments?error=1`);

  const result = markPaymentStatus({
    paymentId,
    status,
    actorId: admin.id,
    actorEmail: admin.email,
  });

  logAdminAction({
    actorId: admin.id,
    actorEmail: admin.email,
    action: `payment_${status}`,
    entityType: "payment",
    entityId: paymentId,
    meta: { order_id: payment.order_id },
  });

  revalidatePath(`/${locale}/admin/payments`);
  revalidatePath(`/${locale}/admin/orders`);
  redirect(`/${locale}/admin/payments?${result.ok ? "updated=1" : "error=1"}`);
}
