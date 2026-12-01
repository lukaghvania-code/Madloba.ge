import "server-only";
import { all, get } from "@/lib/db";

export type ListingCard = {
  id: string;
  slug: string;
  title: string;
  description: string;
  translations: string | null;
  listing_type: string;
  price: number | null;
  price_max: number | null;
  compare_at_price: number | null;
  stock_quantity: number;
  currency: string;
  price_note: string | null;
  availability: string | null;
  item_condition: string | null;
  region: string | null;
  city: string | null;
  is_featured: number;
  is_demo: number;
  views_count: number;
  clicks_count: number;
  created_at: string;
  published_at: string | null;
  seller_id: string;
  seller_slug: string;
  business_name: string;
  seller_type: string;
  verification_status: string;
  seller_approval_status: string;
  seller_is_demo: number;
  category_slug: string;
  category_name: string;
  image_id: string | null;
  image_count: number;
};

export type ListingDetail = ListingCard & {
  category_id: string;
  status: string;
  brand: string | null;
  sku: string | null;
  moderation_note: string | null;
  updated_at: string;
  seller_description: string | null;
  seller_phone: string | null;
  seller_whatsapp: string | null;
  seller_email: string | null;
  seller_website: string | null;
  seller_facebook: string | null;
  seller_instagram: string | null;
  seller_region: string | null;
  seller_city: string | null;
  seller_address: string | null;
  seller_hours: string | null;
  seller_areas: string | null;
  seller_verified_at: string | null;
  seller_created_at: string;
  seller_logo_id: string | null;
  seller_cover_id: string | null;
  seller_profile_views: number;
};

const CARD_SELECT = `
  SELECT l.id, l.slug, l.title, l.description, l.translations, l.listing_type,
         l.price, l.price_max, l.compare_at_price, l.stock_quantity,
         l.currency, l.price_note, l.availability, l.item_condition,
         l.region, l.city, l.is_featured, l.is_demo, l.views_count, l.clicks_count,
         l.created_at, l.published_at,
         s.id AS seller_id, s.slug AS seller_slug, s.business_name, s.seller_type,
         s.verification_status, s.approval_status AS seller_approval_status, s.is_demo AS seller_is_demo,
         c.slug AS category_slug, COALESCE(ct.name, ct_fallback.name, c.slug) AS category_name,
         (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
            ORDER BY li.sort_order, li.rowid LIMIT 1) AS image_id,
         (SELECT COUNT(*) FROM listing_images li WHERE li.listing_id = l.id) AS image_count
  FROM listings l
  JOIN seller_profiles s ON s.id = l.seller_id
  JOIN categories c ON c.id = l.category_id
  LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = ?
  LEFT JOIN category_translations ct_fallback ON ct_fallback.category_id = c.id AND ct_fallback.locale = 'en'
`;

export function pickLocalized(
  row: { title: string; description: string; translations: string | null },
  locale: string,
) {
  if (locale === "ka" || !row.translations) {
    return { title: row.title, description: row.description };
  }
  try {
    const parsed = JSON.parse(row.translations) as Record<
      string,
      { title?: string; description?: string } | undefined
    >;
    const entry = parsed[locale];
    if (entry?.title && entry?.description) {
      return { title: entry.title, description: entry.description };
    }
  } catch {
    /* malformed translations are ignored, base content is used */
  }
  return { title: row.title, description: row.description };
}

export function categoryDescendantIds(categoryId: string): string[] {
  const rows = all<{ id: string }>(
    `WITH RECURSIVE sub(id) AS (
       SELECT id FROM categories WHERE id = ?
       UNION ALL
       SELECT c.id FROM categories c JOIN sub ON c.parent_id = sub.id
     )
     SELECT id FROM sub`,
    categoryId,
  );
  return rows.map((r) => r.id);
}

export function getCategoryBySlug(slug: string) {
  return get<{
    id: string;
    slug: string;
    parent_id: string | null;
    icon: string | null;
    sort_order: number;
    is_active: number;
  }>(`SELECT id, slug, parent_id, icon, sort_order, is_active FROM categories WHERE slug = ?`, slug);
}

