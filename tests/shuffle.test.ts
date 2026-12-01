import test from "node:test";
import assert from "node:assert/strict";
import {
  computeSecretSantaAssignments,
  generateAccessToken,
} from "../src/lib/shuffle.ts";

test("rejects fewer than 3 participants", () => {
  assert.throws(() => computeSecretSantaAssignments([]), /At least 3/);
  assert.throws(() => computeSecretSantaAssignments(["a"]), /At least 3/);
  assert.throws(() => computeSecretSantaAssignments(["a", "b"]), /At least 3/);
});

test("guarantees valid derangement and bijection across many sizes", () => {
  for (const n of [3, 4, 5, 8, 15, 30]) {
    const ids = Array.from({ length: n }, (_, i) => `elf-${i + 1}`);

    for (let trial = 0; trial < 40; trial++) {
      const { assignments, avoidedTwoCycles } = computeSecretSantaAssignments(ids);
      assert.equal(assignments.size, n);

      const receivers = new Set<string>();
      for (const giver of ids) {
        const receiver = assignments.get(giver);
        assert.ok(receiver, "Every giver must have a receiver");
        assert.notEqual(giver, receiver, "No participant may get themselves");
        receivers.add(receiver);
      }

      assert.equal(receivers.size, n, "Every participant must receive exactly once");
      assert.equal(avoidedTwoCycles, true, "Unconstrained Sattolo avoids 2-cycles");
    }
  }
});

test("honors mutual exclusion rules (couples / siblings)", () => {
  const ids = ["alice", "bob", "charlie", "dana", "eve", "frank"];
  const exclusions = [
    { a: "alice", b: "bob", mutual: true },
    { a: "charlie", b: "dana", mutual: true },
    { a: "eve", b: "frank", mutual: true },
  ];

  for (let trial = 0; trial < 80; trial++) {
    const { assignments } = computeSecretSantaAssignments(ids, exclusions);
    assert.equal(assignments.size, ids.length);
    assert.notEqual(assignments.get("alice"), "bob");
    assert.notEqual(assignments.get("bob"), "alice");
    assert.notEqual(assignments.get("charlie"), "dana");
    assert.notEqual(assignments.get("dana"), "charlie");
    assert.notEqual(assignments.get("eve"), "frank");
    assert.notEqual(assignments.get("frank"), "eve");

    // Ensure valid bijection & no self-matches
    const receivers = new Set(assignments.values());
    assert.equal(receivers.size, ids.length);
    for (const [g, r] of assignments) {
      assert.notEqual(g, r);
    }
  }
});

test("gracefully falls back to 2-cycle when tight exclusions require it", () => {
  // 4 people where (a,b) and (c,d) are excluded:
  // Valid solution exists only if a->c, c->a, b->d, d->b (or a->c->b->d->a single cycle)
  const ids = ["a", "b", "c", "d"];
  const exclusions = [
    { a: "a", b: "b", mutual: true },
    { a: "c", b: "d", mutual: true },
  ];
  const { assignments } = computeSecretSantaAssignments(ids, exclusions);
  assert.equal(assignments.size, 4);
  assert.notEqual(assignments.get("a"), "b");
  assert.notEqual(assignments.get("b"), "a");
  assert.notEqual(assignments.get("c"), "d");
  assert.notEqual(assignments.get("d"), "c");
});

test("throws helpful error when exclusion rules make pairing impossible", () => {
  const ids = ["a", "b", "c"];
  const impossible = [
    { a: "a", b: "b", mutual: true },
    { a: "a", b: "c", mutual: true },
  ];
  assert.throws(
    () => computeSecretSantaAssignments(ids, impossible),
    /Impossible exclusion rules/
  );
});

test("generates unique high-entropy URL-safe access tokens", () => {
  const tokens = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const t = generateAccessToken();
    assert.ok(t.length >= 24);
    assert.match(t, /^[A-Za-z0-9_-]+$/);
    tokens.add(t);
  }
  assert.equal(tokens.size, 100);
});
