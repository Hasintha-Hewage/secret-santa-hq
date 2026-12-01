import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Blind Organizer GET /api/events/[id] never selects assigned_to_id in participant query", () => {
  const routePath = path.resolve("src/app/api/events/[id]/route.ts");
  const source = fs.readFileSync(routePath, "utf8");

  // Extract the rawParticipants SQL block
  const participantQueryMatch = source.match(
    /rawParticipants\s*=\s*db[\s\S]*?\.prepare\(\s*`([\s\S]*?)`/
  );
  assert.ok(participantQueryMatch, "Expected participant query in events/[id]/route.ts");

  const sql = participantQueryMatch[1];
  assert.equal(
    sql.includes("assigned_to_id"),
    false,
    "Participant list SQL must NEVER select assigned_to_id"
  );
  assert.equal(
    sql.includes("access_token"),
    false,
    "Participant list SQL must NEVER select access_token"
  );

  // Confirm pairings are strictly gated by status === 'REVEALED'
  assert.ok(
    source.includes('if (event.status === "REVEALED")'),
    "Pairings query must be gated behind event.status === 'REVEALED'"
  );
});

test("Grand Reveal endpoint requires REVEAL confirmation text", () => {
  const revealPath = path.resolve("src/app/api/events/[id]/reveal/route.ts");
  const source = fs.readFileSync(revealPath, "utf8");
  assert.ok(
    source.includes('!== "REVEAL"'),
    "Reveal route must enforce REVEAL confirmation text"
  );
});

test("Invite email template never embeds assigned recipient name (spoiler-safe)", () => {
  const emailPath = path.resolve("src/lib/email.ts");
  const source = fs.readFileSync(emailPath, "utf8");
  const interfaceMatch = source.match(
    /interface InviteEmailParams\s*\{([\s\S]*?)\}/
  );
  assert.ok(interfaceMatch, "Expected InviteEmailParams interface");
  assert.equal(
    interfaceMatch[1].includes("assigned"),
    false,
    "InviteEmailParams should not take assigned recipient so emails remain spoiler-free"
  );
});
