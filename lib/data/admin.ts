import "server-only";
import { all, get } from "@/lib/db";

export function listUsers(params: { q?: string; role?: string; status?: string; page?: number }) {
  const page = Math.max(1, params.page ?? 1);
  const perPage = 30;
  const where: string[] = ["1 = 1"];
  const args: (string | number)[] = [];
  if (params.q) {
    const like = `%${params.q.toLowerCase()}%`;
    where.push(`(lower(u.email) LIKE ? OR lower(u.full_name) LIKE ?)`);
    args.push(like, like);
  }
  if (params.role) {
    where.push(`u.role = ?`);
    args.push(params.role);
  }
  if (params.status) {
    where.push(`u.status = ?`);
    args.push(params.status);
  }
  const whereSql = where.join(" AND ");
  const total =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM users u WHERE ${whereSql}`, ...args)?.c ?? 0;
  const items = all<{
    id: string;
    email: string;
    full_name: string;
    role: string;
    status: string;
    created_at: string;
    last_login_at: string | null;
    business_name: string | null;
    seller_slug: string | null;
  }>(
    `SELECT u.id, u.email, u.full_name, u.role, u.status, u.created_at, u.last_login_at,
            s.business_name, s.slug AS seller_slug
     FROM users u LEFT JOIN seller_profiles s ON s.user_id = u.id
     WHERE ${whereSql}
     ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    ...args,
    30,
    (page - 1) * perPage,
  );
  return { items, total, page, pages: Math.ceil(total / perPage) };
}

export function listSellersAdmin(params: {
  q?: string;
  verification?: string;
  status?: string;
  page?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const perPage = 30;
  const where: string[] = ["1 = 1"];
  const args: (string | number)[] = [];
  if (params.q) {
    const like = `%${params.q.toLowerCase()}%`;
    where.push(`(lower(s.business_name) LIKE ? OR lower(u.email) LIKE ?)`);
    args.push(like, like);
  }
  if (params.verification) {
    where.push(`s.verification_status = ?`);
    args.push(params.verification);
  }
  if (params.status) {
    where.push(`s.status = ?`);
    args.push(params.status);
  }
  const whereSql = where.join(" AND ");
  const total =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM seller_profiles s JOIN users u ON u.id = s.user_id WHERE ${whereSql}`,
      ...args,
    )?.c ?? 0;
  const items = all<{
    id: string;
    slug: string;
    business_name: string;
    seller_type: string;
    verification_status: string;
    status: string;
    region: string | null;
    city: string | null;
    created_at: string;
    email: string;
    listing_count: number;
    is_demo: number;
  }>(
    `SELECT s.id, s.slug, s.business_name, s.seller_type, s.verification_status, s.status,
            s.region, s.city, s.created_at, u.email, s.is_demo,
            (SELECT COUNT(*) FROM listings l WHERE l.seller_id = s.id) AS listing_count
     FROM seller_profiles s JOIN users u ON u.id = s.user_id
     WHERE ${whereSql}
     ORDER BY CASE s.verification_status WHEN 'pending' THEN 0 ELSE 1 END, s.created_at DESC
     LIMIT ? OFFSET ?`,
    ...args,
    30,
    (page - 1) * perPage,
  );
  return { items, total, page, pages: Math.ceil(total / perPage) };
}

export function listListingsAdmin(params: {
  q?: string;
  status?: string;
  page?: number;
  sellerId?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const perPage = 30;
  const where: string[] = ["1 = 1"];
  const args: (string | number)[] = [];
  if (params.q) {
    const like = `%${params.q.toLowerCase()}%`;
    where.push(`(lower(l.title) LIKE ? OR lower(s.business_name) LIKE ?)`);
    args.push(like, like);
  }
  if (params.status) {
    where.push(`l.status = ?`);
    args.push(params.status);
  }
  if (params.sellerId) {
    where.push(`l.seller_id = ?`);
    args.push(params.sellerId);
  }
  const whereSql = where.join(" AND ");
  const total =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings l JOIN seller_profiles s ON s.id = l.seller_id WHERE ${whereSql}`,
      ...args,
    )?.c ?? 0;

  const items = all<{
    id: string;
    slug: string;
    title: string;
    status: string;
    listing_type: string;
    price: number | null;
    currency: string;
    is_featured: number;
    is_demo: number;
    created_at: string;
    business_name: string;
    seller_slug: string;
    verification_status: string;
    category_name: string;
    image_id: string | null;
  }>(
    `SELECT l.id, l.slug, l.title, l.status, l.listing_type, l.price, l.currency, l.is_featured,
            l.is_demo, l.created_at, s.business_name, s.slug AS seller_slug,
            s.verification_status,
            COALESCE(ct.name, ct_en.name, c.slug) AS category_name,
            (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
              ORDER BY li.sort_order LIMIT 1) AS image_id
     FROM listings l
     JOIN seller_profiles s ON s.id = l.seller_id
     JOIN categories c ON c.id = l.category_id
     LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = 'ka'
     LEFT JOIN category_translations ct_en ON ct_en.category_id = c.id AND ct_en.locale = 'en'
     WHERE ${whereSql}
     ORDER BY l.created_at DESC LIMIT ? OFFSET ?`,
    ...args,
    30,
    (page - 1) * perPage,
  );
  return { items, total, page, pages: Math.ceil(total / perPage) };
}

