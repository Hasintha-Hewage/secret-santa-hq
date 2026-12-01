import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureUserSettings, getCurrentUser } from "@/lib/auth";

const updateSettingsSchema = z.object({
  theme: z
    .enum(["CLASSIC_CHRISTMAS", "WINTER_WONDERLAND", "DARK_ELF"])
    .optional(),
  snow_enabled: z.boolean().optional(),
  sound_effects: z.boolean().optional(),
  funny_mode: z.boolean().optional(),
  notify_on_acknowledge: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    user: session.user,
    settings: session.settings,
  });
}

export async function PATCH(request: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getDb();

    if (data.name !== undefined) {
      db.prepare("UPDATE users SET name = ? WHERE id = ?").run(
        data.name,
        session.user.id
      );
    }

    const current = ensureUserSettings(session.user.id);
    db.prepare(
      `UPDATE user_settings
       SET theme = ?, snow_enabled = ?, sound_effects = ?, funny_mode = ?, notify_on_acknowledge = ?
       WHERE user_id = ?`
    ).run(
      data.theme ?? current.theme,
      (data.snow_enabled ?? current.snow_enabled) ? 1 : 0,
      (data.sound_effects ?? current.sound_effects) ? 1 : 0,
      (data.funny_mode ?? current.funny_mode) ? 1 : 0,
      (data.notify_on_acknowledge ?? current.notify_on_acknowledge) ? 1 : 0,
      session.user.id
    );

    const updatedSettings = ensureUserSettings(session.user.id);
    const updatedUser = db
      .prepare(
        "SELECT id, email, name, avatar_url, auth_provider, created_at FROM users WHERE id = ?"
      )
      .get(session.user.id);

    return NextResponse.json({
      user: updatedUser,
      settings: updatedSettings,
    });
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}
