import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { SantaEvent } from "@/types";

const updateParticipantSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(160).optional(),
  initial_wishlist: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; pid: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, pid } = await context.params;
  const db = getDb();
  const event = db
    .prepare("SELECT * FROM events WHERE id = ? AND organizer_id = ?")
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  if (event.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Participants cannot be edited after shuffling." },
      { status: 400 }
    );
  }

  const existing = db
    .prepare("SELECT id, name, email, wishlist FROM participants WHERE id = ? AND event_id = ?")
    .get(pid, event.id) as
    | { id: string; name: string; email: string; wishlist: string }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const nextEmail = parsed.data.email
      ? parsed.data.email.toLowerCase()
      : existing.email;

    if (nextEmail !== existing.email) {
      const dup = db
        .prepare("SELECT id FROM participants WHERE event_id = ? AND email = ? AND id != ?")
        .get(event.id, nextEmail, pid);
      if (dup) {
        return NextResponse.json(
          { error: "Another participant already uses that email." },
          { status: 409 }
        );
      }
    }

    let nextWishlist = existing.wishlist;
    if (parsed.data.initial_wishlist !== undefined) {
      const items = parsed.data.initial_wishlist
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((title) => ({
          id: crypto.randomUUID(),
          title,
          priority: "medium" as const,
        }));
      nextWishlist = JSON.stringify(items);
    }

    db.prepare(
      `UPDATE participants SET name = ?, email = ?, wishlist = ? WHERE id = ? AND event_id = ?`
    ).run(parsed.data.name ?? existing.name, nextEmail, nextWishlist, pid, event.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update participant error:", err);
    return NextResponse.json(
      { error: "Failed to update participant." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; pid: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, pid } = await context.params;
  const db = getDb();
  const event = db
    .prepare("SELECT * FROM events WHERE id = ? AND organizer_id = ?")
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  if (event.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Cannot delete participants after shuffling." },
      { status: 400 }
    );
  }

  const result = db
    .prepare("DELETE FROM participants WHERE id = ? AND event_id = ?")
    .run(pid, event.id);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