export function getCategoryTranslations(categoryId: string) {
  return all<{ locale: string; name: string }>(
    `SELECT locale, name FROM category_translations WHERE category_id = ?`,
    categoryId,
  );
}

export type CategoryNode = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  count: number;
  children: CategoryNode[];
};

export function getCategoryTree(locale: string, onlyActive = true): CategoryNode[] {
  const rows = all<{
    id: string;
    slug: string;
    parent_id: string | null;
    icon: string | null;
    sort_order: number;
    name: string | null;
    count: number;
  }>(
    `SELECT c.id, c.slug, c.parent_id, c.icon, c.sort_order,
            COALESCE(ct.name, ct_en.name, c.slug) AS name,
            (SELECT COUNT(*) FROM listings l
               JOIN seller_profiles s ON s.id = l.seller_id
               WHERE l.category_id = c.id AND l.status = 'published' AND s.status = 'active'
                 AND s.approval_status = 'approved') AS count
     FROM categories c
     LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = ?
     LEFT JOIN category_translations ct_en ON ct_en.category_id = c.id AND ct_en.locale = 'en'
     ${onlyActive ? "WHERE c.is_active = 1" : ""}
     ORDER BY c.sort_order, name`,
    locale,
  );

  const byId = new Map<string, CategoryNode>();
  for (const row of rows) {
    byId.set(row.id, {
      id: row.id,
      slug: row.slug,
      name: row.name ?? row.slug,
      icon: row.icon,
      count: row.count,
      children: [],
    });
  }
  const roots: CategoryNode[] = [];
  for (const row of rows) {
    const node = byId.get(row.id)!;
    if (row.parent_id && byId.has(row.parent_id)) {
      byId.get(row.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  // Roll child counts up so parent cards show the whole subtree.
  for (const root of roots) {
    root.count += root.children.reduce((sum, child) => sum + child.count, 0);
  }
  return roots;
}

export type ListingQuery = {
  q?: string;
  categorySlug?: string;
  region?: string;
  city?: string;
  listingType?: string;
  sellerType?: string;
  verifiedOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  availability?: string;
  condition?: string;
  brand?: string;
  inStockOnly?: boolean;
  sellerId?: string;
  featuredOnly?: boolean;
  sort?: "relevance" | "newest" | "popular" | "price_asc" | "price_desc";
  page?: number;
  perPage?: number;
  excludeId?: string;
};

export function searchListings(locale: string, query: ListingQuery) {
  const page = Math.max(1, query.page ?? 1);
  const perPage = Math.min(48, Math.max(1, query.perPage ?? 24));
  const where: string[] = [
    "l.status = 'published'",
    "s.status = 'active'",
    "s.approval_status = 'approved'",
  ];
  const params: (string | number)[] = [locale];

  if (query.q) {
    const like = `%${query.q.trim().toLowerCase()}%`;
    where.push(
      `(lower(l.title) LIKE ? OR lower(l.description) LIKE ? OR lower(COALESCE(l.brand,'')) LIKE ?
        OR lower(s.business_name) LIKE ? OR lower(l.translations) LIKE ?)`,
    );
    params.push(like, like, like, like, like);
  }
  if (query.categorySlug) {
    const category = getCategoryBySlug(query.categorySlug);
    if (!category) {
      return { items: [] as ListingCard[], total: 0, page, perPage, pages: 0 };
    }
    const ids = categoryDescendantIds(category.id);
    where.push(`l.category_id IN (${ids.map(() => "?").join(",")})`);
    params.push(...ids);
  }
  if (query.region) {
    where.push(`l.region = ?`);
    params.push(query.region);
  }
  if (query.city) {
    where.push(`l.city = ?`);
    params.push(query.city);
  }
  if (query.listingType) {
    where.push(`l.listing_type = ?`);
    params.push(query.listingType);
  }
  if (query.sellerType) {
    where.push(`s.seller_type = ?`);
    params.push(query.sellerType);
  }
  if (query.verifiedOnly) {
    where.push(`s.verification_status = 'verified'`);
  }
  if (query.minPrice !== undefined && Number.isFinite(query.minPrice)) {
    where.push(`COALESCE(l.price, 0) >= ?`);
    params.push(query.minPrice);
  }
  if (query.maxPrice !== undefined && Number.isFinite(query.maxPrice)) {
    where.push(`COALESCE(l.price, 0) <= ?`);
    params.push(query.maxPrice);
  }
  if (query.availability) {
    where.push(`l.availability = ?`);
    params.push(query.availability);
  }
  if (query.condition) {
    where.push(`l.item_condition = ?`);
    params.push(query.condition);
  }
  if (query.brand) {
    where.push(`l.brand = ?`);
    params.push(query.brand);
  }
  if (query.inStockOnly) {
    where.push(`l.stock_quantity > 0 AND COALESCE(l.availability, 'in_stock') != 'out_of_stock'`);
  }
  if (query.sellerId) {
    where.push(`l.seller_id = ?`);
    params.push(query.sellerId);
  }
  if (query.featuredOnly) {
    where.push(`l.is_featured = 1`);
  }
  if (query.excludeId) {
    where.push(`l.id != ?`);
    params.push(query.excludeId);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;
  const order =
    query.sort === "price_asc"
      ? `ORDER BY (l.price IS NULL), l.price ASC, l.created_at DESC`
      : query.sort === "price_desc"
        ? `ORDER BY (l.price IS NULL), l.price DESC, l.created_at DESC`
        : query.sort === "popular"
          ? `ORDER BY l.views_count DESC, l.created_at DESC`
          : query.sort === "newest" || query.sort === "relevance" || !query.sort
            ? `ORDER BY l.is_featured DESC, COALESCE(l.published_at, l.created_at) DESC`
            : `ORDER BY l.created_at DESC`;

  // The COUNT query has no category-translation placeholder, so drop the
  // leading locale parameter used by CARD_SELECT.
  const totalRow = get<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM listings l
     JOIN seller_profiles s ON s.id = l.seller_id
     ${whereSql}`,
    ...params.slice(1),
  );
  const total = totalRow?.count ?? 0;

  const items = all<ListingCard>(
    `${CARD_SELECT} ${whereSql} ${order} LIMIT ? OFFSET ?`,
    ...params,
    perPage,
    (page - 1) * perPage,
  );

  return { items, total, page, perPage, pages: Math.ceil(total / perPage) };
}

export function getListingBySlug(locale: string, slug: string) {
  return get<ListingDetail>(
    `SELECT l.id, l.slug, l.title, l.description, l.translations, l.listing_type,
            l.price, l.price_max, l.compare_at_price, l.stock_quantity, l.sku,
            l.currency, l.price_note, l.availability, l.item_condition,
            l.region, l.city, l.is_featured, l.is_demo, l.views_count, l.clicks_count,
            l.created_at, l.published_at, l.category_id, l.status, l.brand, l.moderation_note,
            l.updated_at,
            s.id AS seller_id, s.slug AS seller_slug, s.business_name, s.seller_type,
            s.verification_status, s.approval_status AS seller_approval_status,
            s.is_demo AS seller_is_demo, s.description AS seller_description,
            s.phone AS seller_phone, s.whatsapp AS seller_whatsapp, s.email AS seller_email,
            s.website AS seller_website, s.facebook AS seller_facebook,
            s.instagram AS seller_instagram, s.region AS seller_region, s.city AS seller_city,
            s.address AS seller_address, s.hours_json AS seller_hours,
            s.service_areas AS seller_areas, s.verified_at AS seller_verified_at,
            s.created_at AS seller_created_at, s.logo_image_id AS seller_logo_id,
            s.cover_image_id AS seller_cover_id, s.profile_views AS seller_profile_views,
            c.slug AS category_slug, COALESCE(ct.name, ct_en.name, c.slug) AS category_name,
            (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
               ORDER BY li.sort_order, li.rowid LIMIT 1) AS image_id,
            (SELECT COUNT(*) FROM listing_images li WHERE li.listing_id = l.id) AS image_count
     FROM listings l
     JOIN seller_profiles s ON s.id = l.seller_id
     JOIN categories c ON c.id = l.category_id
     LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = ?
     LEFT JOIN category_translations ct_en ON ct_en.category_id = c.id AND ct_en.locale = 'en'
     WHERE l.slug = ?`,
    locale,
    slug,
  );
}

export function getListingImages(listingId: string) {
  return all<{ image_id: string; sort_order: number }>(
    `SELECT image_id, sort_order FROM listing_images WHERE listing_id = ? ORDER BY sort_order, rowid`,
    listingId,
  );
}

export function getListingAttributes(listingId: string) {
  return all<{ id: string; name: string; value: string }>(
    `SELECT id, name, value FROM listing_attributes WHERE listing_id = ? ORDER BY sort_order, rowid`,
    listingId,
  );
}

export function getSimilarListings(locale: string, listing: ListingDetail, limit = 4) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.category_id = ? AND l.id != ?
     ORDER BY l.is_featured DESC, l.views_count DESC
     LIMIT ?`,
    locale,
    listing.category_id,
    listing.id,
    limit,
  );
}

export function getSellerOtherListings(
  locale: string,
  sellerId: string,
  excludeId: string,
  limit = 4,
) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.seller_id = ? AND l.id != ?
     ORDER BY COALESCE(l.published_at, l.created_at) DESC
     LIMIT ?`,
    locale,
    sellerId,
    excludeId,
    limit,
  );
}

export function getRecentListings(locale: string, limit = 8) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
     ORDER BY COALESCE(l.published_at, l.created_at) DESC
     LIMIT ?`,
    locale,
    limit,
  );
}

export function getFeaturedListings(locale: string, listingType?: string, limit = 4) {
  const params: (string | number)[] = [locale];
  let typeClause = "";
  if (listingType) {
    typeClause = "AND l.listing_type = ?";
    params.push(listingType);
  }
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved' ${typeClause}
     ORDER BY l.is_featured DESC, l.views_count DESC, l.created_at DESC
     LIMIT ?`,
    ...params,
    limit,
  );
}

export function getListingsBySeller(locale: string, sellerId: string, limit = 60) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.seller_id = ?
     ORDER BY l.is_featured DESC, COALESCE(l.published_at, l.created_at) DESC
     LIMIT ?`,
    locale,
    sellerId,
    limit,
  );
}

