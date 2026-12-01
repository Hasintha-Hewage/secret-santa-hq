import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  ensureUserSettings,
  getAppBaseUrl,
  isGoogleOAuthConfigured,
  setSessionCookie,
} from "@/lib/auth";

export async function GET(request: Request) {
  const baseUrl = getAppBaseUrl(request.url);
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${baseUrl}/auth?error=google_not_configured`);
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const savedState = cookieStore.get("ssanta_oauth_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${baseUrl}/auth?error=oauth_state_mismatch`);
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_token_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_token_missing`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );
    if (!profileRes.ok) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_profile_failed`);
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.email) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_no_email`);
    }

    const email = profile.email.toLowerCase();
    const name = profile.name || email.split("@")[0];
    const db = getDb();

    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email) as { id: string } | undefined;

    let userId: string;
    if (existing) {
      userId = existing.id;
      db.prepare("UPDATE users SET avatar_url = COALESCE(?, avatar_url) WHERE id = ?").run(
        profile.picture ?? null,
        userId
      );
    } else {
      userId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO users (id, email, name, avatar_url, auth_provider)
         VALUES (?, ?, ?, ?, 'google')`
      ).run(userId, email, name, profile.picture ?? null);
    }

    ensureUserSettings(userId);
    await setSessionCookie(userId);
    cookieStore.delete("ssanta_oauth_state");

    return NextResponse.redirect(`${baseUrl}/dashboard`);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(`${baseUrl}/auth?error=google_oauth_error`);
  }
}
