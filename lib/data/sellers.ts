import "server-only";
import { all, get } from "@/lib/db";

export type SellerPublic = {
  id: string;
  slug: string;
  business_name: string;
  seller_type: string;
  description: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  region: string | null;
  city: string | null;
  address: string | null;
  service_areas: string | null;
  hours_json: string | null;
  verification_status: string;
  verified_at: string | null;
  status: string;
  is_demo: number;
  profile_views: number;
  created_at: string;
  logo_image_id: string | null;
  cover_image_id: string | null;
  listing_count: number;
};

const SELLER_SELECT = `
  SELECT s.id, s.slug, s.business_name, s.seller_type, s.description, s.phone, s.whatsapp,
         s.email, s.website, s.facebook, s.instagram, s.region, s.city, s.address,
         s.service_areas, s.hours_json, s.verification_status, s.verified_at, s.status,
         s.is_demo, s.profile_views, s.created_at, s.logo_image_id, s.cover_image_id,
         (SELECT COUNT(*) FROM listings l WHERE l.seller_id = s.id AND l.status = 'published') AS listing_count
  FROM seller_profiles s
`;

export function getSellerBySlug(slug: string) {
  return get<SellerPublic>(`${SELLER_SELECT} WHERE s.slug = ?`, slug);
}

export function getSellerById(id: string) {
  return get<SellerPublic>(`${SELLER_SELECT} WHERE s.id = ?`, id);
}

export function getSellerDirectory(params: {
  q?: string;
  region?: string;
  sellerType?: string;
  verifiedOnly?: boolean;
  sort?: "newest" | "listings" | "popular";
  page?: number;
  perPage?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(48, Math.max(1, params.perPage ?? 24));
  const where = ["s.status = 'active'"];
  const args: (string | number)[] = [];

  if (params.q) {
    const like = `%${params.q.trim().toLowerCase()}%`;
    where.push(`(lower(s.business_name) LIKE ? OR lower(COALESCE(s.description,'')) LIKE ?)`);
    args.push(like, like);
  }
  if (params.region) {
    where.push(`s.region = ?`);
    args.push(params.region);
  }
  if (params.sellerType) {
    where.push(`s.seller_type = ?`);
    args.push(params.sellerType);
  }
  if (params.verifiedOnly) {
    where.push(`s.verification_status = 'verified'`);
  }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const order =
    params.sort === "listings"
      ? `ORDER BY listing_count DESC, s.created_at DESC`
      : params.sort === "popular"
        ? `ORDER BY s.profile_views DESC, s.created_at DESC`
        : `ORDER BY s.created_at DESC`;

  const total =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_profiles s ${whereSql}`, ...args)?.c ?? 0;

  const items = all<SellerPublic>(
    `${SELLER_SELECT} ${whereSql} ${order} LIMIT ? OFFSET ?`,
    ...args,
    perPage,
    (page - 1) * perPage,
  );

  return { items, total, page, perPage, pages: Math.ceil(total / perPage) };
}

export function getPopularSellers(limit = 6) {
  return all<SellerPublic>(
    `${SELLER_SELECT}
     WHERE s.status = 'active'
     ORDER BY s.profile_views DESC, listing_count DESC, s.created_at DESC
     LIMIT ?`,
    limit,
  );
}

export function getRecommendedSellers(limit = 3) {
  return all<SellerPublic>(
    `${SELLER_SELECT}
     WHERE s.status = 'active' AND s.verification_status = 'verified'
     ORDER BY listing_count DESC, s.created_at DESC LIMIT ?`,
    limit,
  );
}

export function getSellerFollowerCount(sellerId: string) {
  return (
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_follows WHERE seller_id = ?`, sellerId)?.c ?? 0
  );
}

export function getSellerSettings(sellerId: string) {
  return get<{ hours_json: string | null; service_areas: string | null }>(
    `SELECT hours_json, service_areas FROM seller_profiles WHERE id = ?`,
    sellerId,
  );
}