export function getBanners(placement = "home_hero") {
  return all<{
    id: string;
    title: string;
    subtitle: string | null;
    cta_label: string | null;
    image_id: string | null;
    href: string | null;
    is_demo: number;
  }>(
    `SELECT id, title, subtitle, cta_label, image_id, href, is_demo
     FROM banners WHERE is_active = 1 AND placement = ?
     ORDER BY sort_order, rowid LIMIT 6`,
    placement,
  );
}

export function getAds(placement = "home_mid") {
  return all<{
    id: string;
    title: string;
    subtitle: string | null;
    image_id: string | null;
    href: string | null;
  }>(
    `SELECT id, title, subtitle, image_id, href FROM advertisements
     WHERE is_active = 1 AND placement = ?
     ORDER BY sort_order, rowid LIMIT 4`,
    placement,
  );
}

export function getRegionCounts() {
  return all<{ region: string; count: number }>(
    `SELECT l.region AS region, COUNT(*) AS count
     FROM listings l JOIN seller_profiles s ON s.id = l.seller_id
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.region IS NOT NULL
     GROUP BY l.region ORDER BY count DESC`,
  );
}

export function getMarketplaceStats() {
  const sellers =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM seller_profiles WHERE status = 'active' AND approval_status = 'approved'`,
    )?.c ?? 0;
  const listings =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings l JOIN seller_profiles s ON s.id = l.seller_id
       WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'`,
    )?.c ?? 0;
  const categories = get<{ c: number }>(`SELECT COUNT(*) AS c FROM categories WHERE is_active = 1`)?.c ?? 0;
  const regions =
    get<{ c: number }>(
      `SELECT COUNT(DISTINCT region) AS c FROM listings WHERE status = 'published' AND region IS NOT NULL`,
    )?.c ?? 0;
  return { sellers, listings, categories, regions };
}

