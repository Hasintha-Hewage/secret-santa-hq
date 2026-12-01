import fs from "fs";
import path from "path";
import { createRequire } from "module";
import type { DatabaseSync as NodeDatabaseSync } from "node:sqlite";

const require = createRequire(import.meta.url);

declare global {
  var __ssanta_db: NodeDatabaseSync | undefined;
}

function getDbPath(): string {
  if (process.env.SQLITE_DB_PATH) {
    return path.resolve(process.env.SQLITE_DB_PATH);
  }
  return path.join(process.cwd(), "data", "secret-santa.db");
}

function initSchema(db: NodeDatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password_hash TEXT,
      avatar_url TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      theme TEXT NOT NULL DEFAULT 'CLASSIC_CHRISTMAS'
        CHECK (theme IN ('CLASSIC_CHRISTMAS', 'WINTER_WONDERLAND', 'DARK_ELF')),
      snow_enabled INTEGER NOT NULL DEFAULT 1,
      sound_effects INTEGER NOT NULL DEFAULT 1,
      funny_mode INTEGER NOT NULL DEFAULT 1,
      notify_on_acknowledge INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      organizer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      budget TEXT,
      exchange_date TEXT,
      custom_note TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'SHUFFLED', 'REVEALED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      shuffled_at TEXT,
      revealed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_events_organizer ON events(organizer_id);

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE,
      wishlist TEXT NOT NULL DEFAULT '[]',
      avoid_notes TEXT NOT NULL DEFAULT '',
      wishlist_updated_at TEXT,
      assigned_to_id TEXT REFERENCES participants(id) ON DELETE SET NULL,
      access_token TEXT UNIQUE,
      acknowledged INTEGER NOT NULL DEFAULT 0,
      acknowledged_at TEXT,
      last_emailed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(event_id, email)
    );

    CREATE INDEX IF NOT EXISTS idx_participants_event ON participants(event_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_token ON participants(access_token);

    CREATE TABLE IF NOT EXISTS exclusions (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      participant_a_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      participant_b_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      mutual INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(event_id, participant_a_id, participant_b_id)
    );

    CREATE INDEX IF NOT EXISTS idx_exclusions_event ON exclusions(event_id);

    CREATE TABLE IF NOT EXISTS anonymous_messages (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      recipient_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('SANTA', 'GIFTEE')),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_anon_msg_thread ON anonymous_messages(event_id, recipient_id);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      organizer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_event ON notifications(event_id, created_at);

    CREATE TABLE IF NOT EXISTS dispatched_emails (
      id TEXT PRIMARY KEY,
      event_id TEXT REFERENCES events(id) ON DELETE CASCADE,
      to_email TEXT NOT NULL,
      to_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      html TEXT NOT NULL,
      text_body TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'LOCAL_OUTBOX',
      status TEXT NOT NULL DEFAULT 'SENT',
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_dispatched_emails_created ON dispatched_emails(created_at DESC);
  `);
}

export function getDb(): NodeDatabaseSync {
  if (globalThis.__ssanta_db) {
    return globalThis.__ssanta_db;
  }

  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = require("node:sqlite") as {
    DatabaseSync: new (filename: string) => NodeDatabaseSync;
  };

  const db = new sqlite.DatabaseSync(dbPath);
  initSchema(db);
  globalThis.__ssanta_db = db;
  return db;
}

export function parseWishlist(raw: string | null | undefined) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    if (typeof raw === "string" && raw.trim().length > 0) {
      return [{ id: "legacy-1", title: raw.trim() }];
    }
    return [];
  }
}
