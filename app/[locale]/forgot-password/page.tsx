import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);

  return (
    <AuthShell locale={locale} t={t} title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <ForgotPasswordForm locale={locale} t={t} />
    </AuthShell>
  );
}
