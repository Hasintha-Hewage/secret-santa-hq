import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, parseWishlist } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type {
  EventNotification,
  ExclusionRule,
  OrganizerParticipantView,
  RevealedPairing,
  SantaEvent,
} from "@/types";

const updateEventSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  budget: z.string().trim().max(60).nullable().optional(),
  exchange_date: z.string().trim().max(60).nullable().optional(),
  custom_note: z.string().trim().max(600).nullable().optional(),
  markNotificationsRead: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const event = db
    .prepare(
      `SELECT id, organizer_id, title, budget, exchange_date, custom_note, status, created_at, shuffled_at, revealed_at
       FROM events WHERE id = ? AND organizer_id = ?`
    )
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  // STRICT BLIND ORGANIZER RULE:
  // Never select assigned_to_id or access_token in this query!
  const rawParticipants = db
    .prepare(
      `SELECT id, event_id, name, email, wishlist, acknowledged, acknowledged_at, last_emailed_at, created_at
       FROM participants
       WHERE event_id = ?
       ORDER BY created_at ASC`
    )
    .all(event.id) as Array<{
    id: string;
    event_id: string;
    name: string;
    email: string;
    wishlist: string;
    acknowledged: number;
    acknowledged_at: string | null;
    last_emailed_at: string | null;
    created_at: string;
  }>;

  const participants: OrganizerParticipantView[] = rawParticipants.map((p) => {
    const items = parseWishlist(p.wishlist);
    return {
      id: p.id,
      event_id: p.event_id,
      name: p.name,
      email: p.email,
      has_wishlist: items.length > 0,
      wishlist_count: items.length,
      ...(event.status === "DRAFT" ? { initial_wishlist: items } : {}),
      acknowledged: Boolean(p.acknowledged),
      acknowledged_at: p.acknowledged_at,
      last_emailed_at: p.last_emailed_at,
      created_at: p.created_at,
    };
  });

  const exclusions = db
    .prepare(
      `SELECT ex.id, ex.event_id, ex.participant_a_id, ex.participant_b_id, ex.mutual,
              pa.name AS participant_a_name, pb.name AS participant_b_name
       FROM exclusions ex
       JOIN participants pa ON pa.id = ex.participant_a_id
       JOIN participants pb ON pb.id = ex.participant_b_id
       WHERE ex.event_id = ?
       ORDER BY ex.created_at ASC`
    )
    .all(event.id) as Array<{
    id: string;
    event_id: string;
    participant_a_id: string;
    participant_b_id: string;
    mutual: number;
    participant_a_name: string;
    participant_b_name: string;
  }>;

  const formattedExclusions: ExclusionRule[] = exclusions.map((ex) => ({
    ...ex,
    mutual: Boolean(ex.mutual),
  }));

  const notifications = (
    db
      .prepare(
        `SELECT id, event_id, organizer_id, type, message, read, created_at
         FROM notifications
         WHERE event_id = ? AND organizer_id = ?
         ORDER BY created_at DESC
         LIMIT 25`
      )
      .all(event.id, session.user.id) as Array<{
      id: string;
      event_id: string;
      organizer_id: string;
      type: EventNotification["type"];
      message: string;
      read: number;
      created_at: string;
    }>
  ).map((n) => ({ ...n, read: Boolean(n.read) }));

  // ONLY query assignments when event.status === 'REVEALED'!
  let pairings: RevealedPairing[] | null = null;
  if (event.status === "REVEALED") {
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

    pairings = pairingRows.map((row) => ({
      giver_id: row.giver_id,
      giver_name: row.giver_name,
      giver_email: row.giver_email,
      receiver_id: row.receiver_id,
      receiver_name: row.receiver_name,
      receiver_email: row.receiver_email,
      acknowledged: Boolean(row.acknowledged),
      receiver_wishlist_count: parseWishlist(row.receiver_wishlist).length,
    }));
  }

  return NextResponse.json({
    event,
    participants,
    exclusions: formattedExclusions,
    notifications,
    pairings,
    stats: {
      total: participants.length,
      acknowledged: participants.filter((p) => p.acknowledged).length,
      with_wishlist: participants.filter((p) => p.has_wishlist).length,
    },
  });
}

export async function PATCH(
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

  try {
    const body = await request.json();
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    if (parsed.data.markNotificationsRead) {
      db.prepare(
        "UPDATE notifications SET read = 1 WHERE event_id = ? AND organizer_id = ?"
      ).run(event.id, session.user.id);
    }

    db.prepare(
      `UPDATE events
       SET title = ?, budget = ?, exchange_date = ?, custom_note = ?
       WHERE id = ?`
    ).run(
      parsed.data.title ?? event.title,
      parsed.data.budget !== undefined ? parsed.data.budget : event.budget,
      parsed.data.exchange_date !== undefined
        ? parsed.data.exchange_date
        : event.exchange_date,
      parsed.data.custom_note !== undefined
        ? parsed.data.custom_note
        : event.custom_note,
      event.id
    );

    const updated = db.prepare("SELECT * FROM events WHERE id = ?").get(event.id);
    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("Update event error:", err);
    return NextResponse.json(
      { error: "Unable to update event." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const result = db
    .prepare("DELETE FROM events WHERE id = ? AND organizer_id = ?")
    .run(id, session.user.id);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
