import crypto from "crypto";
import { Resend } from "resend";
import { getDb } from "./db";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface InviteEmailParams {
  eventId: string;
  eventTitle: string;
  budget: string | null;
  exchangeDate: string | null;
  customNote: string | null;
  organizerName: string;
  participantName: string;
  participantEmail: string;
  magicLink: string;
  funnyMode: boolean;
  isNudge?: boolean;
}

export interface AcknowledgeEmailParams {
  eventId: string;
  eventTitle: string;
  organizerEmail: string;
  organizerName: string;
  participantName: string;
  acknowledgedCount: number;
  totalCount: number;
  dashboardUrl: string;
  funnyMode: boolean;
}

/**
 * Generates a festive, funny, spoiler-free HTML email.
 * The assigned recipient is intentionally NEVER placed in the email text
 * so suspense is preserved until the recipient unwraps the gift box!
 */
export function buildInviteEmailTemplate(params: InviteEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const {
    eventTitle,
    budget,
    exchangeDate,
    customNote,
    organizerName,
    participantName,
    magicLink,
    funnyMode,
    isNudge,
  } = params;

  const formattedDate = exchangeDate
    ? new Date(exchangeDate).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const subject = isNudge
    ? funnyMode
      ? `🔔 Pssst ${participantName}! Your Secret Santa mission for "${eventTitle}" is waiting!`
      : `Reminder: View your Secret Santa assignment for "${eventTitle}"`
    : funnyMode
      ? `🎅 TOP SECRET: Your "${eventTitle}" Secret Santa Mission Has Arrived!`
      : `You're invited to "${eventTitle}" Secret Santa!`;

  const headline = isNudge
    ? funnyMode
      ? "The Reindeer Are Getting Impatient!"
      : "Friendly Reminder from Your Secret Santa Organizer"
    : funnyMode
      ? "Ho-Ho-Hold Everything — You Have a Secret Mission!"
      : "Your Secret Santa Match Is Ready!";

  const bodyCopy = funnyMode
    ? `Hi ${escapeHtml(participantName)},<br/><br/>
       <strong>${escapeHtml(organizerName)}</strong> just shook Santa's enchanted hat for <strong>${escapeHtml(eventTitle)}</strong>, and your secret gift mission is officially sealed inside a digital gift box!<br/><br/>
       We didn't put the name right here in case someone is peeking over your shoulder (we see you, Kevin). Click the magic button below to unwrap your match, accept your elf duty, and update your own wishlist so your Secret Santa doesn't panic-buy you novelty socks.`
    : `Hi ${escapeHtml(participantName)},<br/><br/>
       <strong>${escapeHtml(organizerName)}</strong> has drawn the Secret Santa assignments for <strong>${escapeHtml(eventTitle)}</strong>.<br/><br/>
       Use your private magic link below to view who you are gifting to, confirm your participation, and update your personal wishlist.`;

  const ctaLabel = funnyMode
    ? "🎁 Unwrap My Secret Match"
    : "View My Secret Santa Match";

  const detailsRows = [
    budget
      ? `<tr><td style="padding:8px 12px;color:#7f1d1d;font-weight:700;">💰 Budget Limit</td><td style="padding:8px 12px;color:#1f2937;">${escapeHtml(budget)}</td></tr>`
      : "",
    formattedDate
      ? `<tr><td style="padding:8px 12px;color:#7f1d1d;font-weight:700;">📅 Exchange Date</td><td style="padding:8px 12px;color:#1f2937;">${escapeHtml(formattedDate)}</td></tr>`
      : "",
    customNote
      ? `<tr><td style="padding:8px 12px;color:#7f1d1d;font-weight:700;">📜 Organizer Note</td><td style="padding:8px 12px;color:#1f2937;">${escapeHtml(customNote)}</td></tr>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#fdf6ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border-radius:20px;overflow:hidden;border:2px solid #f3d6c6;box-shadow:0 12px 32px rgba(153,27,27,0.12);">
          <tr>
            <td style="background:linear-gradient(135deg,#b91c1c 0%,#7f1d1d 55%,#14532d 100%);padding:36px 28px;text-align:center;">
              <div style="font-size:44px;line-height:1;margin-bottom:12px;">🎅🎁✨</div>
              <div style="display:inline-block;background:rgba(255,255,255,0.16);color:#fef3c7;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;">
                North Pole Classified Dispatch
              </div>
              <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.3;font-weight:800;">
                ${escapeHtml(headline)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px 24px 28px;color:#1f2937;font-size:16px;line-height:1.65;">
              <p style="margin:0 0 20px 0;">${bodyCopy}</p>
              ${
                detailsRows
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;margin:20px 0;">
                      ${detailsRows}
                    </table>`
                  : ""
              }
              <div style="text-align:center;margin:28px 0;">
                <a href="${escapeHtml(magicLink)}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;font-weight:800;font-size:16px;padding:16px 32px;border-radius:14px;box-shadow:0 6px 16px rgba(220,38,38,0.35);">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>
              <p style="margin:20px 0 0 0;font-size:13px;color:#6b7280;text-align:center;">
                🔒 This magic link is unique to <strong>${escapeHtml(participantName)}</strong> — don't forward it unless you want to blow your cover!
              </p>
              <p style="margin:8px 0 0 0;font-size:12px;color:#9ca3af;text-align:center;word-break:break-all;">
                ${escapeHtml(magicLink)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f9fafb;padding:18px 28px;text-align:center;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;">
              Sent with holiday cheer via <strong>Secret Santa HQ</strong> 🎄 • Blind Organizer Protection Enabled
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    headline,
    "",
    `Hi ${participantName},`,
    `${organizerName} has drawn names for "${eventTitle}"!`,
    budget ? `Budget: ${budget}` : null,
    formattedDate ? `Exchange Date: ${formattedDate}` : null,
    customNote ? `Note: ${customNote}` : null,
    "",
    `Open your private gift box & update your wishlist here:`,
    magicLink,
    "",
    "(Keep this link private — it belongs exclusively to you!)",
  ]
    .filter((line) => line !== null)
    .join("\n");

  return { subject, html, text };
}