export function listPendingListings(limit = 30) {
  return all<{
    id: string;
    slug: string;
    title: string;
    description: string;
    created_at: string;
    business_name: string;
    seller_slug: string;
    category_name: string;
    image_id: string | null;
  }>(
    `SELECT l.id, l.slug, l.title, l.description, l.created_at, s.business_name, s.slug AS seller_slug,
            COALESCE(ct.name, ct_en.name, c.slug) AS category_name,
            (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
              ORDER BY li.sort_order LIMIT 1) AS image_id
     FROM listings l
     JOIN seller_profiles s ON s.id = l.seller_id
     JOIN categories c ON c.id = l.category_id
     LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = 'ka'
     LEFT JOIN category_translations ct_en ON ct_en.category_id = c.id AND ct_en.locale = 'en'
     WHERE l.status = 'pending'
     ORDER BY l.created_at ASC LIMIT ?`,
    limit,
  );
}

export function listPendingVerifications(limit = 30) {
  return all<{
    seller_id: string;
    business_name: string;
    seller_type: string;
    legal_name: string | null;
    tax_id: string | null;
    submitted_at: string;
    document_note: string | null;
    email: string;
    seller_slug: string;
  }>(
    `SELECT v.seller_id, s.business_name, s.seller_type, v.legal_name, v.tax_id, v.submitted_at,
            v.document_note, u.email, s.slug AS seller_slug
     FROM seller_verifications v
     JOIN seller_profiles s ON s.id = v.seller_id
     JOIN users u ON u.id = s.user_id
     WHERE v.status = 'pending'
     ORDER BY v.submitted_at ASC LIMIT ?`,
    limit,
  );
}

export function listReports(status = "open", limit = 50) {
  return all<{
    id: string;
    reason: string;
    details: string | null;
    reporter_email: string | null;
    created_at: string;
    status: string;
    listing_title: string;
    listing_slug: string;
    business_name: string;
  }>(
    `SELECT r.id, r.reason, r.details, r.reporter_email, r.created_at, r.status,
            l.title AS listing_title, l.slug AS listing_slug, s.business_name
     FROM listing_reports r
     JOIN listings l ON l.id = r.listing_id
     JOIN seller_profiles s ON s.id = l.seller_id
     WHERE r.status = ?
     ORDER BY r.created_at DESC LIMIT ?`,
    status,
    limit,
  );
}

export function listCategoriesAdmin() {
  return all<{
    id: string;
    slug: string;
    parent_id: string | null;
    icon: string | null;
    sort_order: number;
    is_active: number;
    name_ka: string | null;
    name_en: string | null;
    name_ru: string | null;
    listing_count: number;
  }>(
    `SELECT c.id, c.slug, c.parent_id, c.icon, c.sort_order, c.is_active,
            ka.name AS name_ka, en.name AS name_en, ru.name AS name_ru,
            (SELECT COUNT(*) FROM listings l WHERE l.category_id = c.id) AS listing_count
     FROM categories c
     LEFT JOIN category_translations ka ON ka.category_id = c.id AND ka.locale = 'ka'
     LEFT JOIN category_translations en ON en.category_id = c.id AND en.locale = 'en'
     LEFT JOIN category_translations ru ON ru.category_id = c.id AND ru.locale = 'ru'
     ORDER BY c.sort_order, ka.name`,
  );
}

export function listBannersAdmin() {
  return all<{
    id: string;
    title: string;
    subtitle: string | null;
    cta_label: string | null;
    href: string | null;
    placement: string;
    sort_order: number;
    is_active: number;
    image_id: string | null;
    is_demo: number;
  }>(
    `SELECT id, title, subtitle, cta_label, href, placement, sort_order, is_active, image_id, is_demo
     FROM banners ORDER BY placement, sort_order`,
  );
}

export function listAdsAdmin() {
  return all<{
    id: string;
    title: string;
    subtitle: string | null;
    href: string | null;
    placement: string;
    sort_order: number;
    is_active: number;
    image_id: string | null;
  }>(`SELECT id, title, subtitle, href, placement, sort_order, is_active, image_id FROM advertisements ORDER BY placement, sort_order`);
}

export function listContactMessages(limit = 40) {
  return all<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }>(`SELECT id, name, email, subject, message, status, created_at FROM contact_messages ORDER BY created_at DESC LIMIT ?`, limit);
}

export function getReportById(id: string) {
  return get<{ id: string; listing_id: string; status: string }>(
    `SELECT id, listing_id, status FROM listing_reports WHERE id = ?`,
    id,
  );
}