export function getFavoriteIds(userId: string) {
  const rows = all<{ listing_id: string }>(`SELECT listing_id FROM favorites WHERE user_id = ?`, userId);
  return new Set(rows.map((r) => r.listing_id));
}

export function getFavoriteListings(locale: string, userId: string) {
  return all<ListingCard>(
    `${CARD_SELECT}
     JOIN favorites f ON f.listing_id = l.id AND f.user_id = ?
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
     ORDER BY f.created_at DESC`,
    locale,
    userId,
  );
}

export function getRecentlyViewed(locale: string, userId: string, limit = 12) {
  return all<ListingCard>(
    `${CARD_SELECT}
     JOIN recently_viewed rv ON rv.listing_id = l.id AND rv.user_id = ?
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
     ORDER BY rv.viewed_at DESC LIMIT ?`,
    locale,
    userId,
    limit,
  );
}

export function getFollowedSellers(userId: string) {
  return all<{ seller_id: string }>(`SELECT seller_id FROM seller_follows WHERE user_id = ?`, userId);
}

export function isFollowing(userId: string, sellerId: string) {
  return Boolean(
    get<{ x: number }>(
      `SELECT 1 AS x FROM seller_follows WHERE user_id = ? AND seller_id = ?`,
      userId,
      sellerId,
    ),
  );
}

