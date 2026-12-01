import Link from "next/link";
import { Logo } from "@/components/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getShop } from "@/lib/i18n/shop";
import type { Locale } from "@/lib/i18n/config";

export function SiteFooter({ locale }: { locale: Locale }) {
  const shop = getShop(locale);
  const year = new Date().getFullYear();

  const columns: { title: string; links: { label: string; href: string }[] }[] = [
    {
      title: shop.footer.shop,
      links: [
        { label: shop.footer.allProducts, href: `/${locale}/search` },
        { label: shop.footer.categories, href: `/${locale}/search` },
        { label: shop.footer.deals, href: `/${locale}/search?deals=1` },
        { label: shop.footer.newArrivals, href: `/${locale}/search?sort=newest` },
      ],
    },
    {
      title: shop.common.account,
      links: [
        { label: shop.footer.orders, href: `/${locale}/account?tab=orders` },
        { label: shop.footer.favorites, href: `/${locale}/account?tab=favorites` },
        { label: shop.footer.cart, href: `/${locale}/cart` },
        { label: shop.account.addresses, href: `/${locale}/account?tab=addresses` },
      ],
    },
    {
      title: shop.footer.sell,
      links: [
        { label: shop.footer.becomeSeller, href: `/${locale}/account/seller` },
        { label: shop.footer.sellerDashboard, href: `/${locale}/dashboard` },
        { label: shop.footer.sellerRules, href: `/${locale}/listing-rules` },
        { label: shop.footer.contact, href: `/${locale}/contact` },
      ],
    },
    {
      title: shop.footer.legal,
      links: [
        { label: shop.footer.terms, href: `/${locale}/terms` },
        { label: shop.footer.privacy, href: `/${locale}/privacy` },
        { label: shop.footer.cookies, href: `/${locale}/cookies` },
        { label: shop.footer.faq, href: `/${locale}/faq` },
      ],
    },
  ];

  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container py-12">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo locale={locale} />
            <p className="mt-4 max-w-xs text-[13px] leading-6 text-muted">{shop.footer.tagline}</p>
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {shop.nav.language}
              </p>
              <LocaleSwitcher current={locale} className="mt-2" />
            </div>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="text-[13px] font-semibold text-ink">{column.title}</h2>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-[13px] text-muted transition hover:text-brand">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl bg-canvas p-4 text-[12px] leading-6 text-muted">
          {shop.footer.disclaimer}
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-6 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Bazari. {shop.footer.rights}</p>
          <p className="flex items-center gap-3">
            <span>₾ GEL</span>
            <span aria-hidden="true">·</span>
            <span>Tbilisi, Georgia</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
