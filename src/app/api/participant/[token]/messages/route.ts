import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const messageSchema = z.object({
  channel: z.enum(["to_giftee", "to_santa"]),
  body: z.string().trim().min(1, "Message cannot be empty").max(500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();

  const me = db
    .prepare(
      "SELECT id, event_id, assigned_to_id FROM participants WHERE access_token = ?"
    )
    .get(token) as
    | { id: string; event_id: string; assigned_to_id: string | null }
    | undefined;

  if (!me) {
    return NextResponse.json({ error: "Invalid magic link." }, { status: 404 });
  }

  try {
    const raw = await request.json();
    const parsed = messageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const { channel, body } = parsed.data;
    let recipientId: string;
    let senderRole: "SANTA" | "GIFTEE";

    if (channel === "to_giftee") {
      if (!me.assigned_to_id) {
        return NextResponse.json(
          { error: "No recipient assigned yet." },
          { status: 400 }
        );
      }
      recipientId = me.assigned_to_id;
      senderRole = "SANTA";
    } else {
      recipientId = me.id;
      senderRole = "GIFTEE";
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO anonymous_messages (id, event_id, recipient_id, sender_role, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, me.event_id, recipientId, senderRole, body, createdAt);

    return NextResponse.json(
      {
        message: {
          id,
          event_id: me.event_id,
          recipient_id: recipientId,
          sender_role: senderRole,
          body,
          created_at: createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Anonymous message error:", err);
    return NextResponse.json(
      { error: "Unable to send anonymous note." },
      { status: 500 }
    );
  }
}
