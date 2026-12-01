import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { ThemeId, User, UserSettings } from "@/types";

export const SESSION_COOKIE_NAME = "ssanta_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

let cachedSecret: string | null = null;

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  const secretPath = path.join(process.cwd(), "data", ".auth-secret");
  try {
    if (fs.existsSync(secretPath)) {
      cachedSecret = fs.readFileSync(secretPath, "utf8").trim();
      if (cachedSecret.length >= 32) return cachedSecret;
    }
    const dir = path.dirname(secretPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cachedSecret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, cachedSecret, { mode: 0o600 });
    return cachedSecret;
  } catch {
    cachedSecret = "local-dev-secret-santa-fallback-key-change-me";
    return cachedSecret;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface SessionPayload {
  uid: string;
  exp: number;
}

export function createSessionToken(userId: string): string {
  const payload: SessionPayload = {
    uid: userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload.uid || typeof payload.exp !== "number") return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function ensureUserSettings(userId: string): UserSettings {
  const db = getDb();
  let row = db
    .prepare(
      `SELECT user_id, theme, snow_enabled, sound_effects, funny_mode, notify_on_acknowledge
       FROM user_settings WHERE user_id = ?`
    )
    .get(userId) as
    | {
        user_id: string;
        theme: ThemeId;
        snow_enabled: number;
        sound_effects: number;
        funny_mode: number;
        notify_on_acknowledge: number;
      }
    | undefined;

  if (!row) {
    db.prepare(`INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)`).run(userId);
    row = db
      .prepare(
        `SELECT user_id, theme, snow_enabled, sound_effects, funny_mode, notify_on_acknowledge
         FROM user_settings WHERE user_id = ?`
      )
      .get(userId) as {
      user_id: string;
      theme: ThemeId;
      snow_enabled: number;
      sound_effects: number;
      funny_mode: number;
      notify_on_acknowledge: number;
    };
  }

  return {
    user_id: row.user_id,
    theme: row.theme,
    snow_enabled: Boolean(row.snow_enabled),
    sound_effects: Boolean(row.sound_effects),
    funny_mode: Boolean(row.funny_mode),
    notify_on_acknowledge: Boolean(row.notify_on_acknowledge),
  };
}

export async function getCurrentUser(): Promise<{
  user: User;
  settings: UserSettings;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, name, avatar_url, auth_provider, created_at
       FROM users WHERE id = ?`
    )
    .get(payload.uid) as User | undefined;

  if (!row) return null;
  const settings = ensureUserSettings(row.id);
  return { user: row, settings };
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

export function getAppBaseUrl(requestUrl?: string): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (requestUrl) {
    try {
      const u = new URL(requestUrl);
      return `${u.protocol}//${u.host}`;
    } catch {
      // fallback
    }
  }
  return "http://localhost:3000";
}
