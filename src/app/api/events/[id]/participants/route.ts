import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { SantaEvent, WishlistItem } from "@/types";

const singleParticipantSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().email("Valid email is required").max(160),
  initial_wishlist: z.string().trim().max(500).optional(),
});

const bulkSchema = z.object({
  participants: z.array(singleParticipantSchema).min(1).max(100),
});

function buildInitialWishlist(raw?: string): WishlistItem[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 15)
    .map((title) => ({
      id: crypto.randomUUID(),
      title,
      priority: "medium" as const,
    }));
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const event = db
    .prepare("SELECT * FROM events WHERE id = ? AND organizer_id = ?")
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  if (event.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Participants are locked after shuffling to preserve secrecy." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const itemsToAdd = Array.isArray(body?.participants)
      ? bulkSchema.safeParse(body)
      : singleParticipantSchema.safeParse(body);

    if (!itemsToAdd.success) {
      return NextResponse.json(
        { error: itemsToAdd.error.issues[0]?.message || "Invalid participant data" },
        { status: 400 }
      );
    }

    const list =
      "participants" in itemsToAdd.data
        ? itemsToAdd.data.participants
        : [itemsToAdd.data];

    const insertStmt = db.prepare(
      `INSERT INTO participants (id, event_id, name, email, wishlist)
       VALUES (?, ?, ?, ?, ?)`
    );

    const added: Array<{ id: string; name: string; email: string }> = [];
    const skipped: Array<{ email: string; reason: string }> = [];

    for (const p of list) {
      const normalizedEmail = p.email.toLowerCase();
      const existing = db
        .prepare("SELECT id FROM participants WHERE event_id = ? AND email = ?")
        .get(event.id, normalizedEmail);

      if (existing) {
        skipped.push({ email: normalizedEmail, reason: "Email already in event" });
        continue;
      }

      const pid = crypto.randomUUID();
      const wishlist = buildInitialWishlist(p.initial_wishlist);
      insertStmt.run(
        pid,
        event.id,
        p.name.trim(),
        normalizedEmail,
        JSON.stringify(wishlist)
      );
      added.push({ id: pid, name: p.name.trim(), email: normalizedEmail });
    }

    if (added.length === 0 && skipped.length > 0) {
      return NextResponse.json(
        { error: `${skipped[0].email} is already added to this event.` },
        { status: 409 }
      );
    }

    return NextResponse.json({ added, skipped }, { status: 201 });
  } catch (err) {
    console.error("Add participant error:", err);
    return NextResponse.json(
      { error: "Unable to add participant." },
      { status: 500 }
    );
  }
}
