import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";

  return (
    <AuthShell locale={locale} t={t} title={t.auth.chooseNewPassword} subtitle={t.auth.resetSubtitle}>
      {token ? (
        <ResetPasswordForm locale={locale} t={t} token={token} />
      ) : (
        <div className="space-y-3 text-[13px] text-muted">
          <p>{t.errors.notFound}</p>
          <Link href={`/${locale}/forgot-password`} className="font-medium text-brand hover:underline">
            {t.auth.forgotPassword}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
