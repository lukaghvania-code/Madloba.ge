import { z } from "zod";
import {
  AVAILABILITY,
  ITEM_CONDITIONS,
  LISTING_TYPES,
  REPORT_REASONS,
  SELLER_TYPES,
} from "@/lib/constants";
import { DELIVERY_METHODS, PAYMENT_METHODS } from "@/lib/commerce";

const optionalText = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => (v ? v : null));

const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: "invalid_email" });

export const passwordSchema = z
  .string()
  .min(8, "weak_password")
  .max(200, "weak_password")
  .regex(/[A-Za-z]/, "weak_password")
  .regex(/[0-9]/, "weak_password");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
  password: z.string().min(1, "required").max(200),
  next: z.string().max(300).optional(),
  remember: z.string().optional(),
});

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, "required").max(120),
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  password: passwordSchema,
  confirm_password: z.string(),
  terms: z.literal("on", { errorMap: () => ({ message: "terms_required" }) }),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10).max(200),
  password: passwordSchema,
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  contact_email: z.string().optional(),
  contact_phone: z.string().optional(),
});

export const passwordChangeSchema = z.object({
  current_password: z.string().min(1).max(200),
  new_password: passwordSchema,
});

export const sellerProfileSchema = z.object({
  business_name: z.string().trim().min(2, "required").max(120),
  seller_type: z.enum(SELLER_TYPES),
  description: optionalText,
  legal_name: optionalText,
  tax_id: optionalText,
  phone: optionalText,
  region: optionalText,
  city: optionalText,
  address: optionalText,
  service_areas: optionalText,
  hours: optionalText,
});

export const sellerApplySchema = z.object({
  business_name: z.string().trim().min(2, "required").max(120),
  seller_type: z.enum(SELLER_TYPES),
  region: z.string().trim().min(1, "required").max(60),
  city: z.string().trim().min(1, "required").max(60),
  phone: z.string().trim().min(6, "required").max(40),
  description: z.string().trim().max(2000).optional(),
});

export const verificationSchema = z.object({
  legal_name: z.string().trim().min(2, "required").max(160),
  tax_id: z.string().trim().min(3, "required").max(40),
  document_note: z.string().trim().max(2000).optional(),
});

export const listingSchema = z.object({
  title: z.string().trim().min(4, "required").max(150),
  description: z.string().trim().min(20, "too_short").max(6000),
  category_id: z.string().min(10, "required").max(60),
  listing_type: z.enum(LISTING_TYPES).default("product"),
  price: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100_000_000), {
      message: "invalid_price",
    }),
  price_max: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100_000_000), {
      message: "invalid_price",
    }),
  compare_at_price: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100_000_000), {
      message: "invalid_price",
    }),
  stock_quantity: z.coerce
    .number()
    .int("invalid_quantity")
    .min(0, "invalid_quantity")
    .max(1_000_000, "invalid_quantity")
    .default(0),
  sku: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v ? v : null)),
  price_note: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : null)),
  availability: z.enum(AVAILABILITY).optional().or(z.literal("")),
  item_condition: z.enum(ITEM_CONDITIONS).optional().or(z.literal("")),
  brand: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : null)),
  region: z.string().trim().max(60).optional().or(z.literal("")),
  city: z.string().trim().max(60).optional().or(z.literal("")),
  title_en: z.string().trim().max(150).optional(),
  description_en: z.string().trim().max(6000).optional(),
  title_ru: z.string().trim().max(150).optional(),
  description_ru: z.string().trim().max(6000).optional(),
  attributes: z.string().max(4000).optional(),
  status: z.enum(["draft", "pending"]).default("pending"),
});

export const addressSchema = z.object({
  address_id: z.string().max(60).optional(),
  label: z.string().trim().max(60).optional(),
  recipient: z.string().trim().min(2, "required").max(120),
  phone: z.string().trim().min(6, "required").max(40),
  region: z.string().trim().min(1, "required").max(60),
  city: z.string().trim().min(1, "required").max(60),
  line1: z.string().trim().min(5, "required").max(200),
  line2: z.string().trim().max(120).optional(),
  postal_code: z.string().trim().max(20).optional(),
  is_default: z.string().optional(),
});

export const checkoutSchema = z.object({
  full_name: z.string().trim().min(2, "required").max(120),
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
  phone: z.string().trim().min(6, "required").max(40),
  address_id: z.string().max(60).optional(),
  region: z.string().trim().max(60).optional(),
  city: z.string().trim().max(60).optional(),
  line1: z.string().trim().max(200).optional(),
  line2: z.string().trim().max(120).optional(),
  postal_code: z.string().trim().max(20).optional(),
  address_label: z.string().trim().max(60).optional(),
  save_address: z.string().optional(),
  delivery_method: z.enum(DELIVERY_METHODS),
  payment_method: z.enum(PAYMENT_METHODS),
  note: z.string().trim().max(1000).optional(),
});

export const orderStatusSchema = z.object({
  seller_order_id: z.string().min(10).max(60),
  next: z.enum(["confirmed", "processing", "shipped", "delivered", "cancelled"]),
  note: z.string().trim().max(1000).optional(),
});

export const cancelOrderSchema = z.object({
  order_id: z.string().min(10).max(60),
  reason: z.string().trim().max(300).optional(),
});

export const inquirySchema = z.object({
  listing_id: z.string().min(10).max(60),
  name: z.string().trim().min(2, "required").max(120),
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  message: z.string().trim().min(10, "too_short").max(3000),
});

export const reportSchema = z.object({
  listing_id: z.string().min(10).max(60),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(2000).optional(),
  email: optionalEmail,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "required").max(120),
  email: z.string().trim().toLowerCase().email("invalid_email").max(200),
  subject: z.string().trim().min(3, "required").max(150),
  message: z.string().trim().min(10, "too_short").max(4000),
});

export const categorySchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .min(2, "required")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "slug_invalid"),
  parent_id: z
    .string()
    .optional()
    .transform((v) => (v && v !== "none" ? v : null)),
  icon: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.coerce.boolean().default(true),
  name_ka: z.string().trim().min(1, "required").max(80),
  name_en: z.string().trim().min(1, "required").max(80),
  name_ru: z.string().trim().min(1, "required").max(80),
});

export const bannerSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(200).optional(),
  cta_label: z.string().trim().max(60).optional(),
  href: z.string().trim().max(300).optional(),
  placement: z.enum(["home_hero", "home_promo", "seller_sidebar"]).default("home_hero"),
  sort_order: z.coerce.number().int().min(0).max(99).default(0),
  is_active: z.coerce.boolean().default(true),
});

export const adSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(200).optional(),
  href: z.string().trim().max(300).optional(),
  placement: z.enum(["home_mid", "search_sidebar", "footer"]).default("home_mid"),
  sort_order: z.coerce.number().int().min(0).max(99).default(0),
  is_active: z.coerce.boolean().default(true),
});

export const settingsSchema = z.record(z.string().max(100), z.string().max(2000));

export type ActionState = {
  ok: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, string>;
};

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
