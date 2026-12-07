import assert from "node:assert/strict";
import { test } from "node:test";

import { ANIMALS, CORN, LEVELS, chapterMastery, choresFor, createGame, level, multiplier } from "../js/game.js";
import { createProgress } from "../js/progress.js";
import { SPRITES, spriteRects, spriteSvg } from "../js/sprites.js";

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

// A clock that can be moved forward a day at a time.
function clock(start = "2026-03-02T10:00:00") {
  let t = new Date(start);
  return { now: () => new Date(t), nextDay(n = 1) { t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + n, 10); } };
}

test("corn amounts follow the table", () => {
  const g = createGame(memoryStorage(), clock().now);
  assert.equal(g.award({ type: "def", ok: true }).gained, CORN.defRight);
  assert.equal(g.award({ type: "def", ok: false }).gained, 0);
  assert.equal(g.award({ type: "proof", firstTry: true, hard: false }).gained, CORN.proofFirstTry);
  assert.equal(g.award({ type: "proof", firstTry: false }).gained, 0);
  assert.equal(g.award({ type: "proof-help-solved" }).gained, CORN.proofWithHelp);
  assert.equal(g.award({ type: "match", correct: 3, total: 5 }).gained, 3 * CORN.matchItem);
});

test("the combo builds the multiplier, caps at x3 and resets on a miss", () => {
  assert.equal(multiplier(0), 1);
  assert.equal(multiplier(5), 2);
  assert.equal(multiplier(10), 3);
  assert.equal(multiplier(40), 3);
  const g = createGame(memoryStorage(), clock().now);
  for (let i = 0; i < 4; i++) g.award({ type: "def", ok: true });
  const fifth = g.award({ type: "def", ok: true });
  assert.equal(fifth.combo, 5);
  assert.equal(fifth.gained, CORN.defRight * 2);
  const miss = g.award({ type: "def", ok: false });
  assert.equal(miss.combo, 0);
  assert.ok(miss.miss);
  assert.equal(g.bestCombo, 5);
});

test("a mixed match round pays its hits, then breaks the combo", () => {
  const g = createGame(memoryStorage(), clock().now);
  const r = g.award({ type: "match", correct: 4, total: 5 });
  assert.equal(r.gained, 4 * CORN.matchItem);
  assert.equal(r.combo, 0);
  const perfect = g.award({ type: "match", correct: 5, total: 5 });
  assert.equal(perfect.gained, (5 * CORN.matchItem + CORN.matchPerfect) * 2);
});

test("levels have rising thresholds and report a level-up once", () => {
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].at > LEVELS[i - 1].at);
  assert.equal(level(0).title, "Farmhand");
  assert.equal(level(LEVELS[1].at).title, LEVELS[1].title);
  assert.equal(level(1e9).next, null);
  const g = createGame(memoryStorage(), clock().now);
  const ups = [];
  for (let i = 0; i < 5; i++) ups.push(g.award({ type: "proof", firstTry: true, hard: true }).levelUp);
  assert.deepEqual(ups.filter(Boolean), ["Stable Hand"]);
});

test("the day streak continues on consecutive days and breaks after a gap", () => {
  const c = clock();
  const g = createGame(memoryStorage(), c.now);
  assert.equal(g.streak, 0);
  g.award({ type: "def", ok: true });
  g.award({ type: "def", ok: true });
  assert.equal(g.streak, 1);
  c.nextDay();
  g.award({ type: "def", ok: false });
  assert.equal(g.streak, 2);
  c.nextDay(2);
  assert.equal(g.streak, 0, "a missed day shows as broken before practising");
  g.award({ type: "def", ok: true });
  assert.equal(g.streak, 1);
});

test("chores are three different kinds, fixed per day, and pay out once", () => {
  for (const day of ["2026-01-01", "2026-05-17", "2026-12-31"]) {
    const a = choresFor(day);
    assert.equal(a.length, 3);
    assert.equal(new Set(a.map((c) => c.kind)).size, 3);
    assert.deepEqual(choresFor(day), a);
  }
  const c = clock();
  const g = createGame(memoryStorage(), c.now);
  // Enough of everything to finish any chore set.
  let paid = 0;
  for (let i = 0; i < 3; i++) {
    for (const e of [
      { type: "match", correct: 5, total: 5 },
      { type: "proof", firstTry: true, hard: true },
      { type: "def", ok: true }, { type: "def", ok: true }, { type: "def", ok: true },
    ]) if (g.award(e).allChores) paid++;
  }
  assert.equal(paid, 1);
  assert.equal(g.eggs, 1);
  assert.ok(g.chores().every((ch) => ch.done && ch.count === ch.goal));
  c.nextDay();
  assert.ok(g.chores().every((ch) => !ch.done), "chores reset the next day");
});

test("game state persists, resets, and survives broken storage", () => {
  const storage = memoryStorage();
  createGame(storage, clock().now).award({ type: "proof", firstTry: true });
  assert.equal(createGame(storage, clock().now).corn, CORN.proofFirstTry);
  const g = createGame(storage, clock().now);
  g.reset();
  assert.equal(createGame(storage, clock().now).corn, 0);

  const corrupt = memoryStorage();
  corrupt.setItem("proof-practice:game", "{nope");
  assert.equal(createGame(corrupt, clock().now).corn, 0);
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const t = createGame(throwing, clock().now);
  t.award({ type: "def", ok: true });
  assert.equal(t.corn, CORN.defRight);
  createGame(null, clock().now).award({ type: "def", ok: false });
});

test("chapter mastery counts learned definitions and proofs", () => {
  const content = {
    definitions: [{ id: "a", chapter: 1 }, { id: "b", chapter: 1 }, { id: "c", chapter: 2 }],
    proofs: [{ id: "p", chapter: 1 }],
  };
  const progress = createProgress(memoryStorage());
  assert.equal(chapterMastery(progress, content, 1), 0);
  for (const id of ["a", "b", "proof:p"]) { progress.record(id, true); progress.record(id, true); }
  assert.equal(chapterMastery(progress, content, 1), 1);
  assert.equal(chapterMastery(progress, content, 7), 0);
});

test("every sprite is rectangular, uses known colours and renders", () => {
  for (const [name, grid] of Object.entries(SPRITES)) {
    const { rects } = spriteRects(grid);
    assert.ok(rects.length > 0, name);
    assert.match(spriteSvg(name), /^<svg [^>]*viewBox="0 0 \d+ \d+"/);
    assert.doesNotMatch(spriteSvg(name, { flat: true }), /var\(/);
  }
  for (const animal of Object.values(ANIMALS)) assert.ok(SPRITES[animal], animal);
  assert.throws(() => spriteRects([".O", "."]), /ragged/);
});
