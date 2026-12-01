import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { SantaEvent } from "@/types";

const exclusionSchema = z.object({
  participant_a_id: z.string().min(1),
  participant_b_id: z.string().min(1),
  mutual: z.boolean().optional().default(true),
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
  if (event.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Exclusions can only be edited before shuffling." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = exclusionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid exclusion rule." }, { status: 400 });
    }

    const { participant_a_id, participant_b_id, mutual } = parsed.data;
    if (participant_a_id === participant_b_id) {
      return NextResponse.json(
        { error: "Participants are already never matched with themselves!" },
        { status: 400 }
      );
    }

    // Verify both belong to this event
    const countRow = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM participants WHERE event_id = ? AND id IN (?, ?)"
      )
      .get(event.id, participant_a_id, participant_b_id) as { cnt: number };

    if (countRow.cnt !== 2) {
      return NextResponse.json(
        { error: "Both participants must belong to this event." },
        { status: 400 }
      );
    }

    const dup = db
      .prepare(
        `SELECT id FROM exclusions
         WHERE event_id = ? AND (
           (participant_a_id = ? AND participant_b_id = ?) OR
           (participant_a_id = ? AND participant_b_id = ? AND mutual = 1)
         )`
      )
      .get(event.id, participant_a_id, participant_b_id, participant_b_id, participant_a_id);

    if (dup) {
      return NextResponse.json(
        { error: "This exclusion rule already exists." },
        { status: 409 }
      );
    }

    const eid = crypto.randomUUID();
    db.prepare(
      `INSERT INTO exclusions (id, event_id, participant_a_id, participant_b_id, mutual)
       VALUES (?, ?, ?, ?, ?)`
    ).run(eid, event.id, participant_a_id, participant_b_id, mutual ? 1 : 0);

    return NextResponse.json({ id: eid }, { status: 201 });
  } catch (err) {
    console.error("Create exclusion error:", err);
    return NextResponse.json(
      { error: "Failed to add exclusion rule." },
      { status: 500 }
    );
  }
}
