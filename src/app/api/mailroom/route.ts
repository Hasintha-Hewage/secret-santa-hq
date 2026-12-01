import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const eventId = url.searchParams.get("eventId");
  const db = getDb();

  const emails = eventId
    ? db
        .prepare(
          `SELECT d.id, d.event_id, d.to_email, d.to_name, d.subject, d.html, d.text_body, d.mode, d.status, d.error_message, d.created_at
           FROM dispatched_emails d
           JOIN events e ON e.id = d.event_id
           WHERE e.organizer_id = ? AND d.event_id = ?
           ORDER BY d.created_at DESC
           LIMIT 100`
        )
        .all(session.user.id, eventId)
    : db
        .prepare(
          `SELECT d.id, d.event_id, d.to_email, d.to_name, d.subject, d.html, d.text_body, d.mode, d.status, d.error_message, d.created_at
           FROM dispatched_emails d
           JOIN events e ON e.id = d.event_id
           WHERE e.organizer_id = ?
           ORDER BY d.created_at DESC
           LIMIT 100`
        )
        .all(session.user.id);

  return NextResponse.json({
    emails,
    resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}
