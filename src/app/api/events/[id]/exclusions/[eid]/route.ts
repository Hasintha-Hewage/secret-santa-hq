import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { SantaEvent } from "@/types";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; eid: string }> }
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, eid } = await context.params;
  const db = getDb();
  const event = db
    .prepare("SELECT * FROM events WHERE id = ? AND organizer_id = ?")
    .get(id, session.user.id) as SantaEvent | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  if (event.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Exclusions are locked after shuffling." },
      { status: 400 }
    );
  }

  const res = db
    .prepare("DELETE FROM exclusions WHERE id = ? AND event_id = ?")
    .run(eid, event.id);

  if (res.changes === 0) {
    return NextResponse.json({ error: "Exclusion rule not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