export function buildAcknowledgeEmailTemplate(params: AcknowledgeEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const {
    eventTitle,
    organizerName,
    participantName,
    acknowledgedCount,
    totalCount,
    dashboardUrl,
    funnyMode,
  } = params;

  const subject = funnyMode
    ? `✅ ${participantName} accepted their Secret Santa mission! (${acknowledgedCount}/${totalCount} Elves Ready)`
    : `${participantName} confirmed participation in "${eventTitle}" (${acknowledgedCount}/${totalCount})`;

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e2e8f0;">
    <div style="font-size:32px;margin-bottom:8px;">🎄✅</div>
    <h2 style="margin:0 0 12px 0;color:#0f172a;">Hi ${escapeHtml(organizerName)},</h2>
    <p style="margin:0 0 16px 0;color:#334155;line-height:1.6;">
      <strong>${escapeHtml(participantName)}</strong> just opened their magic link and confirmed their Secret Santa assignment for <strong>${escapeHtml(eventTitle)}</strong>!
    </p>
    <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:14px 16px;color:#065f46;font-weight:700;margin-bottom:20px;">
      Progress: ${acknowledgedCount} / ${totalCount} ${funnyMode ? "Elves Ready" : "Participants Confirmed"}
    </div>
    <p style="margin:0 0 20px 0;font-size:13px;color:#64748b;">
      🤫 Don't worry — Blind Organizer Mode is active, so we're NOT telling you who they drew!
    </p>
    <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#15803d;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;">
      View Event Dashboard
    </a>
  </div>
</body>
</html>`;

  const text = `Hi ${organizerName},\n\n${participantName} confirmed their Secret Santa mission for "${eventTitle}"!\nProgress: ${acknowledgedCount}/${totalCount} ready.\n\nView dashboard: ${dashboardUrl}`;

  return { subject, html, text };
}

export async function dispatchEmail(input: {
  eventId: string | null;
  toEmail: string;
  toName: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ id: string; mode: "RESEND" | "LOCAL_OUTBOX"; status: "SENT" | "FAILED"; error?: string }> {
  const db = getDb();
  const id = crypto.randomUUID();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Secret Santa HQ <onboarding@resend.dev>";

  let mode: "RESEND" | "LOCAL_OUTBOX" = "LOCAL_OUTBOX";
  let status: "SENT" | "FAILED" = "SENT";
  let errorMessage: string | null = null;

  if (resendKey) {
    mode = "RESEND";
    try {
      const resend = new Resend(resendKey);
      const { error } = await resend.emails.send({
        from: fromEmail,
        to: [input.toEmail],
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      if (error) {
        status = "FAILED";
        errorMessage = error.message || "Resend API error";
      }
    } catch (err) {
      status = "FAILED";
      errorMessage = err instanceof Error ? err.message : "Failed to send via Resend";
    }
  }

  db.prepare(
    `INSERT INTO dispatched_emails (id, event_id, to_email, to_name, subject, html, text_body, mode, status, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.eventId,
    input.toEmail,
    input.toName,
    input.subject,
    input.html,
    input.text,
    mode,
    status,
    errorMessage
  );

  return {
    id,
    mode,
    status,
    error: errorMessage ?? undefined,
  };
}
