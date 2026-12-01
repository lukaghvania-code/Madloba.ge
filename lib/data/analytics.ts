import "server-only";
import crypto from "node:crypto";
import { all, get, newId, nowIso, run } from "@/lib/db";

/**
 * Analytics are aggregate and privacy-minimal: we store no raw IP addresses,
 * only a salted hash that is rotated daily, and no cookies are required.
 */

export function visitorHash(ip: string, userAgent: string) {
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${ip}|${userAgent}|${day}|${process.env.APP_SALT ?? "bazari"}`)
    .digest("hex")
    .slice(0, 32);
}

export function trackListingView(listingId: string, sellerId: string, hash: string) {
  const recent = get<{ x: number }>(
    `SELECT 1 AS x FROM listing_views
     WHERE listing_id = ? AND visitor_hash = ?
       AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')`,
    listingId,
    hash,
  );
  if (recent) return;
  run(
    `INSERT INTO listing_views (id, listing_id, seller_id, visitor_hash, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    newId(),
    listingId,
    sellerId,
    hash,
    nowIso(),
  );
  run(`UPDATE listings SET views_count = views_count + 1 WHERE id = ?`, listingId);
}

export function trackSellerView(sellerId: string, hash: string) {
  const recent = get<{ x: number }>(
    `SELECT 1 AS x FROM seller_views
     WHERE seller_id = ? AND visitor_hash = ?
       AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')`,
    sellerId,
    hash,
  );
  if (recent) return;
  run(
    `INSERT INTO seller_views (id, seller_id, visitor_hash, created_at) VALUES (?, ?, ?, ?)`,
    newId(),
    sellerId,
    hash,
    nowIso(),
  );
  run(`UPDATE seller_profiles SET profile_views = profile_views + 1 WHERE id = ?`, sellerId);
}

export function trackReferralClick(input: {
  listingId: string;
  sellerId: string;
  channel: "website" | "whatsapp" | "phone" | "email" | "inquiry" | "map";
  hash: string;
}) {
  run(
    `INSERT INTO referral_clicks (id, listing_id, seller_id, channel, visitor_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    newId(),
    input.listingId,
    input.sellerId,
    input.channel,
    input.hash,
    nowIso(),
  );
  run(`UPDATE listings SET clicks_count = clicks_count + 1 WHERE id = ?`, input.listingId);
}

export function trackRecentlyViewed(userId: string, listingId: string) {
  run(
    `INSERT INTO recently_viewed (user_id, listing_id, viewed_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id, listing_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
    userId,
    listingId,
    nowIso(),
  );
}

/* ------------------------------------------------------------------ */
/* Reporting                                                           */
/* ------------------------------------------------------------------ */

export function getAdminOverview() {
  const users = get<{ c: number }>(`SELECT COUNT(*) AS c FROM users`)?.c ?? 0;
  const sellers = get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_profiles`)?.c ?? 0;
  const listings = get<{ c: number }>(`SELECT COUNT(*) AS c FROM listings`)?.c ?? 0;
  const published =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listings WHERE status = 'published'`)?.c ?? 0;
  const pending =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listings WHERE status = 'pending'`)?.c ?? 0;
  const pendingVerifications =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_profiles WHERE verification_status = 'pending'`)?.c ??
    0;
  const openReports =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listing_reports WHERE status = 'open'`)?.c ?? 0;
  const views = get<{ c: number }>(`SELECT COUNT(*) AS c FROM listing_views`)?.c ?? 0;
  const clicks = get<{ c: number }>(`SELECT COUNT(*) AS c FROM referral_clicks`)?.c ?? 0;
  const inquiries = get<{ c: number }>(`SELECT COUNT(*) AS c FROM inquiries`)?.c ?? 0;
  const newMessages =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'new'`)?.c ?? 0;

  return {
    users,
    sellers,
    listings,
    published,
    pending,
    pendingVerifications,
    openReports,
    views,
    clicks,
    inquiries,
    newMessages,
  };
}

export function getClicksByChannel(sellerId?: string) {
  return all<{ channel: string; count: number }>(
    sellerId
      ? `SELECT channel, COUNT(*) AS count FROM referral_clicks WHERE seller_id = ?
         GROUP BY channel ORDER BY count DESC`
      : `SELECT channel, COUNT(*) AS count FROM referral_clicks GROUP BY channel ORDER BY count DESC`,
    ...(sellerId ? [sellerId] : []),
  );
}

export function getTopListings(limit = 8) {
  return all<{ id: string; title: string; slug: string; views_count: number; clicks_count: number; business_name: string }>(
    `SELECT l.id, l.title, l.slug, l.views_count, l.clicks_count, s.business_name
     FROM listings l JOIN seller_profiles s ON s.id = l.seller_id
     WHERE l.status = 'published'
     ORDER BY l.views_count DESC LIMIT ?`,
    limit,
  );
}

export function getTopSellers(limit = 8) {
  return all<{ id: string; business_name: string; slug: string; clicks: number; views: number }>(
    `SELECT s.id, s.business_name, s.slug,
            (SELECT COUNT(*) FROM referral_clicks rc WHERE rc.seller_id = s.id) AS clicks,
            s.profile_views AS views
     FROM seller_profiles s
     WHERE s.status = 'active'
     ORDER BY clicks DESC, views DESC LIMIT ?`,
    limit,
  );
}

export function getRecentAudit(limit = 20) {
  return all<{
    id: string;
    actor_email: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    meta: string | null;
    created_at: string;
  }>(
    `SELECT id, actor_email, action, entity_type, entity_id, meta, created_at
     FROM admin_activity_logs ORDER BY created_at DESC LIMIT ?`,
    limit,
  );
}

export function getDailyViews(days = 14, sellerId?: string) {
  const rows = all<{ day: string; count: number }>(
    sellerId
      ? `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count FROM listing_views
         WHERE seller_id = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-${days} days')
         GROUP BY day ORDER BY day`
      : `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count FROM listing_views
         WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-${days} days')
         GROUP BY day ORDER BY day`,
    ...(sellerId ? [sellerId] : []),
  );
  return rows;
}

export function getViewsByListing(sellerId: string, limit = 6) {
  return all<{ id: string; title: string; slug: string; views_count: number; clicks_count: number }>(
    `SELECT id, title, slug, views_count, clicks_count FROM listings
     WHERE seller_id = ? AND status = 'published'
     ORDER BY views_count DESC LIMIT ?`,
    sellerId,
    limit,
  );
}