export function getSellerDashboardStats(sellerId: string) {
  const published =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'published'`,
      sellerId,
    )?.c ?? 0;
  const pending =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'pending'`,
      sellerId,
    )?.c ?? 0;
  const views =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listing_views WHERE seller_id = ?`, sellerId)?.c ?? 0;
  const views30 =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listing_views WHERE seller_id = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')`,
      sellerId,
    )?.c ?? 0;
  const clicks =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM referral_clicks WHERE seller_id = ?`, sellerId)?.c ?? 0;
  const clicks30 =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM referral_clicks WHERE seller_id = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')`,
      sellerId,
    )?.c ?? 0;
  const inquiries =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM inquiries WHERE seller_id = ?`, sellerId)?.c ?? 0;
  const newInquiries =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM inquiries WHERE seller_id = ? AND status = 'new'`,
      sellerId,
    )?.c ?? 0;
  const profileViews =
    get<{ v: number }>(`SELECT profile_views AS v FROM seller_profiles WHERE id = ?`, sellerId)?.v ?? 0;

  return {
    published,
    pending,
    views,
    views30,
    clicks,
    clicks30,
    inquiries,
    newInquiries,
    profileViews,
    ctr: views > 0 ? Math.round((clicks / views) * 1000) / 10 : 0,
  };
}

export function getSellerListingsForDashboard(sellerId: string) {
  return all<{
    id: string;
    slug: string;
    title: string;
    status: string;
    price: number | null;
    compare_at_price: number | null;
    stock_quantity: number;
    sku: string | null;
    currency: string;
    views_count: number;
    clicks_count: number;
    inquiries_count: number;
    moderation_note: string | null;
    created_at: string;
    updated_at: string;
    category_name: string;
    image_id: string | null;
  }>(
    `SELECT l.id, l.slug, l.title, l.status, l.price, l.compare_at_price, l.stock_quantity, l.sku,
            l.currency, l.views_count, l.clicks_count, l.inquiries_count, l.moderation_note,
            l.created_at, l.updated_at, l.category_id,
            COALESCE(ct.name, ct_en.name, c.slug) AS category_name,
            (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
              ORDER BY li.sort_order LIMIT 1) AS image_id
     FROM listings l
     JOIN categories c ON c.id = l.category_id
     LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = 'ka'
     LEFT JOIN category_translations ct_en ON ct_en.category_id = c.id AND ct_en.locale = 'en'
     WHERE l.seller_id = ?
     ORDER BY l.updated_at DESC`,
    sellerId,
  );
}

export function getSellerInquiries(sellerId: string, limit = 50) {
  return all<{
    id: string;
    from_name: string;
    from_email: string;
    from_phone: string | null;
    message: string;
    status: string;
    created_at: string;
    listing_title: string;
    listing_slug: string;
  }>(
    `SELECT i.id, i.from_name, i.from_email, i.from_phone, i.message, i.status, i.created_at,
            l.title AS listing_title, l.slug AS listing_slug
     FROM inquiries i JOIN listings l ON l.id = i.listing_id
     WHERE i.seller_id = ? ORDER BY i.created_at DESC LIMIT ?`,
    sellerId,
    limit,
  );
}

export function getSellerVerificationHistory(sellerId: string) {
  return all<{
    id: string;
    status: string;
    submitted_at: string;
    reviewed_at: string | null;
    decision_note: string | null;
    legal_name: string | null;
    tax_id: string | null;
  }>(
    `SELECT id, status, submitted_at, reviewed_at, decision_note, legal_name, tax_id
     FROM seller_verifications WHERE seller_id = ? ORDER BY submitted_at DESC LIMIT 10`,
    sellerId,
  );
}

export function getSellerChannelBreakdown(sellerId: string) {
  return all<{ channel: string; count: number }>(
    `SELECT channel, COUNT(*) AS count FROM referral_clicks
     WHERE seller_id = ? GROUP BY channel ORDER BY count DESC`,
    sellerId,
  );
}

export function getSellerTopListings(sellerId: string, limit = 5) {
  return all<{ id: string; title: string; slug: string; views_count: number; clicks_count: number }>(
    `SELECT id, title, slug, views_count, clicks_count FROM listings
     WHERE seller_id = ? ORDER BY views_count DESC LIMIT ?`,
    sellerId,
    limit,
  );
}

export function getUserInquiries(userId: string) {
  return all<{
    id: string;
    message: string;
    created_at: string;
    listing_title: string;
    listing_slug: string;
    business_name: string;
    seller_slug: string;
  }>(
    `SELECT i.id, i.message, i.created_at, l.title AS listing_title, l.slug AS listing_slug,
            s.business_name, s.slug AS seller_slug
     FROM inquiries i
     JOIN listings l ON l.id = i.listing_id
     JOIN seller_profiles s ON s.id = i.seller_id
     WHERE i.from_user_id = ?
     ORDER BY i.created_at DESC LIMIT 30`,
    userId,
  );
}
