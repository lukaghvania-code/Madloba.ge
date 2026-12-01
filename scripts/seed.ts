/**
 * Seed the marketplace with demonstration content.
 *
 *   npm run db:seed        (only when the database is empty)
 *   npm run db:reset       (drops all rows and re-seeds)
 *
 * All content is flagged is_demo = 1 and the UI labels it as demonstration
 * content. Accounts:
 *   admin@bazari.ge      / Admin1234!   (administrator)
 *   customer@bazari.ge   / Demo1234!    (customer)
 *   seller@bazari.ge     / Demo1234!    (seller — Mobile Plus)
 *   <seller-slug>@bazari.ge / Demo1234! (each demo seller)
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { productArt, logoArt, coverArt, type ArtKind } from "../lib/demo-art.ts";

const ROOT = process.cwd();
const DB_DIR = process.env.DATABASE_DIR
  ? path.resolve(ROOT, process.env.DATABASE_DIR)
  : path.join(ROOT, "data");
const DB_FILE = process.env.DATABASE_FILE
  ? path.resolve(ROOT, process.env.DATABASE_FILE)
  : path.join(DB_DIR, "marketplace.db");

const reset = process.argv.includes("--reset");

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec(fs.readFileSync(path.join(ROOT, "db", "migrations", "0001_init.sql"), "utf8"));
db.exec(fs.readFileSync(path.join(ROOT, "db", "migrations", "0002_commerce.sql"), "utf8"));

// Additive commerce columns (kept in sync with lib/db.ts).
for (const sql of [
  "ALTER TABLE listings ADD COLUMN stock_quantity INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE listings ADD COLUMN compare_at_price REAL",
  "ALTER TABLE listings ADD COLUMN sku TEXT",
  "ALTER TABLE seller_profiles ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'pending'",
]) {
  try {
    db.exec(sql);
  } catch {
    /* column already exists */
  }
}

const existing = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
if (existing.c > 0 && !reset) {
  console.log("Database already contains data. Use `npm run db:reset` to reseed.");
  process.exit(0);
}

