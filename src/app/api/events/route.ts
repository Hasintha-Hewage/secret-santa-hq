import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const createEventSchema = z.object({
  title: z.string().trim().min(2, "Event title must be at least 2 characters").max(120),
  budget: z.string().trim().max(60).optional().nullable(),
  exchange_date: z.string().trim().max(60).optional().nullable(),
  custom_note: z.string().trim().max(600).optional().nullable(),
});

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
         e.id, e.organizer_id, e.title, e.budget, e.exchange_date, e.custom_note,
         e.status, e.created_at, e.shuffled_at, e.revealed_at,
         COUNT(p.id) AS participant_count,
         COALESCE(SUM(CASE WHEN p.acknowledged = 1 THEN 1 ELSE 0 END), 0) AS acknowledged_count,
         (SELECT COUNT(*) FROM notifications n WHERE n.event_id = e.id AND n.read = 0) AS unread_notifications
       FROM events e
       LEFT JOIN participants p ON p.event_id = e.id
       WHERE e.organizer_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`
    )
    .all(session.user.id);

  return NextResponse.json({ events: rows });
}

export async function POST(request: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid event data" },
        { status: 400 }
      );
    }

    const { title, budget, exchange_date, custom_note } = parsed.data;
    const id = crypto.randomUUID();
    const db = getDb();

    db.prepare(
      `INSERT INTO events (id, organizer_id, title, budget, exchange_date, custom_note, status)
       VALUES (?, ?, ?, ?, ?, ?, 'DRAFT')`
    ).run(
      id,
      session.user.id,
      title,
      budget?.trim() || null,
      exchange_date?.trim() || null,
      custom_note?.trim() || null
    );

    const event = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json(
      { error: "Unable to create event." },
      { status: 500 }
    );
  }
}
