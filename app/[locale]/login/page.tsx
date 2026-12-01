import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const resetDone = sp.reset === "1";

  return (
    <AuthShell
      locale={locale}
      t={t}
      title={t.auth.signInTitle}
      subtitle={t.auth.signInSubtitle}
      footer={<p className="text-[11px] leading-5 text-muted">{shop.footer.disclaimer}</p>}
    >
      <LoginForm
        locale={locale}
        t={t}
        next={next}
        resetDone={resetDone}
        rememberLabel={shop.common.remember}
      />
    </AuthShell>
  );
}
