import type { Locale } from "@/lib/i18n/config";

export const LOCALES: Locale[] = ["ka", "en", "ru"];
export const DEFAULT_LOCALE: Locale = "ka";

export const SELLER_TYPES = [
  "company",
  "individual_entrepreneur",
  "registered_business",
  "online_store",
  "retail_store",
  "independent_individual",
  "service_provider",
  "other",
] as const;
export type SellerType = (typeof SELLER_TYPES)[number];

export const LISTING_TYPES = [
  "product",
  "service",
  "accommodation",
  "business",
  "restaurant",
  "event",
] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const AVAILABILITY = [
  "in_stock",
  "out_of_stock",
  "made_to_order",
  "on_request",
  "available",
  "unavailable",
] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const LISTING_STATUSES = [
  "draft",
  "pending",
  "published",
  "rejected",
  "archived",
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const VERIFICATION_STATUSES = [
  "unverified",
  "pending",
  "verified",
  "rejected",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const REFERRAL_CHANNELS = [
  "website",
  "whatsapp",
  "phone",
  "email",
  "inquiry",
  "map",
] as const;
export type ReferralChannel = (typeof REFERRAL_CHANNELS)[number];

export const ITEM_CONDITIONS = ["new", "used", "refurbished", "handmade"] as const;

export const REPORT_REASONS = [
  "prohibited_item",
  "counterfeit",
  "wrong_information",
  "misleading_price",
  "duplicate",
  "offensive",
  "other",
] as const;

export const SESSION_COOKIE = "bz_session";
export const SESSION_TTL_DAYS = 14;
export const MAX_LISTING_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Feature flags read from site_settings can override these at runtime. */
export const DEFAULT_SETTINGS: Record<string, string> = {
  site_name: "Bazari",
  contact_email: "hello@bazari.ge",
  contact_phone: "+995 32 2 000 000",
  reviews_enabled: "0",
  payments_enabled: "0",
  demo_mode: "1",
  listings_require_approval: "1",
  sellers_require_approval: "0",
  maintenance_message: "",
};
