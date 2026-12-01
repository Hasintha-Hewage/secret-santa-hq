import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAppBaseUrl, getCurrentUser } from "@/lib/auth";
import type { SantaEvent } from "@/types";

/**
 * Returns ONLY a single participant's private invite URL on explicit request,
 * so organizers can share it over WhatsApp/Slack/Discord or test locally.
 * Still never exposes who they are assigned to!
 */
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
      { error: "Magic links are generated after shuffling." },
      { status: 400 }
    );
  }

  const participant = db
    .prepare(
      "SELECT id, name, access_token FROM participants WHERE id = ? AND event_id = ?"
    )
    .get(pid, event.id) as
    | { id: string; name: string; access_token: string | null }
    | undefined;

  if (!participant || !participant.access_token) {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  }

  const baseUrl = getAppBaseUrl(request.url);
  return NextResponse.json({
    name: participant.name,
    inviteUrl: `${baseUrl}/participant/${participant.access_token}`,
  });
}
