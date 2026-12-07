import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { buildMatchRound, buildQuestion, gradeMatch, resolveDirection } from "../js/definitions.js";
import { weightedSample } from "../js/util.js";

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const definitions = JSON.parse(readFileSync(new URL("../data/definitions.json", import.meta.url), "utf8"));

test("match rounds have distinct items and the same items as answers", () => {
  const rng = mulberry32(7);
  for (let r = 0; r < 50; r++) {
    const { items, answers } = buildMatchRound(definitions, 5, { rng });
    assert.equal(items.length, 5);
    assert.equal(new Set(items.map((d) => d.id)).size, 5);
    assert.equal(new Set(items.map((d) => d.term)).size, 5);
    assert.deepEqual(answers.map((d) => d.id).sort(), items.map((d) => d.id).sort());
  }
});

test("small pools give short rounds", () => {
  assert.equal(buildMatchRound(definitions.slice(0, 3), 5).items.length, 3);
});

test("matches grade by id", () => {
  const items = definitions.slice(0, 3);
  assert.deepEqual(gradeMatch(items, [items[0].id, items[2].id, null]), [true, false, false]);
});

test("questions always contain the answer once, with unique choices", () => {
  const rng = mulberry32(3);
  for (const item of definitions) {
    for (const side of ["term", "definition"]) {
      const q = buildQuestion(item, definitions, side, { rng });
      assert.equal(q.choices.length, 4);
      assert.equal(q.choices.filter((c) => c.id === item.id).length, 1);
      assert.equal(new Set(q.choices.map((c) => c.text)).size, 4);
      assert.equal(q.prompt, item[side]);
    }
  }
});

test("wrong choices prefer the same chapter", () => {
  const item = definitions.find((d) => d.id === "even");
  const q = buildQuestion(item, definitions, "term", { rng: mulberry32(9) });
  const chapters = q.choices.map((c) => definitions.find((d) => d.id === c.id).chapter);
  assert.ok(chapters.every((c) => c === 3));
});

test("mixed direction picks both sides", () => {
  const rng = mulberry32(5);
  const sides = new Set(Array.from({ length: 20 }, () => resolveDirection("mixed", rng)));
  assert.deepEqual([...sides].sort(), ["definition", "term"]);
  assert.equal(resolveDirection("term"), "term");
});

test("weighted sampling favours heavy items and never repeats", () => {
  const rng = mulberry32(11);
  let heavy = 0;
  for (let i = 0; i < 500; i++) {
    const [first] = weightedSample(["a", "b", "c"], 1, (x) => (x === "a" ? 8 : 1), rng);
    if (first === "a") heavy++;
  }
  assert.ok(heavy > 300, `heavy item drawn ${heavy}/500`);
  assert.deepEqual(weightedSample(["a", "b", "c"], 5, undefined, rng).sort(), ["a", "b", "c"]);
});
