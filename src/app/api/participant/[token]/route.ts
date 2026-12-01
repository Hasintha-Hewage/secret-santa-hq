import { NextResponse } from "next/server";
import { getDb, parseWishlist } from "@/lib/db";
import type { AnonymousMessage, EventStatus, ParticipantPortalData } from "@/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: "Invalid magic link." }, { status: 404 });
  }

  const db = getDb();
  const me = db
    .prepare(
      `SELECT
         p.id, p.event_id, p.name, p.email, p.wishlist, p.avoid_notes,
         p.assigned_to_id, p.acknowledged, p.acknowledged_at,
         e.title AS event_title, e.budget, e.exchange_date, e.custom_note, e.status AS event_status,
         u.name AS organizer_name
       FROM participants p
       JOIN events e ON e.id = p.event_id
       JOIN users u ON u.id = e.organizer_id
       WHERE p.access_token = ?`
    )
    .get(token) as
    | {
        id: string;
        event_id: string;
        name: string;
        email: string;
        wishlist: string;
        avoid_notes: string;
        assigned_to_id: string | null;
        acknowledged: number;
        acknowledged_at: string | null;
        event_title: string;
        budget: string | null;
        exchange_date: string | null;
        custom_note: string | null;
        event_status: EventStatus;
        organizer_name: string;
      }
    | undefined;

  if (!me) {
    return NextResponse.json(
      { error: "Magic link not found or expired (the event may have been re-shuffled)." },
      { status: 404 }
    );
  }

  let assignedRecipient: ParticipantPortalData["assigned_recipient"] = null;
  if (me.assigned_to_id) {
    const rec = db
      .prepare(
        `SELECT id, name, wishlist, avoid_notes, wishlist_updated_at
         FROM participants WHERE id = ?`
      )
      .get(me.assigned_to_id) as
      | {
          id: string;
          name: string;
          wishlist: string;
          avoid_notes: string;
          wishlist_updated_at: string | null;
        }
      | undefined;

    if (rec) {
      assignedRecipient = {
        id: rec.id,
        name: rec.name,
        wishlist: parseWishlist(rec.wishlist),
        avoid_notes: rec.avoid_notes || "",
        updated_at: rec.wishlist_updated_at,
      };
    }
  }

  const messagesFromMySanta = db
    .prepare(
      `SELECT id, event_id, recipient_id, sender_role, body, created_at
       FROM anonymous_messages
       WHERE event_id = ? AND recipient_id = ?
       ORDER BY created_at ASC`
    )
    .all(me.event_id, me.id) as unknown as AnonymousMessage[];

  const messagesWithMyGiftee = me.assigned_to_id
    ? (db
        .prepare(
          `SELECT id, event_id, recipient_id, sender_role, body, created_at
           FROM anonymous_messages
           WHERE event_id = ? AND recipient_id = ?
           ORDER BY created_at ASC`
        )
        .all(me.event_id, me.assigned_to_id) as unknown as AnonymousMessage[])
    : [];

  const data: ParticipantPortalData = {
    event: {
      id: me.event_id,
      title: me.event_title,
      budget: me.budget,
      exchange_date: me.exchange_date,
      custom_note: me.custom_note,
      status: me.event_status,
      organizer_name: me.organizer_name,
    },
    me: {
      id: me.id,
      name: me.name,
      email: me.email,
      acknowledged: Boolean(me.acknowledged),
      acknowledged_at: me.acknowledged_at,
      wishlist: parseWishlist(me.wishlist),
      avoid_notes: me.avoid_notes || "",
    },
    assigned_recipient: assignedRecipient,
    messages_from_my_santa: messagesFromMySanta,
    messages_with_my_giftee: messagesWithMyGiftee,
  };

  return NextResponse.json(data);
}
