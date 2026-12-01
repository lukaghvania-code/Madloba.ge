import type { Metadata } from "next";
import { Mail, MessageSquare, Phone, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale, localePath } from "@/lib/i18n/config";
import { getSetting } from "@/lib/data/settings";
import { ContactForm } from "@/components/contact-form";
import Link from "next/link";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  return { title: t.pages.contactTitle, description: t.pages.contactIntro };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const email = getSetting("contact_email", "hello@bazari.ge");
  const phone = getSetting("contact_phone", "");

  const boxes = [
    { icon: Mail, label: t.pages.contactSupport, value: email },
    { icon: Phone, label: t.common.phone, value: phone },
    { icon: MessageSquare, label: t.footer.forSellers, value: t.nav.becomeSeller },
    { icon: ShieldCheck, label: t.pages.contactLegal, value: t.footer.listingRules },
  ];

  return (
    <div className="container py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t.pages.contactTitle}</h1>
          <p className="mt-3 max-w-md text-[14px] leading-7 text-muted">{t.pages.contactIntro}</p>

          <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
            {boxes.map((box) => (
              <div key={box.label} className="rounded-2xl border border-line bg-surface p-4">
                <box.icon className="h-4 w-4 text-brand" aria-hidden="true" />
                <p className="mt-2 text-[11px] uppercase tracking-wide text-muted">{box.label}</p>
                <p className="mt-0.5 text-[13px] font-medium break-words">{box.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-line bg-canvas p-4 text-[12px] leading-6 text-muted">
            <p className="font-medium text-ink">{t.pages.faqStill}</p>
            <Link href={localePath(locale, "/faq")} className="mt-1 inline-block font-medium text-brand hover:underline">
              {t.pages.faqTitle}
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
          <h2 className="text-lg font-semibold">{t.pages.contactSend}</h2>
          <p className="mt-1 text-[12px] text-muted">{t.auth.registerSubtitle}</p>
          <div className="mt-5">
            <ContactForm locale={locale} t={t} />
          </div>
        </div>
      </div>
    </div>
  );
}
