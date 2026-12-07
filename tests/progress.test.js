import assert from "node:assert/strict";
import { test } from "node:test";

import { createProgress } from "../js/progress.js";
import { texToHtml, splitMath } from "../js/tex.js";

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

test("misses raise the weight and hits lower it", () => {
  const p = createProgress(memoryStorage());
  const fresh = p.weight("x");
  p.record("x", false);
  assert.ok(p.weight("x") > fresh);
  p.record("y", true);
  p.record("y", true);
  assert.ok(p.weight("y") < 1);
  assert.ok(p.learned("y"));
  assert.ok(!p.learned("x"));
});

test("progress persists through storage", () => {
  const storage = memoryStorage();
  createProgress(storage).record("x", true);
  assert.deepEqual(createProgress(storage).stats("x"), { right: 1, wrong: 0 });
});

test("broken or missing storage doesn't throw", () => {
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const p = createProgress(throwing);
  p.record("x", true);
  assert.equal(p.stats("x").right, 1);
  createProgress(null).record("x", false);
  const corrupt = memoryStorage();
  corrupt.setItem("proof-practice:progress", "{not json");
  assert.deepEqual(createProgress(corrupt).stats("x"), { right: 0, wrong: 0 });
});

test("math segments are split and text is escaped", () => {
  assert.deepEqual(splitMath("If $x$ is <odd>"), [
    { math: false, text: "If " }, { math: true, text: "x" }, { math: false, text: " is <odd>" },
  ]);
  const fakeKatex = { renderToString: (s) => `[${s}]` };
  assert.equal(texToHtml("a $x<y$ & b", fakeKatex), "a [x<y] &amp; b");
  assert.equal(texToHtml("costs \\$5", fakeKatex), "costs $5");
});
