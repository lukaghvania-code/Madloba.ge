"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/data/commerce";
import { normalizeLocale } from "@/lib/i18n/config";

export async function markNotificationReadAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const id = String(formData.get("notification_id") ?? "");
  if (id) markNotificationRead(user.id, id);
  revalidatePath(`/${locale}/account`);
  redirect(String(formData.get("next") ?? `/${locale}/account?tab=notifications`));
}

export async function markAllNotificationsReadAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  markAllNotificationsRead(user.id);
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account?tab=notifications`);
}
