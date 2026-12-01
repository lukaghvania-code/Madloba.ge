"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { CategoryIcon } from "@/components/icons";
import { logoutAction } from "@/app/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn, initials } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";

export type NavCategory = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  count: number;
  children: NavCategory[];
};

export type HeaderLabels = {
  searchPlaceholder: string;
  search: string;
  categories: string;
  browseAll: string;
  login: string;
  register: string;
  account: string;
  myOrders: string;
  sellerDashboard: string;
  admin: string;
  logout: string;
  menu: string;
  close: string;
  favorites: string;
  cart: string;
  sell: string;
  help: string;
  deals: string;
  language: string;
  themeLight: string;
  themeDark: string;
  freeDelivery: string;
};

export type HeaderUser = {
  name: string;
  role: string;
  hasSeller: boolean;
};

export function HeaderBar({
  locale,
  categories,
  labels,
  user,
  cartCount,
}: {
  locale: Locale;
  categories: NavCategory[];
  labels: HeaderLabels;
  user: HeaderUser | null;
  cartCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const q = String(data.get("q") ?? "").trim();
    router.push(`/${locale}/search${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  }

  const topCategories = categories.slice(0, 7);
  const accountHref = user
    ? user.role === "admin"
      ? `/${locale}/admin`
      : `/${locale}/account`
    : `/${locale}/login`;
  const sellerHref = user?.hasSeller
    ? `/${locale}/dashboard`
    : user
      ? `/${locale}/account/seller`
      : `/${locale}/login?next=${encodeURIComponent(`/${locale}/account/seller`)}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="border-b border-line/60 bg-brand-soft/60">
        <div className="container flex h-8 items-center justify-between gap-3 text-[11px] text-brand">
          <p className="truncate font-medium">{labels.freeDelivery}</p>
          <div className="flex items-center gap-4">
            <Link href={`/${locale}/contact`} className="hidden hover:text-brand-dark sm:inline">
              {labels.help}
            </Link>
            <LocaleSwitcher current={locale} />
          </div>
        </div>
      </div>

      <div className="container flex h-16 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink hover:bg-brand-soft lg:hidden"
          aria-label={labels.menu}
        >
          <Menu className="h-5 w-5" />
        </button>

        <Logo locale={locale} className="shrink-0" />

        <form onSubmit={submitSearch} role="search" className="ml-1 hidden flex-1 items-center sm:flex">
          <div className="flex h-11 w-full items-center gap-2 rounded-full border border-line bg-canvas px-2 transition focus-within:border-brand/40 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brand/10">
            <Search className="ml-2 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              name="q"
              type="search"
              placeholder={labels.searchPlaceholder}
              aria-label={labels.search}
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/80"
            />
            <button
              type="submit"
              className="h-8 shrink-0 rounded-full bg-brand px-4 text-[13px] font-medium text-white transition hover:bg-brand-dark"
            >
              {labels.search}
            </button>
          </div>
        </form>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <ThemeToggle
            labels={{ light: labels.themeLight, dark: labels.themeDark }}
            className="hidden sm:grid"
          />
          <Link
            href={
              user
                ? `/${locale}/account?tab=favorites`
                : `/${locale}/login?next=${encodeURIComponent(`/${locale}/account?tab=favorites`)}`
            }
            className="hidden h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-brand-soft hover:text-brand sm:grid"
            aria-label={labels.favorites}
            title={labels.favorites}
          >
            <Heart className="h-[18px] w-[18px]" />
          </Link>

          <Link
            href={`/${locale}/cart`}
            className="relative grid h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-brand-soft hover:text-brand"
            aria-label={labels.cart}
            title={labels.cart}
          >
            <ShoppingCart className="h-[19px] w-[19px]" />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line px-1.5 py-1 text-[13px] font-medium transition hover:border-brand/30 hover:bg-brand-soft sm:px-2 [&::-webkit-details-marker]:hidden">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">{user.name.split(" ")[0]}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:block" />
              </summary>
              <div className="absolute right-0 top-[calc(100%+8px)] w-60 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift">
                <Link href={`/${locale}/account`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas">
                  <User className="h-4 w-4 text-muted" /> {labels.account}
                </Link>
                <Link href={`/${locale}/account?tab=orders`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas">
                  <Package className="h-4 w-4 text-muted" /> {labels.myOrders}
                </Link>
                {user.hasSeller ? (
                  <Link href={`/${locale}/dashboard`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas">
                    <LayoutDashboard className="h-4 w-4 text-muted" /> {labels.sellerDashboard}
                  </Link>
                ) : (
                  <Link href={`/${locale}/account/seller`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas">
                    <Store className="h-4 w-4 text-muted" /> {labels.sell}
                  </Link>
                )}
                {user.role === "admin" ? (
                  <Link href={`/${locale}/admin`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas">
                    <ShieldCheck className="h-4 w-4 text-muted" /> {labels.admin}
                  </Link>
                ) : null}
                <form action={logoutAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
                  >
                    <LogOut className="h-4 w-4" /> {labels.logout}
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <div className="flex items-center gap-1">
              <Link
                href={`/${locale}/login`}
                className="rounded-full px-2.5 py-2 text-[13px] font-medium text-ink/80 transition hover:bg-brand-soft hover:text-brand"
              >
                {labels.login}
              </Link>
              <Link
                href={`/${locale}/register`}
                className={cn(buttonVariants({ variant: "primary", size: "sm" }), "hidden h-9 px-3.5 sm:inline-flex")}
              >
                {labels.register}
              </Link>
            </div>
          )}

          <Link
            href={sellerHref}
            className={cn(buttonVariants({ variant: "accent", size: "sm" }), "ml-1 hidden h-9 px-3.5 xl:inline-flex")}
          >
            {labels.sell}
          </Link>
        </div>
      </div>

      <div className="container flex h-16 items-center sm:hidden">
        <form onSubmit={submitSearch} role="search" className="flex h-10 w-full items-center gap-2 rounded-full border border-line bg-canvas px-3">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            name="q"
            type="search"
            placeholder={labels.searchPlaceholder}
            aria-label={labels.search}
            className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none"
          />
        </form>
      </div>

      <div className="container flex h-11 items-center gap-1 overflow-x-auto border-t border-line/70 no-scrollbar lg:h-12">
        <button
          type="button"
          onClick={() => setMegaOpen((v) => !v)}
          aria-expanded={megaOpen}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition",
            megaOpen ? "bg-brand text-white" : "text-ink hover:bg-brand-soft",
          )}
        >
          <Menu className="h-3.5 w-3.5" /> {labels.categories}
        </button>
        <span className="mx-1 h-4 w-px shrink-0 bg-line" aria-hidden="true" />
        {topCategories.map((category) => (
          <Link
            key={category.id}
            href={`/${locale}/c/${category.slug}`}
            className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-ink/80 transition hover:bg-brand-soft hover:text-brand"
          >
            <CategoryIcon name={category.icon} className="h-3.5 w-3.5" />
            {category.name}
          </Link>
        ))}
        <Link
          href={`/${locale}/search?deals=1`}
          className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-medium text-accent transition hover:bg-accent-soft"
        >
          {labels.deals}
        </Link>
        <Link
          href={`/${locale}/search`}
          className="ml-auto hidden shrink-0 items-center gap-1 text-[12px] font-medium text-brand hover:underline sm:flex"
        >
          {labels.browseAll}
        </Link>
      </div>

      {megaOpen ? (
        <div className="absolute inset-x-0 top-full hidden border-b border-line bg-surface shadow-lift lg:block">
          <div ref={panelRef} className="container grid gap-x-8 gap-y-6 py-7 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <div key={category.id}>
                <Link
                  href={`/${locale}/c/${category.slug}`}
                  className="flex items-center gap-2 text-[13px] font-semibold text-brand hover:text-brand-dark"
                >
                  <CategoryIcon name={category.icon} className="h-4 w-4" />
                  {category.name}
                </Link>
                {category.children.length ? (
                  <ul className="mt-2 space-y-1.5">
                    {category.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={`/${locale}/c/${child.slug}`}
                          className="text-[13px] text-muted transition hover:text-ink"
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "fixed inset-0 z-50 bg-ink/40 transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setMobileOpen(false)}
        aria-hidden={!mobileOpen}
      />
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[88%] max-w-sm flex-col bg-surface shadow-lift transition-transform lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        role="dialog"
        aria-modal="true"
        aria-label={labels.menu}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <Logo locale={locale} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-brand-soft"
            aria-label={labels.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3 py-2">
            <span className="text-[12px] text-muted">{labels.language}</span>
            <ThemeToggle labels={{ light: labels.themeLight, dark: labels.themeDark }} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href={`/${locale}/cart`} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
              <ShoppingCart className="h-4 w-4" /> {labels.cart}
              {cartCount > 0 ? <span className="text-accent">{cartCount}</span> : null}
            </Link>
            <Link href={`/${locale}/account?tab=orders`} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
              <Package className="h-4 w-4" /> {labels.myOrders}
            </Link>
          </div>

          <nav className="mt-4 space-y-1 text-sm">
            <Link href={`/${locale}/search?deals=1`} className="block rounded-lg px-3 py-2.5 font-medium hover:bg-canvas">
              {labels.deals}
            </Link>
            <Link href={`/${locale}/search`} className="block rounded-lg px-3 py-2.5 hover:bg-canvas">
              {labels.browseAll}
            </Link>
            <Link href={sellerHref} className="block rounded-lg px-3 py-2.5 hover:bg-canvas">
              {labels.sell}
            </Link>
            <Link href={`/${locale}/contact`} className="block rounded-lg px-3 py-2.5 hover:bg-canvas">
              {labels.help}
            </Link>
          </nav>

          <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {labels.categories}
          </p>
          <div className="mt-2 space-y-0.5">
            {categories.map((category) => (
              <details key={category.id} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2.5 text-sm hover:bg-canvas [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-2">
                    <CategoryIcon name={category.icon} className="h-4 w-4 text-brand" />
                    {category.name}
                  </span>
                  {category.children.length ? (
                    <ChevronDown className="h-4 w-4 text-muted transition group-open:rotate-180" />
                  ) : null}
                </summary>
                {category.children.length ? (
                  <div className="mb-1 ml-4 space-y-0.5 border-l border-line pl-3">
                    <Link href={`/${locale}/c/${category.slug}`} className="block rounded-lg px-2 py-2 text-[13px] text-brand">
                      {labels.browseAll}
                    </Link>
                    {category.children.map((child) => (
                      <Link
                        key={child.id}
                        href={`/${locale}/c/${child.slug}`}
                        className="block rounded-lg px-2 py-2 text-[13px] text-muted hover:bg-canvas"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </details>
            ))}
          </div>

          <div className="mt-6 border-t border-line pt-4">
            <LocaleSwitcher current={locale} variant="list" />
          </div>
        </div>

        <div className="border-t border-line px-4 py-4">
          {user ? (
            <div className="space-y-2">
              <Link href={accountHref} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                {labels.account}
              </Link>
              {user.hasSeller ? (
                <Link href={`/${locale}/dashboard`} className={cn(buttonVariants({ variant: "primary" }), "w-full")}>
                  {labels.sellerDashboard}
                </Link>
              ) : null}
              <form action={logoutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button type="submit" className={cn(buttonVariants({ variant: "ghost" }), "w-full text-danger")}>
                  {labels.logout}
                </button>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href={`/${locale}/login`} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                {labels.login}
              </Link>
              <Link href={`/${locale}/register`} className={cn(buttonVariants({ variant: "primary" }), "w-full")}>
                {labels.register}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
