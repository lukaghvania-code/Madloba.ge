import type { Metadata } from "next";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { LegalDoc } from "@/components/legal-doc";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  return { title: getDictionary(locale).legal.sellerAgreement };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = normalizeLocale((await params).locale);
  return <LegalDoc locale={locale} docKey="seller-agreement" />;
}
