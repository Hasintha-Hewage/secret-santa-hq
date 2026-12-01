import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAppBaseUrl, getCurrentUser } from "@/lib/auth";
import { buildInviteEmailTemplate, dispatchEmail } from "@/lib/email";
import type { SantaEvent } from "@/types";

export async function POST(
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

  if (event.status === "DRAFT") {
    return NextResponse.json(
      { error: "Shuffle the event first before sending reminders." },
      { status: 400 }
    );
  }

  const participant = db
    .prepare(
      "SELECT id, name, email, access_token FROM participants WHERE id = ? AND event_id = ?"
    )
    .get(pid, event.id) as
    | { id: string; name: string; email: string; access_token: string | null }
    | undefined;

  if (!participant || !participant.access_token) {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  }

  const baseUrl = getAppBaseUrl(request.url);
  const magicLink = `${baseUrl}/participant/${participant.access_token}`;
  const template = buildInviteEmailTemplate({
    eventId: event.id,
    eventTitle: event.title,
    budget: event.budget,
    exchangeDate: event.exchange_date,
    customNote: event.custom_note,
    organizerName: session.user.name,
    participantName: participant.name,
    participantEmail: participant.email,
    magicLink,
    funnyMode: session.settings.funny_mode,
    isNudge: true,
  });

  const result = await dispatchEmail({
    eventId: event.id,
    toEmail: participant.email,
    toName: participant.name,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  db.prepare(
    "UPDATE participants SET last_emailed_at = datetime('now') WHERE id = ?"
  ).run(participant.id);

  // Never leak access_token or assigned_to_id in the response!
  return NextResponse.json({
    ok: true,
    mode: result.mode,
    status: result.status,
    participantName: participant.name,
  });
}
