import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptable, buildCards, gradeOrder, guessKind, nextHint } from "../js/proofs.js";

// Small seeded PRNG so runs are reproducible.
function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const proof = {
  id: "t",
  steps: [
    { text: "Assume x and y are odd.", kind: "assumption" },
    { text: "x = 2a + 1.", kind: "definition" },
    { text: "y = 2b + 1.", kind: "definition" },
    { text: "xy = 2(2ab + a + b) + 1.", kind: "implication" },
    { text: "So xy is odd.", kind: "conclusion" },
  ],
  distractors: ["Assume xy is odd."],
  swappable: [[1, 2]],
};

test("cards include distractors only when asked", () => {
  const rng = mulberry32(1);
  assert.equal(buildCards(proof, { distractors: false }, rng).length, 5);
  const all = buildCards(proof, { distractors: true }, rng);
  assert.equal(all.length, 6);
  assert.deepEqual(all.map((c) => c.key).sort(), ["d0", "s0", "s1", "s2", "s3", "s4"]);
  assert.ok(all.find((c) => c.key === "d0").distractor);
});

test("correct order solves the proof", () => {
  const g = gradeOrder(proof, ["s0", "s1", "s2", "s3", "s4"]);
  assert.deepEqual(g.marks, [true, true, true, true, true]);
  assert.ok(g.solved);
});

test("steps in a swappable group may be swapped", () => {
  assert.ok(gradeOrder(proof, ["s0", "s2", "s1", "s3", "s4"]).solved);
  assert.deepEqual([...acceptable(proof, 1)].sort(), [1, 2]);
});

test("wrong orders, distractors and missing steps fail", () => {
  const swapped = gradeOrder(proof, ["s0", "s1", "s3", "s2", "s4"]);
  assert.deepEqual(swapped.marks, [true, true, false, false, true]);
  assert.equal(swapped.solved, false);

  const withDistractor = gradeOrder(proof, ["d0", "s1", "s2", "s3", "s4"]);
  assert.equal(withDistractor.marks[0], false);
  assert.equal(withDistractor.solved, false);

  const short = gradeOrder(proof, ["s0", "s1", "s2", "s3"]);
  assert.equal(short.correct, 4);
  assert.equal(short.solved, false);

  const long = gradeOrder(proof, ["s0", "s1", "s2", "s3", "s4", "d0"]);
  assert.equal(long.marks[5], false);
  assert.equal(long.solved, false);
});

test("identical step texts are interchangeable", () => {
  const twin = { steps: [{ text: "A" }, { text: "B" }, { text: "B" }, { text: "C" }] };
  assert.ok(gradeOrder(twin, ["s0", "s2", "s1", "s3"]).solved);
});

test("hint points at the first wrong slot and an unused correct card", () => {
  assert.deepEqual(nextHint(proof, []).key, "s0");
  const h = nextHint(proof, ["s0", "s2", "s4"]);
  assert.equal(h.slot, 2);
  assert.equal(h.key, "s1"); // s2 already sits correctly in slot 1
  assert.equal(nextHint(proof, ["s0", "s1", "s2", "s3", "s4"]), null);
});

test("distractor kinds are guessed from wording", () => {
  assert.equal(guessKind("Assume that $x^2$ is even."), "assumption");
  assert.equal(guessKind("Therefore $f^{-1}(y) = 1$."), "conclusion");
  assert.equal(guessKind("Then $x = 2a$ for some integer $a$."), "definition");
  assert.equal(guessKind("So $ac - bd = n$."), "implication");
});
