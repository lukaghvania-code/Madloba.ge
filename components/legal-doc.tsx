import { getDictionary } from "@/lib/i18n";
import { getLegalDoc, LEGAL_UPDATED, type LegalKey } from "@/lib/content/legal";
import { formatDate } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";

const TITLES: Record<LegalKey, string> = {
  terms: "terms",
  privacy: "privacy",
  "seller-agreement": "sellerAgreement",
  "listing-rules": "listingRules",
  cookies: "cookies",
  advertising: "advertising",
};

export function LegalDoc({ locale, docKey }: { locale: Locale; docKey: LegalKey }) {
  const t = getDictionary(locale);
  const doc = getLegalDoc(locale, docKey);
  const title = t.legal[TITLES[docKey] as keyof typeof t.legal] as string;

  return (
    <article className="container max-w-3xl py-10 sm:py-14">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">{t.legal.updated} {formatDate(LEGAL_UPDATED, locale)}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-[#fdf3e0] p-3.5 text-[12px] leading-6 text-[#7a5410]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t.legal.draftNotice}</p>
      </div>

      <div className="prose-legal mt-6">
        {doc.sections.map((section) => (
          <section key={section.h}>
            <h2>{section.h}</h2>
            {section.b.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>

      <p className="mt-10 rounded-xl bg-canvas px-4 py-3 text-[11px] leading-5 text-muted">{t.footer.disclaimer}</p>
    </article>
  );
}
