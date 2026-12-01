import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data/settings";
import { SettingsForm } from "@/components/admin-forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const settings = getSettings();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.settingsTitle}</h2>
        <p className="text-[12px] text-muted">{t.admin.settingsSubtitle}</p>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <SettingsForm locale={locale} t={t} settings={settings} />
      </section>

      <section className="rounded-2xl border border-line bg-canvas p-4">
        <h3 className="text-[13px] font-semibold">{t.admin.paymentsEnabled}</h3>
        <p className="mt-1 text-[12px] leading-6 text-muted">{t.legal.advertising}</p>
      </section>
    </div>
  );
}
