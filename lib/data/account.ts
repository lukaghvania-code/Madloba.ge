import "server-only";
import { all, get } from "@/lib/db";
import type { SellerPublic } from "@/lib/data/sellers";

export function getFollowedSellersDetailed(userId: string) {
  return all<SellerPublic>(
    `SELECT s.id, s.slug, s.business_name, s.seller_type, s.description, s.phone, s.whatsapp,
            s.email, s.website, s.facebook, s.instagram, s.region, s.city, s.address,
            s.service_areas, s.hours_json, s.verification_status, s.verified_at, s.status,
            s.is_demo, s.profile_views, s.created_at, s.logo_image_id, s.cover_image_id,
            (SELECT COUNT(*) FROM listings l WHERE l.seller_id = s.id AND l.status = 'published') AS listing_count
     FROM seller_follows f JOIN seller_profiles s ON s.id = f.seller_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    userId,
  );
}

export function getUserReports(userId: string) {
  return all<{
    id: string;
    reason: string;
    status: string;
    created_at: string;
    details: string | null;
    listing_title: string;
    listing_slug: string;
  }>(
    `SELECT r.id, r.reason, r.status, r.created_at, r.details,
            l.title AS listing_title, l.slug AS listing_slug
     FROM listing_reports r JOIN listings l ON l.id = r.listing_id
     WHERE r.reporter_user_id = ?
     ORDER BY r.created_at DESC`,
    userId,
  );
}

export function getAccountCounts(userId: string) {
  const favorites =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM favorites WHERE user_id = ?`, userId)?.c ?? 0;
  const following =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_follows WHERE user_id = ?`, userId)?.c ?? 0;
  const inquiries =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM inquiries WHERE from_user_id = ?`, userId)?.c ?? 0;
  return { favorites, following, inquiries };
}
