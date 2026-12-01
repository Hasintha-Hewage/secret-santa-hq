import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, parseWishlist } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { RevealedPairing, SantaEvent } from "@/types";

const revealSchema = z.object({
  confirmation: z.string(),
});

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

  if (event.status === "DRAFT") {
    return NextResponse.json(
      { error: "You must shuffle the event before triggering the Grand Reveal." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = revealSchema.safeParse(body);
  if (!parsed.success || parsed.data.confirmation.trim().toUpperCase() !== "REVEAL") {
    return NextResponse.json(
      { error: 'Please type "REVEAL" to confirm unmasking all pairings.' },
      { status: 400 }
    );
  }

  if (event.status !== "REVEALED") {
    db.prepare(
      `UPDATE events SET status = 'REVEALED', revealed_at = datetime('now') WHERE id = ?`
    ).run(event.id);

    db.prepare(
      `INSERT INTO notifications (id, event_id, organizer_id, type, message)
       VALUES (?, ?, ?, 'REVEAL', ?)`
    ).run(
      crypto.randomUUID(),
      event.id,
      session.user.id,
      "The Grand Reveal has been triggered! All Secret Santa pairings are now unmasked."
    );
  }

  const pairingRows = db
    .prepare(
      `SELECT
         g.id AS giver_id, g.name AS giver_name, g.email AS giver_email, g.acknowledged AS acknowledged,
         r.id AS receiver_id, r.name AS receiver_name, r.email AS receiver_email, r.wishlist AS receiver_wishlist
       FROM participants g
       JOIN participants r ON r.id = g.assigned_to_id
       WHERE g.event_id = ?
       ORDER BY g.name ASC`
    )
    .all(event.id) as Array<{
    giver_id: string;
    giver_name: string;
    giver_email: string;
    acknowledged: number;
    receiver_id: string;
    receiver_name: string;
    receiver_email: string;
    receiver_wishlist: string;
  }>;

  const pairings: RevealedPairing[] = pairingRows.map((row) => ({
    giver_id: row.giver_id,
    giver_name: row.giver_name,
    giver_email: row.giver_email,
    receiver_id: row.receiver_id,
    receiver_name: row.receiver_name,
    receiver_email: row.receiver_email,
    acknowledged: Boolean(row.acknowledged),
    receiver_wishlist_count: parseWishlist(row.receiver_wishlist).length,
  }));

  return NextResponse.json({
    ok: true,
    status: "REVEALED",
    pairings,
  });
}
