import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * Marketplace data layer.
 *
 * The app ships with an embedded SQLite database (Node's built-in node:sqlite)
 * so it runs with zero external credentials. Every query in lib/data/* uses
 * parameter binding, and all authorization decisions are made on the server.
 *
 * Migrations in db/migrations are applied in filename order on startup. They are
 * idempotent (CREATE TABLE IF NOT EXISTS), and additive columns are added here so
 * an existing database upgrades in place.
 */

const DB_DIR = process.env.DATABASE_DIR
  ? path.resolve(process.cwd(), process.env.DATABASE_DIR)
  : path.join(process.cwd(), "data");

const DB_FILE = process.env.DATABASE_FILE
  ? path.resolve(process.cwd(), process.env.DATABASE_FILE)
  : path.join(DB_DIR, "marketplace.db");

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

export type Param = string | number | null | Uint8Array | bigint;

type GlobalWithDb = typeof globalThis & {
  __bazariDb?: DatabaseSync;
};

function columnNames(db: DatabaseSync, table: string) {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  return new Set(rows.map((row) => row.name));
}

function addColumn(db: DatabaseSync, table: string, column: string, definition: string) {
  const columns = columnNames(db, table);
  if (columns.has(column)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
}

function applySchema(db: DatabaseSync) {
  let files: string[] = [];
  try {
    files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((file) => /^\d+.*\.sql$/.test(file))
      .sort();
  } catch {
    // No migrations folder: the app can still boot against a pre-built database.
    return;
  }

  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    db.exec(sql);
  }

  // Additive commerce columns. ALTER TABLE has no IF NOT EXISTS in SQLite, so
  // each column is checked against PRAGMA table_info first.
  const addedStock = addColumn(db, "listings", "stock_quantity", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "listings", "compare_at_price", "REAL");
  addColumn(db, "listings", "sku", "TEXT");
  addColumn(
    db,
    "seller_profiles",
    "approval_status",
    "TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending','approved','rejected'))",
  );

  if (addedStock) {
    db.exec(`UPDATE listings SET stock_quantity = 12 WHERE stock_quantity = 0 AND status = 'published'`);
  }
}

function openDatabase(): DatabaseSync {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  applySchema(db);
  return db;
}

export function getDb(): DatabaseSync {
  const g = globalThis as GlobalWithDb;
  if (!g.__bazariDb) {
    g.__bazariDb = openDatabase();
  }
  return g.__bazariDb;
}

export function all<T>(sql: string, ...params: Param[]): T[] {
  const stmt = getDb().prepare(sql);
  return stmt.all(...(params as never[])) as unknown as T[];
}

export function get<T>(sql: string, ...params: Param[]): T | undefined {
  const stmt = getDb().prepare(sql);
  return stmt.get(...(params as never[])) as unknown as T | undefined;
}

export function run(sql: string, ...params: Param[]) {
  const stmt = getDb().prepare(sql);
  const result = stmt.run(...(params as never[]));
  return {
    changes: Number(result.changes ?? 0),
    lastInsertRowid: Number(result.lastInsertRowid ?? 0),
  };
}

/**
 * Runs a write transaction. IMMEDIATE takes the write lock up front, which keeps
 * stock checks and decrements atomic under concurrent checkouts.
 */
export function transaction<T>(fn: () => T, mode: "IMMEDIATE" | "DEFERRED" = "IMMEDIATE"): T {
  const db = getDb();
  db.exec(`BEGIN ${mode}`);
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}

/** Plain-object copy of a DB row (node:sqlite rows have a null prototype). */
export function plain<T>(row: unknown): T {
  return JSON.parse(JSON.stringify(row)) as T;
}
