import type { MetadataRoute } from "next";
import { all } from "@/lib/db";
import { locales } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "",
  "/search",
  "/about",
  "/how-it-works",
  "/contact",
  "/faq",
  "/terms",
  "/privacy",
  "/cookies",
  "/seller-agreement",
  "/listing-rules",
  "/advertising",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  let listings: { slug: string; updated_at: string | null }[] = [];
  let categories: { slug: string }[] = [];
  try {
    listings = all<{ slug: string; updated_at: string | null }>(
      `SELECT l.slug, l.updated_at FROM listings l
       JOIN seller_profiles s ON s.id = l.seller_id
       WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       ORDER BY l.created_at DESC LIMIT 5000`,
    );
    categories = all<{ slug: string }>(`SELECT slug FROM categories WHERE is_active = 1`);
  } catch {
    /* database unavailable during build */
  }

  const entries: MetadataRoute.Sitemap = [];

  const alternates = (path: string) => ({
    languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])),
  });

  for (const locale of locales) {
    for (const path of STATIC_PATHS) {
      entries.push({
        url: `${base}/${locale}${path}`,
        lastModified: new Date(),
        changeFrequency: path === "" ? "daily" : "monthly",
        priority: path === "" ? 1 : 0.6,
        alternates: alternates(path),
      });
    }
    for (const category of categories) {
      entries.push({
        url: `${base}/${locale}/c/${category.slug}`,
        changeFrequency: "daily",
        priority: 0.8,
        alternates: alternates(`/c/${category.slug}`),
      });
    }
    for (const listing of listings) {
      entries.push({
        url: `${base}/${locale}/listing/${listing.slug}`,
        lastModified: listing.updated_at ? new Date(listing.updated_at) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternates(`/listing/${listing.slug}`),
      });
    }
  }

  return entries;
}
