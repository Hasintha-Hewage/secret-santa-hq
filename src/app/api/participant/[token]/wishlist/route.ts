import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const wishlistItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Item title is required").max(160),
  url: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  priority: z.enum(["high", "medium", "low"]).optional().default("medium"),
});

const updateWishlistSchema = z.object({
  items: z.array(wishlistItemSchema).max(30),
  avoid_notes: z.string().trim().max(500).optional().default(""),
});

function sanitizeUrl(raw?: string): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return undefined;
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();

  const participant = db
    .prepare(
      `SELECT p.id, p.name, p.event_id, e.organizer_id
       FROM participants p
       JOIN events e ON e.id = p.event_id
       WHERE p.access_token = ?`
    )
    .get(token) as
    | { id: string; name: string; event_id: string; organizer_id: string }
    | undefined;

  if (!participant) {
    return NextResponse.json({ error: "Invalid magic link." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateWishlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid wishlist format" },
        { status: 400 }
      );
    }

    const cleanedItems = parsed.data.items.map((item) => ({
      id: item.id || crypto.randomUUID(),
      title: item.title,
      url: sanitizeUrl(item.url),
      notes: item.notes?.trim() || undefined,
      priority: item.priority ?? "medium",
    }));

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE participants
       SET wishlist = ?, avoid_notes = ?, wishlist_updated_at = ?
       WHERE id = ?`
    ).run(
      JSON.stringify(cleanedItems),
      parsed.data.avoid_notes || "",
      nowIso,
      participant.id
    );

    return NextResponse.json({
      ok: true,
      wishlist: cleanedItems,
      avoid_notes: parsed.data.avoid_notes || "",
      updated_at: nowIso,
    });
  } catch (err) {
    console.error("Wishlist update error:", err);
    return NextResponse.json(
      { error: "Unable to save wishlist." },
      { status: 500 }
    );
  }
}
