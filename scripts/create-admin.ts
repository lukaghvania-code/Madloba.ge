/**
 * Create (or promote) a platform administrator.
 *
 * Usage:
 *   npm run admin:create -- admin@example.com "StrongPass1!" "Full Name"
 *
 * Arguments fall back to env vars: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME.
 * The script talks to the same SQLite file the app uses (DATABASE_DIR /
 * DATABASE_FILE) and applies the schema if the database is new.
 */
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const N = 16384;
const R = 8;
const KEYLEN = 64;

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, KEYLEN, { N, r: R, p: 1 }).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const email = (process.argv[2] ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.argv[3] ?? process.env.ADMIN_PASSWORD ?? "";
const fullName = (process.argv[4] ?? process.env.ADMIN_NAME ?? "Platform Administrator").trim();

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  fail("Provide a valid email: npm run admin:create -- email password \"Full Name\"");
}
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
  fail("Password must be at least 10 characters and include a letter and a number.");
}

const dbDir = process.env.DATABASE_DIR
  ? path.resolve(process.cwd(), process.env.DATABASE_DIR)
  : path.join(process.cwd(), "data");
const dbFile = process.env.DATABASE_FILE
  ? path.resolve(process.cwd(), process.env.DATABASE_FILE)
  : path.join(dbDir, "marketplace.db");

fs.mkdirSync(path.dirname(dbFile), { recursive: true });
const db = new DatabaseSync(dbFile);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

const migrationPath = path.join(process.cwd(), "db", "migrations", "0001_init.sql");
if (fs.existsSync(migrationPath)) {
  db.exec(fs.readFileSync(migrationPath, "utf8"));
} else {
  console.warn("! Migration file not found; assuming the schema already exists.");
}

const existing = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email) as
  | { id: string; role: string }
  | undefined;

const now = new Date().toISOString();

if (existing) {
  db.prepare("UPDATE users SET role = 'admin', status = 'active', password_hash = ? WHERE id = ?").run(
    hashPassword(password),
    existing.id,
  );
  // Any old sessions for the promoted account are invalidated.
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
  console.log(`\n✔ Existing account ${email} promoted to administrator and password reset.`);
} else {
  db.prepare(
    `INSERT INTO users (id, email, password_hash, full_name, phone, role, status, locale, contact_prefs, created_at, updated_at)
     VALUES (?, ?, ?, ?, NULL, 'admin', 'active', 'ka', 'email,phone', ?, ?)`,
  ).run(crypto.randomUUID(), email, hashPassword(password), fullName, now, now);
  console.log(`\n✔ Administrator created: ${email}`);
}

console.log(`  Database: ${dbFile}`);
console.log("  Sign in at /ka/login — change this password after the first login.\n");
db.close();
