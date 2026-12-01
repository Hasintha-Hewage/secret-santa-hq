import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  ensureUserSettings,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, email, name, password_hash, avatar_url, auth_provider, created_at
         FROM users WHERE email = ?`
      )
      .get(email.toLowerCase()) as
      | {
          id: string;
          email: string;
          name: string;
          password_hash: string | null;
          avatar_url: string | null;
          auth_provider: string;
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { error: "Incorrect email or password." },
        { status: 401 }
      );
    }

    const settings = ensureUserSettings(row.id);
    await setSessionCookie(row.id);

    return NextResponse.json({
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        avatar_url: row.avatar_url,
        auth_provider: row.auth_provider,
        created_at: row.created_at,
      },
      settings,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Failed to sign in." },
      { status: 500 }
    );
  }
}
