import crypto from "crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAppBaseUrl, getCurrentUser } from "@/lib/auth";
import {
  computeSecretSantaAssignments,
  generateAccessToken,
} from "@/lib/shuffle";
import { buildInviteEmailTemplate, dispatchEmail } from "@/lib/email";
import type { SantaEvent } from "@/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const confirmReshuffle = Boolean(body?.confirmReshuffle);

  const db = getDb();
  const event = db
    .prepare("SELECT * FROM events WHERE id = ? AND organizer_id = ?")
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  if (event.status === "REVEALED") {
    return NextResponse.json(
      { error: "This event has already been revealed and cannot be shuffled again." },
      { status: 400 }
    );
  }

  if (event.status === "SHUFFLED" && !confirmReshuffle) {
    return NextResponse.json(
      {
        error:
          "This event is already shuffled. Pass confirmReshuffle=true if you explicitly want to re-draw all names and invalidate old links.",
      },
      { status: 409 }
    );
  }

  const participants = db
    .prepare("SELECT id, name, email FROM participants WHERE event_id = ?")
    .all(event.id) as Array<{ id: string; name: string; email: string }>;

  if (participants.length < 3) {
    return NextResponse.json(
      {
        error: `Need at least 3 participants to shuffle (currently ${participants.length}).`,
      },
      { status: 400 }
    );
  }

  const exclusions = db
    .prepare(
      "SELECT participant_a_id, participant_b_id, mutual FROM exclusions WHERE event_id = ?"
    )
    .all(event.id) as Array<{
    participant_a_id: string;
    participant_b_id: string;
    mutual: number;
  }>;

  let shuffleResult;
  try {
    shuffleResult = computeSecretSantaAssignments(
      participants.map((p) => p.id),
      exclusions.map((e) => ({
        a: e.participant_a_id,
        b: e.participant_b_id,
        mutual: Boolean(e.mutual),
      }))
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not find a valid pairing with current exclusions.",
      },
      { status: 422 }
    );
  }

  const tokensByParticipant = new Map<string, string>();
  for (const p of participants) {
    tokensByParticipant.set(p.id, generateAccessToken());
  }

  // Persist atomically inside a transaction
  db.exec("BEGIN IMMEDIATE");
  try {
    // Clear anonymous messages if re-shuffling so old Q&A doesn't mix with new pairings
    if (event.status === "SHUFFLED") {
      db.prepare("DELETE FROM anonymous_messages WHERE event_id = ?").run(
        event.id
      );
    }

    const updateParticipant = db.prepare(
      `UPDATE participants
       SET assigned_to_id = ?, access_token = ?, acknowledged = 0, acknowledged_at = NULL, last_emailed_at = datetime('now')
       WHERE id = ? AND event_id = ?`
    );

    for (const p of participants) {
      const assignedTo = shuffleResult.assignments.get(p.id)!;
      const token = tokensByParticipant.get(p.id)!;
      updateParticipant.run(assignedTo, token, p.id, event.id);
    }

    db.prepare(
      `UPDATE events SET status = 'SHUFFLED', shuffled_at = datetime('now') WHERE id = ?`
    ).run(event.id);

    db.prepare(
      `INSERT INTO notifications (id, event_id, organizer_id, type, message)
       VALUES (?, ?, ?, 'SHUFFLE', ?)`
    ).run(
      crypto.randomUUID(),
      event.id,
      session.user.id,
      `Shuffled ${participants.length} participants and dispatched secret invitations!`
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    console.error("Shuffle DB transaction error:", err);
    return NextResponse.json(
      { error: "Failed to save shuffled assignments." },
      { status: 500 }
    );
  }

  // Dispatch spoiler-free emails to all participants
  const baseUrl = getAppBaseUrl(request.url);
  let sentCount = 0;
  let failedCount = 0;
  let emailMode: "RESEND" | "LOCAL_OUTBOX" = "LOCAL_OUTBOX";

  for (const p of participants) {
    const token = tokensByParticipant.get(p.id)!;
    const magicLink = `${baseUrl}/participant/${token}`;
    const template = buildInviteEmailTemplate({
      eventId: event.id,
      eventTitle: event.title,
      budget: event.budget,
      exchangeDate: event.exchange_date,
      customNote: event.custom_note,
      organizerName: session.user.name,
      participantName: p.name,
      participantEmail: p.email,
      magicLink,
      funnyMode: session.settings.funny_mode,
      isNudge: false,
    });

    const result = await dispatchEmail({
      eventId: event.id,
      toEmail: p.email,
      toName: p.name,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    emailMode = result.mode;
    if (result.status === "SENT") sentCount++;
    else failedCount++;
  }

  // STRICT BLIND ORGANIZER RULE:
  // Return ONLY aggregate summary stats — zero pairings or tokens!
  return NextResponse.json({
    ok: true,
    status: "SHUFFLED",
    participantCount: participants.length,
    dispatchedCount: sentCount,
    failedCount,
    emailMode,
    avoidedTwoCycles: shuffleResult.avoidedTwoCycles,
  });
}