if (reset) {
  const tables = [
    "notifications", "payments", "order_events", "order_items", "seller_orders", "orders",
    "addresses", "cart_items", "carts",
    "admin_activity_logs", "contact_messages", "site_settings", "featured_listings",
    "banners", "advertisements", "reviews", "listing_reports", "inquiries",
    "referral_clicks", "seller_views", "listing_views", "recently_viewed",
    "seller_follows", "favorites", "listing_attributes", "listing_images",
    "listings", "seller_verifications", "seller_profiles", "category_translations",
    "categories", "login_attempts", "password_reset_tokens", "sessions", "users", "images",
  ];
  for (const table of tables) db.exec(`DELETE FROM ${table}`);
  console.log("Cleared existing data.");
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

let seedState = 42;
function rand() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
function randInt(min: number, max: number) {
  return Math.floor(rand() * (max - min + 1)) + min;
}
function daysAgo(days: number, hourOffset = 0) {
  const d = new Date(Date.now() - days * 86400000 + hourOffset * 3600000);
  return d.toISOString();
}
function visitor(seed: number) {
  return crypto.createHash("sha256").update(`seed-${seed}`).digest("hex").slice(0, 32);
}

function insertImage(svg: string, id: string) {
  const buffer = Buffer.from(svg, "utf8");
  db.prepare(`INSERT INTO images (id, mime, data, size, created_at) VALUES (?, ?, ?, ?, ?)`).run(
    id,
    "image/svg+xml",
    buffer,
    buffer.length,
    daysAgo(90),
  );
  return id;
}

function insertUser(
  id: string,
  email: string,
  fullName: string,
  role: "customer" | "seller" | "admin",
  password: string,
  createdDaysAgo = 120,
) {
  db.prepare(
    `INSERT INTO users (id, email, password_hash, full_name, phone, role, status, locale, contact_prefs, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', 'ka', ?, ?, ?)`,
  ).run(
    id,
    email,
    hashPassword(password),
    fullName,
    "+995 555 00 00 00",
    role,
    JSON.stringify({ email: true, phone: true, whatsapp: true }),
    daysAgo(createdDaysAgo),
    daysAgo(1),
  );
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

const brandLogo = insertImage(logoArt("Bazari", "bazari-brand"), "img_brand_logo");
void brandLogo;

const heroBanner1 = insertImage(coverArt("banner-batumi", 2), "img_banner_1");
const heroBanner2 = insertImage(coverArt("banner-furniture", 0), "img_banner_2");
const promoBanner = insertImage(coverArt("banner-service", 4), "img_banner_3");
const adImage = insertImage(coverArt("ad-seller", 1), "img_ad_1");

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

type CatSeed = {
  slug: string;
  icon: ArtKind | string;
  ka: string;
  en: string;
  ru: string;
  children?: CatSeed[];
};

const CATEGORIES: CatSeed[] = [
  {
    slug: "electronics", icon: "tech", ka: "ელექტრონიკა", en: "Electronics", ru: "Электроника",
    children: [
      { slug: "mobile-phones", icon: "tech", ka: "მობილური ტელეფონები", en: "Mobile phones", ru: "Мобильные телефоны" },
      { slug: "computers", icon: "computer", ka: "კომპიუტერები", en: "Computers", ru: "Компьютеры" },
      { slug: "tv-audio", icon: "computer", ka: "ტელევიზორი და აუდიო", en: "TV & audio", ru: "ТВ и аудио" },
      { slug: "accessories", icon: "tech", ka: "აქსესუარები", en: "Accessories", ru: "Аксессуары" },
    ],
  },
  {
    slug: "furniture", icon: "sofa", ka: "ავეჯი", en: "Furniture", ru: "Мебель",
    children: [
      { slug: "sofas", icon: "sofa", ka: "დივნები", en: "Sofas", ru: "Диваны" },
      { slug: "tables", icon: "furniture", ka: "მაგიდები", en: "Tables", ru: "Столы" },
      { slug: "beds", icon: "relax", ka: "საწოლები", en: "Beds", ru: "Кровати" },
      { slug: "wardrobes", icon: "furniture", ka: "კარადები", en: "Wardrobes", ru: "Шкафы" },
    ],
  },
  {
    slug: "home-garden", icon: "lamp", ka: "სახლი და ბაღი", en: "Home & garden", ru: "Дом и сад",
    children: [
      { slug: "kitchen", icon: "food", ka: "სამზარეულო", en: "Kitchen", ru: "Кухня" },
      { slug: "lighting", icon: "lamp", ka: "განათება", en: "Lighting", ru: "Освещение" },
      { slug: "decor", icon: "palette", ka: "დეკორი", en: "Decorations", ru: "Декор" },
      { slug: "garden", icon: "lamp", ka: "ბაღის ტექნიკა", en: "Garden equipment", ru: "Садовая техника" },
    ],
  },
  {
    slug: "fashion", icon: "fashion", ka: "მოდა", en: "Fashion", ru: "Мода",
    children: [
      { slug: "clothing", icon: "fashion", ka: "ტანსაცმელი", en: "Clothing", ru: "Одежда" },
      { slug: "shoes", icon: "fashion", ka: "ფეხსაცმელი", en: "Shoes", ru: "Обувь" },
      { slug: "bags", icon: "briefcase", ka: "ჩანთები", en: "Bags", ru: "Сумки" },
      { slug: "jewelry", icon: "palette", ka: "სამკაულები", en: "Jewelry", ru: "Украшения" },
    ],
  },
  { slug: "beauty-health", icon: "palette", ka: "სილამაზე და ჯანმრთელობა", en: "Beauty & health", ru: "Красота и здоровье" },
  { slug: "automotive", icon: "auto", ka: "ავტომობილები", en: "Automotive", ru: "Авто" },
  { slug: "construction", icon: "build", ka: "მშენებლობა და რემონტი", en: "Construction & repair", ru: "Строительство и ремонт" },
  { slug: "services", icon: "briefcase", ka: "პროფესიონალური სერვისები", en: "Professional services", ru: "Профессиональные услуги" },
  { slug: "food", icon: "food", ka: "რესტორნები და კვება", en: "Restaurants & food", ru: "Рестораны и еда" },
  { slug: "accommodation", icon: "relax", ka: "განთავსება", en: "Accommodation", ru: "Жильё" },
  { slug: "tourism", icon: "compass", ka: "ტურიზმი და აქტივობები", en: "Tourism & activities", ru: "Туризм и активности" },
  { slug: "local-businesses", icon: "store", ka: "ადგილობრივი ბიზნესები", en: "Local businesses", ru: "Местный бизнес" },
  { slug: "handmade", icon: "palette", ka: "ხელნაკეთი", en: "Handmade", ru: "Ручная работа" },
  { slug: "sports-outdoor", icon: "compass", ka: "სპორტი და აქტივობები", en: "Sports & outdoor", ru: "Спорт и отдых" },
];

const categoryIds = new Map<string, string>();

function insertCategory(seed: CatSeed, parentSlug: string | null, order: number) {
  const id = `cat_${seed.slug}`;
  db.prepare(
    `INSERT INTO categories (id, slug, parent_id, icon, sort_order, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
  ).run(
    id,
    seed.slug,
    parentSlug ? categoryIds.get(parentSlug)! : null,
    seed.icon,
    order,
    daysAgo(90),
  );
  categoryIds.set(seed.slug, id);
  const insertName = db.prepare(
    `INSERT INTO category_translations (category_id, locale, name) VALUES (?, ?, ?)`,
  );
  insertName.run(id, "ka", seed.ka);
  insertName.run(id, "en", seed.en);
  insertName.run(id, "ru", seed.ru);
  seed.children?.forEach((child, index) => insertCategory(child, seed.slug, index + 1));
}

CATEGORIES.forEach((cat, index) => insertCategory(cat, null, index + 1));

/* ------------------------------------------------------------------ */
/* Sellers                                                             */
/* ------------------------------------------------------------------ */

type SellerSeed = {
  slug: string;
  business: string;
  legal: string;
  type: string;
  region: string;
  city: string;
  address: string;
  phone: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  description: string;
  hours: string;
  areas: string;
  verification: "verified" | "pending" | "unverified" | "rejected";
  art: ArtKind;
  days: number;
};

const SELLERS: SellerSeed[] = [
  {
    slug: "mobile-plus", business: "Mobile Plus", legal: "შპს მობილ პლუსი", type: "online_store",
    region: "tbilisi", city: "tbilisi", address: "ყაზბეგის გამზირი 24", phone: "+995 322 55 10 10",
    website: "https://mobileplus.example.ge", instagram: "mobileplus.ge",
    description:
      "ოფიციალური გარანტიით მობილური ტელეფონები და აქსესუარები. მაღაზია თბილისში, მიწოდება მთელი საქართველოს მასშტაბით.\n\nAuthorised smartphones and accessories with official warranty. Store in Tbilisi, delivery across Georgia.",
    hours: "ორშ–შაბ 10:00–20:00, კვ 11:00–18:00", areas: "თბილისი, რუსთავი, მცხეთა",
    verification: "verified", art: "tech", days: 210,
  },
  {
    slug: "furniture-house", business: "Furniture House", legal: "შპს ავეჯის სახლი", type: "retail_store",
    region: "tbilisi", city: "saburtalo", address: "ვაჟა-ფშაველას გამზ. 71", phone: "+995 322 41 22 33",
    website: "https://furniturehouse.example.ge", facebook: "furniturehousege",
    description:
      "თანამედროვე ავეჯი სახლისა და ოფისისთვის. ჩვენივე ავეჯის საამქრო და ინდივიდუალური შეკვეთები.\n\nContemporary furniture for home and office, made in our own workshop with custom sizing available.",
    hours: "ორშ–შაბ 10:00–19:00", areas: "თბილისი და შემოგარენი",
    verification: "verified", art: "sofa", days: 190,
  },
  {
    slug: "batumi-tech", business: "Batumi Tech", legal: "შპს ბათუმი ტექ", type: "company",
    region: "adjara", city: "batumi", address: "ჭავჭავაძის 45", phone: "+995 422 27 44 55",
    website: "https://batumitech.example.ge",
    description:
      "კომპიუტერული ტექნიკა და ელექტრონიკა ბათუმში. ლეპტოპების შეკეთება და კონსულტაცია ადგილზე.\n\nComputers and electronics in Batumi, with on-site laptop repair and advice.",
    hours: "ორშ–შაბ 09:30–19:00", areas: "ბათუმი, ქობულეთი",
    verification: "unverified", art: "computer", days: 120,
  },
  {
    slug: "clay-studio", business: "Clay Studio", legal: "თიხის სახელოსნო", type: "independent_individual",
    region: "mtskheta-mtianeti", city: "mtskheta", address: "სამება, სახელოსნოს ქუჩა 3", phone: "+995 599 31 22 11",
    instagram: "claystudio.ge",
    description:
      "ხელნაკეთი კერამიკა მცხეთიდან. ყოველი ნივთი ხელით იძერწება და იწვება ტრადიციული მეთოდით.\n\nHand-thrown ceramics from Mtskheta. Every piece is shaped and fired by hand using traditional methods.",
    hours: "სამ–კვ 11:00–18:00", areas: "მცხეთა, თბილისი",
    verification: "verified", art: "palette", days: 160,
  },
  {
    slug: "sun-beauty", business: "Sun Beauty Studio", legal: "მზის სილამაზის სტუდია", type: "service_provider",
    region: "tbilisi", city: "vake", address: "აბაშიძის 15", phone: "+995 555 77 33 22",
    instagram: "sunbeauty.tbilisi",
    description:
      "სილამაზის სტუდია ვაკეში: კოსმეტოლოგია, თმის დიზაინი და საქორწილო ვიზაჟი. წინასწარი ჩაწერით.\n\nBeauty studio in Vake: skin care, hair styling and bridal makeup. By appointment.",
    hours: "ორშ–შაბ 10:00–20:00", areas: "თბილისი",
    verification: "pending", art: "palette", days: 40,
  },
  {
    slug: "caucasus-wine", business: "Caucasus Wine Cellar", legal: "შპს კავკასიური მარანი", type: "company",
    region: "kakheti", city: "telavi", address: "შუმბათის ქუჩა 8", phone: "+995 350 22 11 44",
    website: "https://caucasuswine.example.ge", facebook: "caucasuswinecellar",
    description:
      "ოჯახური მარანი თელავში. ქვევრის ღვინოები მცირე პარტიებით და დეგუსტაციები მარანში.\n\nFamily winery in Telavi producing small-batch qvevri wines, with tastings in the cellar.",
    hours: "ორშ–შაბ 10:00–18:00", areas: "თელავი, თბილისი",
    verification: "verified", art: "bottle", days: 240,
  },
  {
    slug: "auto-pro", business: "Auto Pro", legal: "შპს ავტო პრო", type: "registered_business",
    region: "kvemo-kartli", city: "rustavi", address: "მეგობრობის გამზ. 12", phone: "+995 341 24 55 66",
    website: "https://autopro.example.ge",
    description:
      "ავტოსერვისი რუსთავში: დიაგნოსტიკა, საბურავები და დეტეილინგი. სამუშაოები ხდება წინასწარი შეთანხმებით.\n\nAuto service in Rustavi: diagnostics, tyres and detailing, scheduled in advance.",
    hours: "ორშ–შაბ 09:00–18:00, კვ 10:00–15:00", areas: "რუსთავი, თბილისი",
    verification: "verified", art: "auto", days: 150,
  },
  {
    slug: "build-master", business: "Build Master", legal: "ი/მ მშენებელი მაესტრო", type: "individual_entrepreneur",
    region: "imereti", city: "kutaisi", address: "წერეთლის 88", phone: "+995 431 25 66 77",
    description:
      "სარემონტო სამუშაოები ქუთაისში: აბაზანის მოწყობა, კაფელის დაგება და შეღებვა. ფასი კვადრატულ მეტრზე.\n\nRenovation work in Kutaisi: bathrooms, tiling and painting, priced per square metre.",
    hours: "ორშ–შაბ 08:00–18:00", areas: "ქუთაისი, სამტრედია, ზესტაფონი",
    verification: "unverified", art: "build", days: 95,
  },
  {
    slug: "seaside-apartments", business: "Seaside Apartments", legal: "შპს ზღვისპირა აპარტამენტები", type: "company",
    region: "adjara", city: "batumi", address: "ხიმშიაშვილის 33", phone: "+995 422 88 11 22",
    website: "https://seasideapartments.example.ge", instagram: "seaside.batumi",
    description:
      "აპარტამენტები ბათუმის ზღვისპირა უბანში. ღამის ფასი მოცემულია ოთახზე, მინიმუმ ორი ღამე.\n\nApartments near the Batumi seafront. Nightly rates per apartment, two-night minimum.",
    hours: "მიღება 24/7", areas: "ბათუმი, ქობულეთი",
    verification: "verified", art: "relax", days: 300,
  },
  {
    slug: "green-garden", business: "Green Garden", legal: "შპს მწვანე ბაღი", type: "retail_store",
    region: "samegrelo", city: "zugdidi", address: "თამარ მეფის 5", phone: "+995 415 22 33 44",
    facebook: "greengardenzugdidi",
    description:
      "ბაღის მცენარეები, ავეჯი და განათება. მცენარეების მოვლის კონსულტაცია ადგილზე.\n\nGarden plants, furniture and lighting, with on-site advice on plant care.",
    hours: "ორშ–შაბ 09:00–18:00", areas: "ზუგდიდი, ფოთი",
    verification: "unverified", art: "lamp", days: 70,
  },
  {
    slug: "tbilisi-bikes", business: "Tbilisi Bikes", legal: "შპს თბილისი ბაიქსი", type: "online_store",
    region: "tbilisi", city: "didube", address: "წერეთლის გამზ. 116", phone: "+995 322 66 77 88",
    website: "https://tbilisibikes.example.ge", instagram: "tbilisibikes",
    description:
      "ველოსიპედები და აქსესუარები, სერვისი დიდუბეში. აწყობა და პირველი მოვლა შედის ფასში.\n\nBicycles and accessories with a service workshop in Didube. Assembly and first service included.",
    hours: "ორშ–შაბ 10:00–19:00", areas: "თბილისი",
    verification: "verified", art: "compass", days: 130,
  },
  {
    slug: "doll-house", business: "Doll House", legal: "თოჯინების სახლი", type: "independent_individual",
    region: "shida-kartli", city: "gori", address: "სტალინის გამზ. 19", phone: "+995 370 11 22 33",
    instagram: "dollhouse.gori",
    description:
      "ხელნაკეთი თოჯინები და ნაბდის სათამაშოები ბავშვებისთვის. ინდივიდუალური შეკვეთებიც მიიღება.\n\nHandmade dolls and felted toys for children. Custom orders welcome.",
    hours: "სამ–კვ 11:00–17:00", areas: "გორი, თბილისი",
    verification: "pending", art: "palette", days: 25,
  },
];

const sellerIds = new Map<string, string>();
const sellerImage = new Map<string, { logo: string; cover: string }>();

SELLERS.forEach((seller, index) => {
  const sellerId = `sel_${seller.slug}`;
  sellerIds.set(seller.slug, sellerId);
  const userId = `usr_${seller.slug}`;
  const logo = insertImage(logoArt(seller.business, seller.slug), `img_logo_${seller.slug}`);
  const cover = insertImage(coverArt(seller.slug, index), `img_cover_${seller.slug}`);
  sellerImage.set(seller.slug, { logo, cover });

  insertUser(userId, `${seller.slug}@bazari.ge`, seller.business, "seller", "Demo1234!", seller.days);
  db.prepare(
    `INSERT INTO seller_profiles (
       id, user_id, slug, business_name, seller_type, description, legal_name, tax_id,
       logo_image_id, cover_image_id, phone, whatsapp, email, website, facebook, instagram,
       region, city, address, service_areas, hours_json, verification_status, verified_at,
       approval_status, status, is_demo, profile_views, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 'active', 1, ?, ?, ?)`,
  ).run(
    sellerId,
    userId,
    seller.slug,
    seller.business,
    seller.type,
    seller.description,
    seller.legal,
    seller.type === "independent_individual" ? null : `405${randInt(100000, 999999)}`,
    logo,
    cover,
    seller.phone,
    null,
    `${seller.slug}@bazari.ge`,
    null,
    null,
    null,
    seller.region,
    seller.city,
    seller.address,
    seller.areas,
    JSON.stringify({ text: seller.hours }),
    seller.verification,
    seller.verification === "verified" ? daysAgo(Math.max(1, seller.days - 20)) : null,
    randInt(80, 900),
    daysAgo(seller.days),
    daysAgo(1),
  );

  if (seller.verification === "verified") {
    db.prepare(
      `INSERT INTO seller_verifications (id, seller_id, status, legal_name, tax_id, contact_note,
         document_note, submitted_at, reviewed_at, decision_note)
       VALUES (?, ?, 'approved', ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      `ver_${seller.slug}`,
      sellerId,
      seller.legal,
      `405${randInt(100000, 999999)}`,
      seller.phone,
      "Business registration extract attached during review.",
      daysAgo(Math.max(2, seller.days - 25)),
      daysAgo(Math.max(1, seller.days - 20)),
      "Business details confirmed with the public registry extract.",
    );
  }
  if (seller.verification === "pending") {
    db.prepare(
      `INSERT INTO seller_verifications (id, seller_id, status, legal_name, tax_id, contact_note,
         document_note, submitted_at)
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)`,
    ).run(
      `ver_${seller.slug}`,
      sellerId,
      seller.legal,
      seller.type === "independent_individual" ? "ID 0102xxxxxxx" : `405${randInt(100000, 999999)}`,
      seller.phone,
      "Submitted through the seller dashboard.",
      daysAgo(Math.max(1, Math.floor(seller.days / 2))),
    );
  }
});

insertUser("usr_admin", "admin@bazari.ge", "Nino Administrator", "admin", "Admin1234!", 300);
insertUser("usr_customer", "customer@bazari.ge", "Giorgi Customer", "customer", "Demo1234!", 80);
insertUser("usr_customer2", "ana@bazari.ge", "Ana Tsiklauri", "customer", "Demo1234!", 40);

/* ------------------------------------------------------------------ */
/* Listings                                                            */
/* ------------------------------------------------------------------ */

type ListingSeed = {
  slug: string;
  seller: string;
  category: string;
  type: "product" | "service" | "accommodation" | "business" | "restaurant" | "event";
  art: ArtKind;
  title: string;
  titleEn: string;
  titleRu: string;
  desc: string;
  descEn: string;
  descRu: string;
  price: number | null;
  priceMax?: number;
  priceNote?: string;
  availability?: string;
  condition?: string;
  brand?: string;
  region: string;
  city: string;
  attrs: [string, string][];
  featured?: boolean;
  views: number;
  clicks: number;
  days: number;
};

const L: ListingSeed[] = [
  {
    slug: "iphone-15-pro-256gb", seller: "mobile-plus", category: "mobile-phones", type: "product", art: "tech",
    title: "iPhone 15 Pro 256GB", titleEn: "iPhone 15 Pro 256GB", titleRu: "iPhone 15 Pro 256GB",
    desc: "ახალი iPhone 15 Pro, 256GB, ტიტანის კორპუსი. ოფიციალური გარანტია 12 თვე და ადგილზე გააქტიურება მაღაზიაში.\n\nფასი მოცემულია ერთ ერთეულზე; ფერების ხელმისაწვდომობა დროთა განმავლობაში იცვლება.",
    descEn: "Brand-new iPhone 15 Pro, 256GB, titanium finish. Comes with a 12-month official warranty and in-store activation.\n\nPrice is per unit; colour availability changes over time.",
    descRu: "Новый iPhone 15 Pro, 256 GB, титановый корпус. Официальная гарантия 12 месяцев и активация в магазине.\n\nЦена за единицу; наличие цветов меняется.",
    price: 3190, condition: "new", brand: "Apple", availability: "in_stock",
    region: "tbilisi", city: "tbilisi", featured: true, views: 1420, clicks: 168, days: 6,
    attrs: [["მეხსიერება", "256 GB"], ["ეკრანი", "6.1\" Super Retina XDR"], ["გარანტია", "12 თვე"], ["მდგომარეობა", "ახალი"]],
  },
  {
    slug: "samsung-galaxy-s24-ultra", seller: "mobile-plus", category: "mobile-phones", type: "product", art: "tech",
    title: "Samsung Galaxy S24 Ultra 512GB", titleEn: "Samsung Galaxy S24 Ultra 512GB", titleRu: "Samsung Galaxy S24 Ultra 512GB",
    desc: "Galaxy S24 Ultra 512GB, S-Pen-ით და ოფიციალური გარანტიით. ხელმისაწვდომია შავ და ვერცხლისფერ ვარიანტებში.",
    descEn: "Galaxy S24 Ultra 512GB with S-Pen and official warranty. Available in black and silver.",
    descRu: "Galaxy S24 Ultra 512 GB с S-Pen и официальной гарантией. Доступен в чёрном и серебристом цвете.",
    price: 2790, condition: "new", brand: "Samsung", availability: "in_stock",
    region: "tbilisi", city: "tbilisi", views: 890, clicks: 96, days: 12,
    attrs: [["მეხსიერება", "512 GB"], ["კამერა", "200 MP"], ["გარანტია", "12 თვე"]],
  },
  {
    slug: "xiaomi-redmi-note-13", seller: "mobile-plus", category: "mobile-phones", type: "product", art: "tech",
    title: "Xiaomi Redmi Note 13 128GB", titleEn: "Xiaomi Redmi Note 13 128GB", titleRu: "Xiaomi Redmi Note 13 128GB",
    desc: "ბიუჯეტური ტელეფონი ყოველდღიური მოხმარებისთვის — 128GB მეხსიერება და 5000 mAh ბატარეა. მაღაზიაში ხელზე გატანა შესაძლებელია.",
    descEn: "Everyday budget phone with 128GB storage and a 5000 mAh battery. Available for in-store pickup.",
    descRu: "Бюджетный телефон на каждый день: 128 ГБ памяти и батарея 5000 мАч. Можно забрать в магазине.",
    price: 610, condition: "new", brand: "Xiaomi", availability: "in_stock",
    region: "tbilisi", city: "tbilisi", views: 640, clicks: 71, days: 21,
    attrs: [["მეხსიერება", "128 GB"], ["ბატარეა", "5000 mAh"]],
  },
  {
    slug: "airpods-pro-2", seller: "mobile-plus", category: "accessories", type: "product", art: "tech",
    title: "AirPods Pro 2 (USB-C)", titleEn: "AirPods Pro 2 (USB-C)", titleRu: "AirPods Pro 2 (USB-C)",
    desc: "ორიგინალური AirPods Pro მეორე თაობის, USB-C დატენვით. შემოწმებადი სერიული ნომრით.",
    descEn: "Genuine second-generation AirPods Pro with USB-C charging. Serial number can be verified in store.",
    descRu: "Оригинальные AirPods Pro второго поколения с зарядкой USB-C. Серийный номер можно проверить в магазине.",
    price: 520, condition: "new", brand: "Apple", availability: "in_stock",
    region: "tbilisi", city: "tbilisi", views: 510, clicks: 64, days: 9,
    attrs: [["ტიპი", "უსადენო საყურეები"], ["დატენვა", "USB-C"]],
  },
  {
    slug: "oslo-three-seat-sofa", seller: "furniture-house", category: "sofas", type: "product", art: "sofa",
    title: "დივანი Oslo, 3 ადგილი", titleEn: "Oslo three-seat sofa", titleRu: "Диван Oslo, 3 места",
    desc: "სკანდინავიური სტილის სამადგილიანი დივანი, ხის ჩარჩოთი და მოსახსნელი ზეწრებით. ზომები: 220 × 92 × 84 სმ.\n\nმიწოდება თბილისში შედის ფასში; რეგიონებში ფასი განისაზღვრება მანძილის მიხედვით.",
    descEn: "Scandinavian-style three-seat sofa on a solid wood frame with removable covers. Dimensions 220 × 92 × 84 cm.\n\nDelivery within Tbilisi is included; regional delivery is quoted by distance.",
    descRu: "Диван в скандинавском стиле на деревянном каркасе со съёмными чехлами. Размеры 220 × 92 × 84 см.\n\nДоставка по Тбилиси включена, в регионы рассчитывается по расстоянию.",
    price: 1890, condition: "new", availability: "made_to_order", featured: true,
    region: "tbilisi", city: "saburtalo", views: 980, clicks: 112, days: 14,
    attrs: [["ზომა", "220 × 92 × 84 სმ"], ["ჩარჩო", "მასიური ხე"], ["ქსოვილი", "მოსახსნელი ზეწარი"], ["დამზადება", "10–14 დღე"]],
  },
  {
    slug: "oak-dining-table-180", seller: "furniture-house", category: "tables", type: "product", art: "furniture",
    title: "მუხის სასადილო მაგიდა 180 სმ", titleEn: "Oak dining table, 180 cm", titleRu: "Дубовый обеденный стол 180 см",
    desc: "მუხის მასიური სასადილო მაგიდა 180 × 90 სმ, ბუნებრივი ზეთის საფარით. შესაძლებელია სხვა ზომის შეკვეთა.",
    descEn: "Solid oak dining table 180 × 90 cm with a natural oil finish. Custom sizes available to order.",
    descRu: "Обеденный стол из массива дуба 180 × 90 см с натуральным маслом. Возможны другие размеры на заказ.",
    price: 1250, condition: "new", availability: "in_stock",
    region: "tbilisi", city: "saburtalo", views: 430, clicks: 39, days: 30,
    attrs: [["ზომა", "180 × 90 × 76 სმ"], ["მასალა", "მუხა"]],
  },
  {
    slug: "wardrobe-vera-3-door", seller: "furniture-house", category: "wardrobes", type: "product", art: "furniture",
    title: "კარადა Vera, 3 კარი", titleEn: "Wardrobe Vera, 3 doors", titleRu: "Шкаф Vera, 3 двери",
    desc: "სამკარიანი კარადა სარკით და შიდა განათებით. აწყობა ადგილზე შედის ფასში.",
    descEn: "Three-door wardrobe with a mirror and interior lighting. On-site assembly is included.",
    descRu: "Трёхдверный шкаф с зеркалом и внутренней подсветкой. Сборка на месте включена.",
    price: 980, condition: "new", availability: "in_stock",
    region: "tbilisi", city: "saburtalo", views: 310, clicks: 27, days: 44,
    attrs: [["ზომა", "180 × 60 × 220 სმ"], ["სარკე", "დიახ"]],
  },
  {
    slug: "bed-frame-luna-160", seller: "furniture-house", category: "beds", type: "product", art: "relax",
    title: "საწოლის ჩარჩო Luna 160×200", titleEn: "Bed frame Luna 160×200", titleRu: "Каркас кровати Luna 160×200",
    desc: "რბილი თავსაფრით აწყობილი საწოლის ჩარჩო 160 × 200 სმ. მატრასი ცალკე იყიდება.",
    descEn: "Upholstered bed frame with a padded headboard, 160 × 200 cm. Mattress sold separately.",
    descRu: "Мягкий каркас кровати с изголовьем, 160 × 200 см. Матрас продаётся отдельно.",
    price: 1120, condition: "new", availability: "in_stock",
    region: "tbilisi", city: "saburtalo", views: 280, clicks: 22, days: 38,
    attrs: [["ზომა", "160 × 200 სმ"], ["მატრასი", "ცალკე"]],
  },
  {
    slug: "macbook-air-m2-13", seller: "batumi-tech", category: "computers", type: "product", art: "computer",
    title: "MacBook Air M2 13\" 256GB", titleEn: "MacBook Air M2 13\" 256GB", titleRu: "MacBook Air M2 13\" 256GB",
    desc: "MacBook Air M2, 8GB RAM, 256GB SSD. გამოყენებული, კარგ მდგომარეობაში, ბატარეის ცვეთა 92%.\n\nაუცილებელია ადგილზე შემოწმება ბათუმის მაღაზიაში.",
    descEn: "MacBook Air M2 with 8GB RAM and 256GB SSD. Used, good condition, battery health 92%.\n\nIn-person inspection at the Batumi shop is required.",
    descRu: "MacBook Air M2, 8 ГБ RAM, 256 ГБ SSD. Б/у в хорошем состоянии, износ батареи 8%.\n\nПроверка на месте в магазине Батуми обязательна.",
    price: 2450, condition: "used", brand: "Apple", availability: "in_stock",
    region: "adjara", city: "batumi", views: 720, clicks: 88, days: 11,
    attrs: [["RAM", "8 GB"], ["SSD", "256 GB"], ["მდგომარეობა", "მეორადი"], ["ბატარეა", "92%"]],
  },
  {
    slug: "dell-xps-15", seller: "batumi-tech", category: "computers", type: "product", art: "computer",
    title: "Dell XPS 15 (2023)", titleEn: "Dell XPS 15 (2023)", titleRu: "Dell XPS 15 (2023)",
    desc: "Dell XPS 15, i7-13700H, 16GB RAM, 512GB SSD, 15.6\" OLED. ახალი, დაუნახავი შეფუთვით.",
    descEn: "Dell XPS 15 with i7-13700H, 16GB RAM, 512GB SSD and a 15.6\" OLED display. New, sealed.",
    descRu: "Dell XPS 15, i7-13700H, 16 ГБ RAM, 512 ГБ SSD, 15.6\" OLED. Новый, в заводской упаковке.",
    price: 3100, condition: "new", brand: "Dell", availability: "in_stock",
    region: "adjara", city: "batumi", views: 380, clicks: 41, days: 25,
    attrs: [["პროცესორი", "i7-13700H"], ["RAM", "16 GB"], ["ეკრანი", "15.6\" OLED"]],
  },
  {
    slug: "lg-oled-55", seller: "batumi-tech", category: "tv-audio", type: "product", art: "computer",
    title: "LG OLED evo 55\" C3", titleEn: "LG OLED evo 55\" C3", titleRu: "LG OLED evo 55\" C3",
    desc: "55-დიუმიანი OLED ტელევიზორი 4K გარჩევადობით და 120Hz პანელით. კედელზე დამაგრება შესაძლებელია დამატებით.",
    descEn: "55-inch 4K OLED TV with a 120Hz panel. Wall mounting available at an extra cost.",
    descRu: "55-дюймовый 4K OLED телевизор с панелью 120 Гц. Настенное крепление — за доплату.",
    price: 2200, condition: "new", brand: "LG", availability: "on_request",
    region: "adjara", city: "batumi", views: 260, clicks: 19, days: 33,
    attrs: [["ეკრანი", "55\""], ["გარჩევადობა", "4K"], ["სიხშირე", "120 Hz"]],
  },
  {
    slug: "gaming-pc-ryzen-7", seller: "batumi-tech", category: "computers", type: "product", art: "computer",
    title: "სათამაშო კომპიუტერი Ryzen 7 + RTX 4070", titleEn: "Gaming PC Ryzen 7 + RTX 4070", titleRu: "Игровой ПК Ryzen 7 + RTX 4070",
    desc: "აწყობილი სათამაშო კომპიუტერი: Ryzen 7 5800X, RTX 4070, 32GB RAM, 1TB NVMe. აწყობილია ჩვენს სერვისში, 12 თვის გარანტიით.",
    descEn: "Pre-built gaming PC: Ryzen 7 5800X, RTX 4070, 32GB RAM, 1TB NVMe. Assembled in our workshop with a 12-month warranty.",
    descRu: "Собранный игровой ПК: Ryzen 7 5800X, RTX 4070, 32 ГБ RAM, 1 ТБ NVMe. Сборка в нашем сервисе, гарантия 12 месяцев.",
    price: 2750, condition: "new", availability: "made_to_order",
    region: "adjara", city: "batumi", views: 340, clicks: 30, days: 17,
    attrs: [["CPU", "Ryzen 7 5800X"], ["GPU", "RTX 4070"], ["RAM", "32 GB"], ["გარანტია", "12 თვე"]],
  },
  {
    slug: "clay-wine-jug", seller: "clay-studio", category: "decor", type: "product", art: "palette",
    title: "ხელნაკეთი თიხის ღვინის დოქი", titleEn: "Hand-thrown clay wine jug", titleRu: "Глиняный кувшин для вина, ручная работа",
    desc: "ხელით ნაძერწი თიხის დოქი, 2 ლიტრი. ყოველი ნივთი უნიკალურია ფორმითა და მინანქრის ფერით.",
    descEn: "Hand-thrown clay wine jug, 2 litres. Each piece is unique in shape and glaze colour.",
    descRu: "Кувшин ручной работы из глины, 2 литра. Каждое изделие уникально по форме и цвету глазури.",
    price: 145, condition: "handmade", availability: "made_to_order", featured: true,
    region: "mtskheta-mtianeti", city: "mtskheta", views: 470, clicks: 52, days: 7,
    attrs: [["მოცულობა", "2 ლ"], ["მასალა", "თიხა"], ["დამზადება", "5–7 დღე"]],
  },
  {
    slug: "ceramic-dinner-set-6", seller: "clay-studio", category: "kitchen", type: "product", art: "food",
    title: "კერამიკული სასადილო ნაკრები, 6 პირისთვის", titleEn: "Ceramic dinner set for six", titleRu: "Керамический набор посуды на шесть персон",
    desc: "18 ნაწილისგან შემდგარი კერამიკული ნაკრები: 6 თეფში, 6 წვრილი თეფში და 6 ჯამი. გამოსაცხობად და სარეცხ მანქანაში დასაბანად გამოსადეგი.",
    descEn: "An 18-piece ceramic set: six dinner plates, six side plates and six bowls. Oven and dishwasher safe.",
    descRu: "Набор из 18 предметов: 6 тарелок, 6 маленьких тарелок и 6 мисок. Подходит для духовки и посудомоечной машины.",
    price: 320, condition: "handmade", availability: "in_stock",
    region: "mtskheta-mtianeti", city: "mtskheta", views: 230, clicks: 17, days: 26,
    attrs: [["ნაწილები", "18"], ["მასალა", "კერამიკა"]],
  },
  {
    slug: "clay-vase-kolkheti", seller: "clay-studio", category: "decor", type: "product", art: "palette",
    title: "ვაზა „კოლხეთი“", titleEn: "Vase “Kolkheti”", titleRu: "Ваза «Колхети»",
    desc: "მაღალი დეკორატიული ვაზა, 38 სმ. ხელით მოხატული მინანქრით.",
    descEn: "Tall decorative vase, 38 cm, with hand-painted glaze.",
    descRu: "Высокая декоративная ваза, 38 см, с ручной росписью по глазури.",
    price: 95, condition: "handmade", availability: "in_stock",
    region: "mtskheta-mtianeti", city: "mtskheta", views: 180, clicks: 12, days: 19,
    attrs: [["სიმაღლე", "38 სმ"]],
  },
  {
    slug: "hydrafacial-session", seller: "sun-beauty", category: "beauty-health", type: "service", art: "palette",
    title: "ჰიდრაფეიშალ პროცედურა", titleEn: "HydraFacial treatment", titleRu: "Процедура HydraFacial",
    desc: "60-წუთიანი ჰიდრაფეიშალ პროცედურა სახის ღრმა წმენდითა და დატენიანებით. ფასი ერთ პროცედურაზე, წინასწარი ჩაწერით.",
    descEn: "A 60-minute HydraFacial with deep cleansing and hydration. Price per session, by appointment.",
    descRu: "60-минутная процедура HydraFacial с глубокой очисткой и увлажнением. Цена за сеанс, по записи.",
    price: 120, availability: "available",
    region: "tbilisi", city: "vake", views: 320, clicks: 44, days: 5,
    attrs: [["ხანგრძლივობა", "60 წთ"], ["ჩაწერა", "წინასწარ"]],
  },
  {
    slug: "haircut-styling", seller: "sun-beauty", category: "beauty-health", type: "service", art: "palette",
    title: "თმის შეჭრა და სტილიზაცია", titleEn: "Haircut and styling", titleRu: "Стрижка и укладка",
    desc: "შეჭრა, დაბანა და სტილიზაცია. ფასი დამოკიდებულია თმის სიგრძეზე — ზუსტი ღირებულება განისაზღვრება ვიზიტზე.",
    descEn: "Cut, wash and styling. The final price depends on hair length and is confirmed during the visit.",
    descRu: "Стрижка, мытьё и укладка. Итоговая цена зависит от длины волос и уточняется на месте.",
    price: 45, availability: "available",
    region: "tbilisi", city: "vake", views: 210, clicks: 31, days: 15,
    attrs: [["ხანგრძლივობა", "45 წთ"]],
  },
  {
    slug: "bridal-makeup", seller: "sun-beauty", category: "beauty-health", type: "service", art: "palette",
    title: "საქორწილო ვიზაჟი", titleEn: "Bridal makeup", titleRu: "Свадебный макияж",
    desc: "საქორწილო ვიზაჟი პრობნი მაკიაჟის ჩათვლით. მუშაობა ადგილზე ან სტუდიაში, ღონისძიების დღეს.",
    descEn: "Bridal makeup including a trial session. Available at the studio or on location on the event day.",
    descRu: "Свадебный макияж с пробным сеансом. В студии или на выезде в день мероприятия.",
    price: 250, availability: "available",
    region: "tbilisi", city: "vake", views: 190, clicks: 26, days: 22,
    attrs: [["პრობნი", "შედის"], ["გასვლა", "შეთანხმებით"]],
  },
  {
    slug: "saperavi-reserve-2019", seller: "caucasus-wine", category: "food", type: "product", art: "bottle",
    title: "საფერავი რეზერვი 2019, 6 ბოთლი", titleEn: "Saperavi Reserve 2019, six bottles", titleRu: "Саперави Резерв 2019, 6 бутылок",
    desc: "ქვევრის საფერავი 2019, 6 ბოთლის ყუთი. ღვინო ჩამოსხმულია მარნში, მცირე პარტიით — 900 ბოთლი.",
    descEn: "Qvevri Saperavi 2019 in a six-bottle case. Bottled at the cellar in a small run of 900 bottles.",
    descRu: "Саперави из квеври 2019 года, коробка из 6 бутылок. Разлив в марани, тираж 900 бутылок.",
    price: 210, availability: "in_stock", featured: true,
    region: "kakheti", city: "telavi", views: 560, clicks: 73, days: 8,
    attrs: [["მოსავალი", "2019"], ["მოცულობა", "6 × 0.75 ლ"], ["რეგიონი", "კახეთი"]],
  },
  {
    slug: "wine-tasting-for-two", seller: "caucasus-wine", category: "food", type: "restaurant", art: "bottle",
    title: "ღვინის დეგუსტაცია ორისთვის", titleEn: "Wine tasting for two", titleRu: "Дегустация вина на двоих",
    desc: "ექვსი ღვინის დეგუსტაცია მარანში, ადგილობრივი ყველის თანხლებით. ხანგრძლივობა — 90 წუთი, წინასწარი ჩაწერით.",
    descEn: "A six-wine tasting in the cellar with a local cheese board. 90 minutes, booking required.",
    descRu: "Дегустация шести вин в марани с сырной тарелкой. 90 минут, по предварительной записи.",
    price: 90, availability: "available",
    region: "kakheti", city: "telavi", views: 430, clicks: 61, days: 18,
    attrs: [["ხანგრძლივობა", "90 წთ"], ["პირები", "2"]],
  },
  {
    slug: "rkatsiteli-qvevri-2021", seller: "caucasus-wine", category: "food", type: "product", art: "bottle",
    title: "რქაწითელი ქვევრიდან 2021", titleEn: "Rkatsiteli qvevri 2021", titleRu: "Ркацители из квеври 2021",
    desc: "ქარვისფერი რქაწითელი, ქვევრში დაყენებული, 0.75 ლ. ხელმისაწვდომია მაღაზიაში ან მიწოდებით თბილისში.",
    descEn: "Amber Rkatsiteli aged in qvevri, 0.75 L. Available at the cellar or delivered in Tbilisi.",
    descRu: "Янтарное Ркацители из квеври, 0,75 л. В марани или с доставкой по Тбилиси.",
    price: 65, availability: "in_stock",
    region: "kakheti", city: "telavi", views: 280, clicks: 24, days: 35,
    attrs: [["მოსავალი", "2021"], ["მოცულობა", "0.75 ლ"]],
  },
  {
    slug: "full-car-diagnostics", seller: "auto-pro", category: "automotive", type: "service", art: "auto",
    title: "სრული ავტოდიაგნოსტიკა", titleEn: "Full car diagnostics", titleRu: "Полная диагностика автомобиля",
    desc: "კომპიუტერული დიაგნოსტიკა, სავალი ნაწილის შემოწმება და წერილობითი დასკვნა. ხანგრძლივობა — 60–90 წუთი.",
    descEn: "Computer diagnostics, suspension inspection and a written report. Takes 60–90 minutes.",
    descRu: "Компьютерная диагностика, проверка подвески и письменное заключение. 60–90 минут.",
    price: 80, availability: "available",
    region: "kvemo-kartli", city: "rustavi", views: 350, clicks: 47, days: 10,
    attrs: [["ხანგრძლივობა", "60–90 წთ"], ["დასკვნა", "წერილობითი"]],
  },
  {
    slug: "winter-tyres-205-55-r16", seller: "auto-pro", category: "automotive", type: "product", art: "auto",
    title: "ზამთრის საბურავები 205/55 R16 (კომპლექტი)", titleEn: "Winter tyres 205/55 R16 (set of four)", titleRu: "Зимние шины 205/55 R16 (комплект)",
    desc: "ოთხი ზამთრის საბურავი, 2022 წლის წარმოება, პროტექტორი 7 მმ. დამონტაჟება შესაძლებელია ადგილზე.",
    descEn: "Four winter tyres, manufactured 2022, 7 mm tread remaining. Fitting available on site.",
    descRu: "Четыре зимние шины 2022 года, остаток протектора 7 мм. Установка на месте.",
    price: 640, condition: "used", availability: "in_stock",
    region: "kvemo-kartli", city: "rustavi", views: 240, clicks: 21, days: 28,
    attrs: [["ზომა", "205/55 R16"], ["რაოდენობა", "4"], ["წარმოება", "2022"]],
  },
  {
    slug: "car-detailing-ceramic", seller: "auto-pro", category: "automotive", type: "service", art: "auto",
    title: "დეტეილინგი და კერამიკული დაფარვა", titleEn: "Detailing and ceramic coating", titleRu: "Детейлинг и керамическое покрытие",
    desc: "სრული დეტეილინგი და კერამიკული დაფარვა. ფასი მოცემულია საშუალო ზომის ავტომობილზე, ფინალური ღირებულება განისაზღვრება დათვალიერების შემდეგ.",
    descEn: "Full detailing with ceramic coating. Price shown for a mid-size car; final quote after inspection.",
    descRu: "Полный детейлинг с керамическим покрытием. Цена для автомобиля среднего класса, итог — после осмотра.",
    price: 450, priceMax: 700, availability: "available",
    region: "kvemo-kartli", city: "rustavi", views: 310, clicks: 38, days: 20,
    attrs: [["ხანგრძლივობა", "1–2 დღე"]],
  },
  {
    slug: "bathroom-renovation-sqm", seller: "build-master", category: "construction", type: "service", art: "build",
    title: "აბაზანის რემონტი — კვადრატულ მეტრზე", titleEn: "Bathroom renovation — per m²", titleRu: "Ремонт ванной — за м²",
    desc: "აბაზანის სრული რემონტი: დემონტაჟი, ჰიდროიზოლაცია, კაფელი და სანტექნიკის მონტაჟი. ფასი კვადრატულ მეტრზე, მასალები ცალკე.",
    descEn: "Complete bathroom renovation: demolition, waterproofing, tiling and sanitary installation. Price per m², materials excluded.",
    descRu: "Полный ремонт ванной: демонтаж, гидроизоляция, плитка и сантехника. Цена за м², материалы отдельно.",
    price: 380, availability: "available",
    region: "imereti", city: "kutaisi", views: 420, clicks: 57, days: 13,
    attrs: [["ერთეული", "მ²"], ["მასალები", "ცალკე"], ["ვადა", "10–15 დღე"]],
  },
  {
    slug: "tiling-work-sqm", seller: "build-master", category: "construction", type: "service", art: "build",
    title: "კაფელის დაგება — კვადრატულ მეტრზე", titleEn: "Tiling work — per m²", titleRu: "Укладка плитки — за м²",
    desc: "კედლისა და იატაკის კაფელის დაგება, სწორი და დიაგონალური განლაგებით. სამუშაოს ხარისხის გარანტია 2 წელი.",
    descEn: "Wall and floor tiling with straight or diagonal layouts. Two-year workmanship guarantee.",
    descRu: "Укладка плитки на стены и пол, прямая или диагональная. Гарантия на работу 2 года.",
    price: 45, availability: "available",
    region: "imereti", city: "kutaisi", views: 260, clicks: 33, days: 27,
    attrs: [["ერთეული", "მ²"], ["გარანტია", "2 წელი"]],
  },
  {
    slug: "interior-painting-sqm", seller: "build-master", category: "construction", type: "service", art: "build",
    title: "ინტერიერის შეღებვა — კვადრატულ მეტრზე", titleEn: "Interior painting — per m²", titleRu: "Покраска интерьера — за м²",
    desc: "კედლებისა და ჭერის შეღებვა, ზედაპირის მომზადების ჩათვლით. საღებავი შედის ფასში.",
    descEn: "Wall and ceiling painting including surface preparation. Paint included.",
    descRu: "Покраска стен и потолка с подготовкой поверхности. Краска включена.",
    price: 18, availability: "available",
    region: "imereti", city: "kutaisi", views: 150, clicks: 14, days: 48,
    attrs: [["ერთეული", "მ²"], ["საღებავი", "შედის"]],
  },
  {
    slug: "apartment-near-beach-batumi", seller: "seaside-apartments", category: "accommodation", type: "accommodation", art: "relax",
    title: "ოროთახიანი ბინა ზღვასთან, ბათუმი", titleEn: "Two-room apartment near the beach, Batumi", titleRu: "Двухкомнатная квартира у моря, Батуми",
    desc: "ოროთახიანი ბინა ზღვიდან 150 მეტრში, 4 სტუმრისთვის. ფასი მოცემულია ღამეზე, მინიმუმ ორი ღამე.\n\nჯავშნა და გადახდა ხდება უშუალოდ მასპინძელთან.",
    descEn: "Two-room apartment 150 m from the sea, sleeping four. Rate per night, two-night minimum.\n\nBooking and payment are arranged directly with the host.",
    descRu: "Двухкомнатная квартира в 150 м от моря, до четырёх гостей. Цена за ночь, минимум две ночи.\n\nБронирование и оплата напрямую у хозяина.",
    price: 180, priceNote: "per night", availability: "available", featured: true,
    region: "adjara", city: "batumi", views: 1120, clicks: 154, days: 4,
    attrs: [["სტუმრები", "4"], ["ოთახები", "2"], ["ზღვამდე", "150 მ"], ["მინიმუმ", "2 ღამე"]],
  },
  {
    slug: "studio-sea-view-batumi", seller: "seaside-apartments", category: "accommodation", type: "accommodation", art: "relax",
    title: "სტუდიო ზღვის ხედით", titleEn: "Studio with sea view", titleRu: "Студия с видом на море",
    desc: "სტუდიო 24-ე სართულზე, ზღვის ხედით. 2 სტუმარი, სამზარეულო და აივანი. ფასი ღამეზე.",
    descEn: "Studio on the 24th floor with a sea view, sleeping two, with a kitchenette and balcony. Nightly rate.",
    descRu: "Студия на 24-м этаже с видом на море, до двух гостей, кухня и балкон. Цена за ночь.",
    price: 120, priceNote: "per night", availability: "available",
    region: "adjara", city: "batumi", views: 680, clicks: 82, days: 16,
    attrs: [["სტუმრები", "2"], ["სართული", "24"], ["აივანი", "დიახ"]],
  },
  {
    slug: "villa-with-pool-batumi", seller: "seaside-apartments", category: "accommodation", type: "accommodation", art: "relax",
    title: "ვილა აუზით, 6 სტუმარი", titleEn: "Villa with pool, six guests", titleRu: "Вилла с бассейном, шесть гостей",
    desc: "სამი საძინებელიანი ვილა კერძო აუზით, 6 სტუმრისთვის. ფასი ღამეზე, მინიმუმ სამი ღამე ზაფხულში.",
    descEn: "Three-bedroom villa with a private pool for six guests. Nightly rate, three-night minimum in summer.",
    descRu: "Вилла с тремя спальнями и частным бассейном на шесть гостей. Цена за ночь, летом минимум три ночи.",
    price: 450, priceNote: "per night", availability: "on_request",
    region: "adjara", city: "batumi", views: 520, clicks: 66, days: 31,
    attrs: [["სტუმრები", "6"], ["საძინებელი", "3"], ["აუზი", "კერძო"]],
  },
  {
    slug: "olive-tree-15m", seller: "green-garden", category: "garden", type: "product", art: "lamp",
    title: "ზეთისხილის ხე 1.5 მ", titleEn: "Olive tree, 1.5 m", titleRu: "Оливковое дерево 1,5 м",
    desc: "ზეთისხილის ხე 1.5 მეტრის სიმაღლით, გრილ ადგილას მოყვანილი. მორწყვის ინსტრუქცია მოყვება.",
    descEn: "Olive tree 1.5 m tall, grown in a cool climate. Watering instructions included.",
    descRu: "Оливковое дерево высотой 1,5 м, выращено в прохладном климате. Инструкция по поливу прилагается.",
    price: 180, availability: "in_stock",
    region: "samegrelo", city: "zugdidi", views: 140, clicks: 11, days: 37,
    attrs: [["სიმაღლე", "1.5 მ"], ["ქოთანი", "შედის"]],
  },
  {
    slug: "garden-furniture-set", seller: "green-garden", category: "garden", type: "product", art: "furniture",
    title: "ბაღის ავეჯის კომპლექტი", titleEn: "Garden furniture set", titleRu: "Садовый набор мебели",
    desc: "მაგიდა და ოთხი სკამი, ალუმინის ჩარჩოთი და ტექსტილის საფარით. გარე გამოყენებისთვის.",
    descEn: "Table with four chairs on an aluminium frame with textile covers, made for outdoor use.",
    descRu: "Стол и четыре стула на алюминиевом каркасе с текстильными чехлами для улицы.",
    price: 890, availability: "in_stock",
    region: "samegrelo", city: "zugdidi", views: 190, clicks: 16, days: 42,
    attrs: [["ადგილები", "4"], ["მასალა", "ალუმინი"]],
  },
  {
    slug: "led-garden-lights-10", seller: "green-garden", category: "lighting", type: "product", art: "lamp",
    title: "ბაღის LED განათება, 10 ცალი", titleEn: "LED garden lights, pack of 10", titleRu: "Садовые LED-светильники, 10 шт.",
    desc: "მზის ენერგიაზე მომუშავე ბაღის LED განათება, 10 ცალი. მონტაჟი მარტივია, ბატარეები შედის.",
    descEn: "Solar-powered LED garden lights, pack of ten. Easy to install, batteries included.",
    descRu: "Садовые LED-светильники на солнечных батареях, 10 штук. Простая установка, батарейки включены.",
    price: 140, availability: "in_stock",
    region: "samegrelo", city: "zugdidi", views: 120, clicks: 9, days: 55,
    attrs: [["რაოდენობა", "10"], ["კვება", "მზის ენერგია"]],
  },
  {
    slug: "trek-marlin-7", seller: "tbilisi-bikes", category: "sports-outdoor", type: "product", art: "compass",
    title: "Trek Marlin 7 მთის ველოსიპედი", titleEn: "Trek Marlin 7 mountain bike", titleRu: "Горный велосипед Trek Marlin 7",
    desc: "Trek Marlin 7, ზომა L, 29\" დისკები. ახალი, აწყობილი და მოწმდებული ჩვენს სერვისში, პირველი მოვლა შედის.",
    descEn: "Trek Marlin 7, size L, 29\" wheels. New, assembled and checked in our workshop with first service included.",
    descRu: "Trek Marlin 7, размер L, колёса 29\". Новый, собран и проверен в сервисе, первое ТО включено.",
    price: 1450, condition: "new", brand: "Trek", availability: "in_stock",
    region: "tbilisi", city: "didube", views: 380, clicks: 42, days: 23,
    attrs: [["ზომა", "L"], ["დისკები", "29\""], ["სიჩქარეები", "10"]],
  },
  {
    slug: "city-bike-700c", seller: "tbilisi-bikes", category: "sports-outdoor", type: "product", art: "compass",
    title: "საქალაქო ველოსიპედი 700c", titleEn: "City bike 700c", titleRu: "Городской велосипед 700c",
    desc: "მსუბუქი საქალაქო ველოსიპედი 700c დისკებით, ბარბაგით და კალათით. იდეალურია ქალაქში გადაადგილებისთვის.",
    descEn: "Light city bike with 700c wheels, mudguards and a basket — ideal for getting around town.",
    descRu: "Лёгкий городской велосипед с колёсами 700c, крыльями и корзиной — удобен для города.",
    price: 780, condition: "new", availability: "in_stock",
    region: "tbilisi", city: "didube", views: 210, clicks: 18, days: 34,
    attrs: [["ზომა", "M"], ["დისკები", "700c"]],
  },
  {
    slug: "bike-tune-up", seller: "tbilisi-bikes", category: "services", type: "service", art: "compass",
    title: "ველოსიპედის ტექნიკური მომსახურება", titleEn: "Bicycle service and tune-up", titleRu: "ТО и настройка велосипеда",
    desc: "გადაცემათა კოლოფის რეგულირება, სამუხრუჭე სისტემის შემოწმება და ზეთის შეცვლა. ხანგრძლივობა — 40 წუთი.",
    descEn: "Gear adjustment, brake check and lubrication. About 40 minutes.",
    descRu: "Регулировка передач, проверка тормозов и смазка. Около 40 минут.",
    price: 60, availability: "available",
    region: "tbilisi", city: "didube", views: 160, clicks: 15, days: 29,
    attrs: [["ხანგრძლივობა", "40 წთ"]],
  },
  {
    slug: "handmade-rag-doll-nino", seller: "doll-house", category: "handmade", type: "product", art: "palette",
    title: "ხელნაკეთი თოჯინა „ნინო“", titleEn: "Handmade rag doll “Nino”", titleRu: "Тряпичная кукла «Нино»",
    desc: "ხელნაკეთი თოჯინა ნატურალური ქსოვილისგან, 32 სმ. თმა და კაბა ხელით იკერება, ფერების არჩევანი შესაძლებელია.",
    descEn: "Handmade rag doll in natural fabric, 32 cm. Hair and dress are sewn by hand; colours can be chosen.",
    descRu: "Кукла ручной работы из натуральной ткани, 32 см. Волосы и платье сшиты вручную, цвет на выбор.",
    price: 55, condition: "handmade", availability: "made_to_order",
    region: "shida-kartli", city: "gori", views: 130, clicks: 12, days: 3,
    attrs: [["სიმაღლე", "32 სმ"], ["მასალა", "ბამბა"]],
  },
  {
    slug: "felted-animals-set", seller: "doll-house", category: "handmade", type: "product", art: "palette",
    title: "ნაბდის ცხოველების ნაკრები", titleEn: "Felted wool animal set", titleRu: "Набор валяных животных",
    desc: "სამი ნაბდის ცხოველი ბავშვებისთვის, დამზადებული ბუნებრივი მატყლისგან. უსაფრთხოა 3 წლიდან.",
    descEn: "Three felted wool animals for children, made from natural wool. Safe from age three.",
    descRu: "Три валяных животных из натуральной шерсти для детей. Безопасно с трёх лет.",
    price: 75, condition: "handmade", availability: "in_stock",
    region: "shida-kartli", city: "gori", views: 95, clicks: 8, days: 12,
    attrs: [["რაოდენობა", "3"], ["ასაკი", "3+"]],
  },
  {
    slug: "linen-shirt-handmade", seller: "doll-house", category: "clothing", type: "product", art: "fashion",
    title: "სელის პერანგი, ხელით ნაკერი", titleEn: "Hand-sewn linen shirt", titleRu: "Льняная рубашка, ручная работа",
    desc: "სელის პერანგი ხელით ნაკერით, ზომები S–XL. შეკვეთით დამზადება 7–10 დღეში.",
    descEn: "Hand-sewn linen shirt in sizes S–XL. Made to order within 7–10 days.",
    descRu: "Льняная рубашка ручной работы, размеры S–XL. Изготовление на заказ за 7–10 дней.",
    price: 130, condition: "handmade", availability: "made_to_order",
    region: "shida-kartli", city: "gori", views: 175, clicks: 19, days: 9,
    attrs: [["მასალა", "სელი"], ["ზომები", "S–XL"]],
  },
  {
    slug: "landscape-design-consultation", seller: "green-garden", category: "local-businesses", type: "business", art: "lamp",
    title: "ლანდშაფტის დიზაინის კონსულტაცია", titleEn: "Landscape design consultation", titleRu: "Консультация по ландшафтному дизайну",
    desc: "ადგილზე ვიზიტი, ბაღის გეგმა და მცენარეების შერჩევა. ფასი მოიცავს ვიზიტს ზუგდიდსა და ფოთში.",
    descEn: "On-site visit, garden plan and plant selection. Price covers visits in Zugdidi and Poti.",
    descRu: "Выезд на место, план сада и подбор растений. Цена включает выезд в Зугдиди и Поти.",
    price: 150, availability: "on_request",
    region: "samegrelo", city: "zugdidi", views: 110, clicks: 13, days: 40,
    attrs: [["ვიზიტი", "შედის"], ["გეგმა", "PDF"]],
  },
];

const listingImages: { id: string; src: string; index: number }[] = [];

L.filter((item) => item.type === "product").forEach((item, index) => {
  const sellerId = sellerIds.get(item.seller)!;
  const listingId = `lst_${item.slug}`;
  const translations = JSON.stringify({
    en: { title: item.titleEn, description: item.descEn },
    ru: { title: item.titleRu, description: item.descRu },
  });

  db.prepare(
    `INSERT INTO listings (
      id, slug, seller_id, category_id, listing_type, title, description, translations,
      brand, item_condition, price, price_max, compare_at_price, stock_quantity, sku,
      currency, price_note, availability,
      region, city, status, is_featured, featured_until, is_demo, views_count, clicks_count,
      inquiries_count, published_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GEL', ?, ?, ?, ?, 'published', ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
  ).run(
    listingId,
    item.slug,
    sellerId,
    categoryIds.get(item.category)!,
    item.type,
    item.title,
    item.desc,
    translations,
    item.brand ?? null,
    item.condition ?? null,
    item.price,
    item.priceMax ?? null,
    item.price ? (index % 3 === 0 ? Math.round(item.price * 1.25) : null) : null,
    item.availability === "made_to_order" ? 8 : randInt(6, 40),
    `SKU-${item.slug.slice(0, 12).toUpperCase()}`,
    item.priceNote ?? null,
    item.availability ?? "in_stock",
    item.region,
    item.city,
    item.featured ? 1 : 0,
    item.featured ? daysAgo(-20) : null,
    item.views,
    item.clicks,
    randInt(0, 6),
    daysAgo(item.days),
    daysAgo(item.days + 1),
    daysAgo(Math.max(0, item.days - 1)),
  );

  const imageCount = 3;
  for (let i = 0; i < imageCount; i++) {
    const imageId = insertImage(productArt(item.slug, item.art, i), `img_${item.slug}_${i + 1}`);
    listingImages.push({ id: listingId, src: imageId, index: i });
    db.prepare(
      `INSERT INTO listing_images (id, listing_id, image_id, sort_order) VALUES (?, ?, ?, ?)`,
    ).run(`li_${item.slug}_${i + 1}`, listingId, imageId, i);
  }

  item.attrs.forEach((attr, i) => {
    db.prepare(
      `INSERT INTO listing_attributes (id, listing_id, name, value, sort_order) VALUES (?, ?, ?, ?, ?)`,
    ).run(`att_${item.slug}_${i + 1}`, listingId, attr[0], attr[1], i);
  });

  if (item.featured) {
    db.prepare(
      `INSERT INTO featured_listings (id, listing_id, starts_at, ends_at) VALUES (?, ?, ?, ?)`,
    ).run(`feat_${item.slug}`, listingId, daysAgo(2), daysAgo(-28));
  }

  // Referral analytics history for the last 21 days.
  const days = Math.min(21, Math.max(3, Math.floor(item.days / 2)));
  for (let d = 0; d < days; d++) {
    const viewCount = randInt(0, 6);
    for (let v = 0; v < viewCount; v++) {
      db.prepare(
        `INSERT INTO listing_views (id, listing_id, seller_id, visitor_hash, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      ).run(`lv_${item.slug}_${d}_${v}`, listingId, sellerId, visitor(index * 100 + d * 10 + v), daysAgo(d, v));
    }
    if (rand() > 0.55) {
      const channels = ["website", "whatsapp", "phone", "email"];
      const channel = channels[randInt(0, channels.length - 1)];
      db.prepare(
        `INSERT INTO referral_clicks (id, listing_id, seller_id, channel, visitor_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(`rc_${item.slug}_${d}`, listingId, sellerId, channel, visitor(index * 7 + d), daysAgo(d, 2));
    }
  }
});

/* ------------------------------------------------------------------ */
/* Banners, ads, settings, sample engagement                           */
/* ------------------------------------------------------------------ */

db.prepare(
  `INSERT INTO banners (id, title, subtitle, cta_label, image_id, href, placement, sort_order, is_active, is_demo, created_at)
   VALUES (?, ?, ?, ?, ?, ?, 'home_hero', 1, 1, 1, ?)`,
).run(
  "ban_hero_1",
  "ზაფხული ბათუმში — აპარტამენტები ზღვასთან",
  "შენიშნე შეთავაზებები და დაუკავშირდი მასპინძელს პირდაპირ",
  "ნახე განთავსება",
  heroBanner1,
  "/ka/c/accommodation",
  daysAgo(10),
);
db.prepare(
  `INSERT INTO banners (id, title, subtitle, cta_label, image_id, href, placement, sort_order, is_active, is_demo, created_at)
   VALUES (?, ?, ?, ?, ?, ?, 'home_promo', 2, 1, 1, ?)`,
).run(
  "ban_promo_1",
  "ავეჯი შენი სახლისთვის",
  "ადგილობრივი საამქროები და ინდივიდუალური შეკვეთები",
  "ავეჯის ნახვა",
  heroBanner2,
  "/ka/c/furniture",
  daysAgo(8),
);
db.prepare(
  `INSERT INTO banners (id, title, subtitle, cta_label, image_id, href, placement, sort_order, is_active, is_demo, created_at)
   VALUES (?, ?, ?, ?, ?, ?, 'home_promo', 1, 1, 1, ?)`,
).run(
  "ban_promo_2",
  "პროფესიონალები შენს ქალაქში",
  "რემონტი, ავტოსერვისი და სილამაზის სტუდიები",
  "სერვისების ნახვა",
  promoBanner,
  "/ka/c/services",
  daysAgo(8),
);
db.prepare(
  `INSERT INTO advertisements (id, title, subtitle, image_id, href, placement, sort_order, is_active, created_at)
   VALUES (?, ?, ?, ?, ?, 'home_mid', 1, 1, ?)`,
).run(
  "ad_1",
  "გახდი გამყიდველი ბაზარზე",
  "უფასო პროფილი, პირდაპირი კავშირი მომხმარებლებთან",
  adImage,
  "/ka/account/seller",
  daysAgo(6),
);

const settings: [string, string][] = [
  ["site_name", "Bazari"],
  ["contact_email", "hello@bazari.ge"],
  ["contact_phone", "+995 32 2 000 000"],
  ["reviews_enabled", "0"],
  ["payments_enabled", "1"],
  ["demo_mode", "1"],
  ["listings_require_approval", "1"],
  ["sellers_require_approval", "1"],
];
const insertSetting = db.prepare(`INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)`);
settings.forEach(([key, value]) => insertSetting.run(key, value, daysAgo(1)));

// Favorites and follows for the demo customer.
const favoriteSlugs = ["oslo-three-seat-sofa", "clay-wine-jug", "airpods-pro-2", "linen-shirt-handmade"];
favoriteSlugs.forEach((slug, i) => {
  const listing = db.prepare(`SELECT id FROM listings WHERE id = ?`).get(`lst_${slug}`);
  if (!listing) return;
  db.prepare(`INSERT INTO favorites (user_id, listing_id, created_at) VALUES (?, ?, ?)`).run(
    "usr_customer",
    `lst_${slug}`,
    daysAgo(i + 1),
  );
});
// A couple of inquiries so both dashboards have content.
db.prepare(
  `INSERT INTO inquiries (id, listing_id, seller_id, from_name, from_email, from_user_id, from_phone, message, status, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
).run(
  "inq_1",
  "lst_oslo-three-seat-sofa",
  "sel_furniture-house",
  "Giorgi Customer",
  "customer@bazari.ge",
  "usr_customer",
  "+995 555 11 22 33",
  "გამარჯობა, შესაძლებელია დივნის ნახვა საწყობში და მიწოდება ვაკეში?",
  daysAgo(1),
);
db.prepare(
  `INSERT INTO inquiries (id, listing_id, seller_id, from_name, from_email, from_phone, message, status, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, 'read', ?)`,
).run(
  "inq_2",
  "lst_clay-wine-jug",
  "sel_clay-studio",
  "Ana Tsiklauri",
  "ana@bazari.ge",
  "+995 599 44 55 66",
  "მინდა 4 დოქი საჩუქრად — შესაძლებელია ერთ კვირაში მოწოდება?",
  daysAgo(3),
);

// One open report for the moderation queue.
db.prepare(
  `INSERT INTO listing_reports (id, listing_id, reporter_user_id, reporter_email, reason, details, status, created_at)
   VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
).run(
  "rep_1",
  "lst_winter-tyres-205-55-r16",
  "usr_customer2",
  "ana@bazari.ge",
  "misleading_price",
  "ფასი განცხადებაში და ტელეფონით განსხვავდება.",
  daysAgo(2),
);

db.prepare(
  `INSERT INTO admin_activity_logs (id, actor_id, actor_email, action, entity_type, entity_id, meta, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
).run(
  "log_1",
  "usr_admin",
  "admin@bazari.ge",
  "seller.verified",
  "seller",
  "sel_mobile-plus",
  JSON.stringify({ note: "Registry extract checked" }),
  daysAgo(30),
);

/* ------------------------------------------------------------------ */
/* Demo orders (clearly flagged, no real payment)                      */
/* ------------------------------------------------------------------ */

const demoOrders = [
  {
    id: "ord_demo_delivered",
    number: "BZ-DEMO-1001",
    status: "delivered",
    paymentStatus: "paid",
    method: "cod",
    groups: [{ seller: "mobile-plus", status: "delivered", items: [["airpods-pro-2", 1]] as [string, number][] }],
    days: 9,
  },
  {
    id: "ord_demo_processing",
    number: "BZ-DEMO-1002",
    status: "processing",
    paymentStatus: "awaiting_payment",
    method: "bank_transfer",
    groups: [
      { seller: "furniture-house", status: "processing", items: [["oak-dining-table-180", 1]] as [string, number][] },
      { seller: "batumi-tech", status: "pending", items: [["dell-xps-15", 1]] as [string, number][] },
    ],
    days: 4,
  },
];

for (const order of demoOrders) {
  const groups = order.groups.map((group) => {
    const items = group.items.map(([slug, quantity]) => {
      const product = db
        .prepare(
          `SELECT l.id, l.title, l.price, l.seller_id,
                  (SELECT image_id FROM listing_images WHERE listing_id = l.id ORDER BY sort_order LIMIT 1) AS image_id
           FROM listings l WHERE l.slug = ?`,
        )
        .get(slug) as { id: string; title: string; price: number; seller_id: string; image_id: string | null } | undefined;
      if (!product) throw new Error(`Seed order references missing listing ${slug}`);
      return { ...product, quantity, lineTotal: product.price * quantity };
    });
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shipping = subtotal >= 150 ? 0 : 8;
    return { ...group, items, subtotal, shipping, total: subtotal + shipping };
  });

  const subtotal = groups.reduce((sum, group) => sum + group.subtotal, 0);
  const shippingTotal = groups.reduce((sum, group) => sum + group.shipping, 0);
  const total = subtotal + shippingTotal;
  const placedAt = daysAgo(order.days);

  db.prepare(
    `INSERT INTO orders (id, order_number, buyer_id, status, payment_status, payment_method,
       delivery_method, currency, subtotal, shipping_total, total, contact_name, contact_email,
       contact_phone, shipping_region, shipping_city, shipping_line1, is_demo, placed_at, updated_at)
     VALUES (?, ?, 'usr_customer', ?, ?, ?, 'delivery', 'GEL', ?, ?, ?, 'Giorgi Customer',
       'customer@bazari.ge', '+995 555 10 20 30', 'tbilisi', 'saburtalo', 'ვაჟა-ფშაველას გამზ. 41', 1, ?, ?)`,
  ).run(order.id, order.number, order.status, order.paymentStatus, order.method, subtotal, shippingTotal, total, placedAt, placedAt);

  groups.forEach((group, index) => {
    const sellerOrderId = `${order.id}_g${index + 1}`;
    const acceptedAt = order.days > 2 ? daysAgo(order.days - 1) : null;
    const shippedAt = group.status === "delivered" ? daysAgo(Math.max(1, order.days - 3)) : null;
    const deliveredAt = group.status === "delivered" ? daysAgo(Math.max(0, order.days - 5)) : null;
    db.prepare(
      `INSERT INTO seller_orders (id, order_id, seller_id, status, subtotal, shipping_fee, total,
         accepted_at, shipped_at, delivered_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      sellerOrderId,
      order.id,
      sellerIds.get(group.seller)!,
      group.status,
      group.subtotal,
      group.shipping,
      group.total,
      acceptedAt,
      shippedAt,
      deliveredAt,
      placedAt,
      placedAt,
    );

    group.items.forEach((item, itemIndex) => {
      db.prepare(
        `INSERT INTO order_items (id, order_id, seller_order_id, seller_id, listing_id, title,
           image_id, unit_price, quantity, line_total, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        `${sellerOrderId}_i${itemIndex + 1}`,
        order.id,
        sellerOrderId,
        sellerIds.get(group.seller)!,
        item.id,
        item.title,
        item.image_id,
        item.price,
        item.quantity,
        item.lineTotal,
        placedAt,
      );
      db.prepare(`UPDATE listings SET stock_quantity = MAX(0, stock_quantity - ?) WHERE id = ?`).run(
        item.quantity,
        item.id,
      );
    });

    db.prepare(
      `INSERT INTO order_events (id, order_id, seller_order_id, actor_role, type, created_at)
       VALUES (?, ?, ?, 'buyer', 'placed', ?)`,
    ).run(`${sellerOrderId}_placed`, order.id, sellerOrderId, placedAt);
    if (group.status !== "pending") {
      db.prepare(
        `INSERT INTO order_events (id, order_id, seller_order_id, actor_role, type, created_at)
         VALUES (?, ?, ?, 'seller', ?, ?)`,
      ).run(`${sellerOrderId}_state`, order.id, sellerOrderId, group.status, acceptedAt ?? placedAt);
    }
  });

  db.prepare(
    `INSERT INTO payments (id, order_id, provider, method, status, amount, currency, is_test, meta, created_at, updated_at)
     VALUES (?, ?, 'demo', ?, ?, ?, 'GEL', 1, ?, ?, ?)`,
  ).run(
    `${order.id}_pay`,
    order.id,
    order.method,
    order.paymentStatus === "paid" ? "succeeded" : "pending",
    total,
    JSON.stringify({ simulated: true, demo: true }),
    placedAt,
    placedAt,
  );

  db.prepare(
    `INSERT INTO notifications (id, user_id, type, params, href, created_at)
     VALUES (?, 'usr_customer', 'order_status', ?, ?, ?)`,
  ).run(
    `${order.id}_note`,
    JSON.stringify({ order: order.number, status: order.status }),
    `/ka/account/orders/${order.id}`,
    placedAt,
  );
}

const counts = {
  categories: db.prepare("SELECT COUNT(*) AS c FROM categories").get() as { c: number },
  sellers: db.prepare("SELECT COUNT(*) AS c FROM seller_profiles").get() as { c: number },
  listings: db.prepare("SELECT COUNT(*) AS c FROM listings").get() as { c: number },
  images: db.prepare("SELECT COUNT(*) AS c FROM images").get() as { c: number },
};

console.log("Seed complete:", {
  categories: counts.categories.c,
  sellers: counts.sellers.c,
  listings: counts.listings.c,
  images: counts.images.c,
});
console.log("Admin: admin@bazari.ge / Admin1234!");
console.log("Seller: mobile-plus@bazari.ge / Demo1234!  (one account per demo seller)");
console.log("Customer: customer@bazari.ge / Demo1234!");
