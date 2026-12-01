import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureUserSettings, setSessionCookie } from "@/lib/auth";

const demoSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(160).optional(),
});

/**
 * Instant Google Sign-In experience for local development when GOOGLE_CLIENT_ID
 * is not configured, allowing zero-friction testing of the entire app.
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = demoSchema.safeParse(raw);
    const name = parsed.success && parsed.data.name ? parsed.data.name : "Santa Organizer";
    const email = (
      parsed.success && parsed.data.email
        ? parsed.data.email
        : "organizer@northpole.demo"
    ).toLowerCase();

    const db = getDb();
    let user = db
      .prepare(
        "SELECT id, email, name, avatar_url, auth_provider, created_at FROM users WHERE email = ?"
      )
      .get(email) as
      | {
          id: string;
          email: string;
          name: string;
          avatar_url: string | null;
          auth_provider: string;
          created_at: string;
        }
      | undefined;

    if (!user) {
      const id = crypto.randomUUID();
      db.prepare(
        `INSERT INTO users (id, email, name, auth_provider)
         VALUES (?, ?, ?, 'google_demo')`
      ).run(id, email, name);
      user = db
        .prepare(
          "SELECT id, email, name, avatar_url, auth_provider, created_at FROM users WHERE id = ?"
        )
        .get(id) as typeof user;
    }

    const settings = ensureUserSettings(user!.id);
    await setSessionCookie(user!.id);

    return NextResponse.json({ user, settings });
  } catch (err) {
    console.error("Google demo sign-in error:", err);
    return NextResponse.json(
      { error: "Unable to complete Google sign-in." },
      { status: 500 }
    );
  }
}
