import crypto from "crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureUserSettings, getAppBaseUrl } from "@/lib/auth";
import { buildAcknowledgeEmailTemplate, dispatchEmail } from "@/lib/email";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();

  const row = db
    .prepare(
      `SELECT
         p.id, p.name, p.event_id, p.acknowledged,
         e.title AS event_title, e.organizer_id,
         u.name AS organizer_name, u.email AS organizer_email
       FROM participants p
       JOIN events e ON e.id = p.event_id
       JOIN users u ON u.id = e.organizer_id
       WHERE p.access_token = ?`
    )
    .get(token) as
    | {
        id: string;
        name: string;
        event_id: string;
        acknowledged: number;
        event_title: string;
        organizer_id: string;
        organizer_name: string;
        organizer_email: string;
      }
    | undefined;

  if (!row) {
    return NextResponse.json({ error: "Invalid magic link." }, { status: 404 });
  }

  const alreadyAcked = Boolean(row.acknowledged);
  const nowIso = new Date().toISOString();

  if (!alreadyAcked) {
    db.prepare(
      `UPDATE participants
       SET acknowledged = 1, acknowledged_at = ?
       WHERE id = ?`
    ).run(nowIso, row.id);

    const counts = db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN acknowledged = 1 THEN 1 ELSE 0 END) AS acked
         FROM participants WHERE event_id = ?`
      )
      .get(row.event_id) as { total: number; acked: number };

    db.prepare(
      `INSERT INTO notifications (id, event_id, organizer_id, type, message)
       VALUES (?, ?, ?, 'ACKNOWLEDGE', ?)`
    ).run(
      crypto.randomUUID(),
      row.event_id,
      row.organizer_id,
      `${row.name} accepted their Secret Santa mission! (${counts.acked}/${counts.total} ready)`
    );

    const orgSettings = ensureUserSettings(row.organizer_id);
    if (orgSettings.notify_on_acknowledge) {
      const baseUrl = getAppBaseUrl(request.url);
      const dashboardUrl = `${baseUrl}/events/${row.event_id}`;
      const tpl = buildAcknowledgeEmailTemplate({
        eventId: row.event_id,
        eventTitle: row.event_title,
        organizerEmail: row.organizer_email,
        organizerName: row.organizer_name,
        participantName: row.name,
        acknowledgedCount: counts.acked,
        totalCount: counts.total,
        dashboardUrl,
        funnyMode: orgSettings.funny_mode,
      });

      await dispatchEmail({
        eventId: row.event_id,
        toEmail: row.organizer_email,
        toName: row.organizer_name,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
      });
    }
  }

  return NextResponse.json({
    ok: true,
    acknowledged: true,
    acknowledged_at: nowIso,
    alreadyAcknowledged: alreadyAcked,
  });
}
