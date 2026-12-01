import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);

  return (
    <AuthShell
      locale={locale}
      t={t}
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      wide
    >
      <RegisterForm locale={locale} t={t} />
    </AuthShell>
  );
}