/* Product merchandising helpers ------------------------------------- */

export function getDealListings(locale: string, limit = 8) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.stock_quantity > 0 AND l.compare_at_price IS NOT NULL AND l.compare_at_price > l.price
     ORDER BY (l.compare_at_price - l.price) DESC, l.views_count DESC
     LIMIT ?`,
    locale,
    limit,
  );
}

export function getPopularListings(locale: string, limit = 8) {
  return all<ListingCard>(
    `${CARD_SELECT}
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.stock_quantity > 0
     ORDER BY l.views_count DESC, COALESCE(l.published_at, l.created_at) DESC
     LIMIT ?`,
    locale,
    limit,
  );
}

/** Personalised when the shopper has favorites or history, popular otherwise. */
export function getRecommendedListings(locale: string, userId: string | null, limit = 8) {
  if (userId) {
    const rows = all<ListingCard>(
      `${CARD_SELECT}
       WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
         AND l.stock_quantity > 0
         AND l.category_id IN (
           SELECT l2.category_id FROM favorites f JOIN listings l2 ON l2.id = f.listing_id WHERE f.user_id = ?
           UNION
           SELECT l3.category_id FROM recently_viewed rv JOIN listings l3 ON l3.id = rv.listing_id WHERE rv.user_id = ?
         )
       ORDER BY l.views_count DESC, COALESCE(l.published_at, l.created_at) DESC
       LIMIT ?`,
      locale,
      userId,
      userId,
      limit,
    );
    if (rows.length) return rows;
  }
  return getPopularListings(locale, limit);
}

export function getBrandFacets(limit = 20) {
  return all<{ brand: string; count: number }>(
    `SELECT l.brand AS brand, COUNT(*) AS count
     FROM listings l JOIN seller_profiles s ON s.id = l.seller_id
     WHERE l.status = 'published' AND s.status = 'active' AND s.approval_status = 'approved'
       AND l.brand IS NOT NULL AND trim(l.brand) != ''
     GROUP BY l.brand ORDER BY count DESC, l.brand LIMIT ?`,
    limit,
  );
}
