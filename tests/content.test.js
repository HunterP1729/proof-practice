import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { validateContent } from "../js/content.js";
import { CHAPTERS } from "../js/util.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const definitions = load("definitions.json");
const proofs = load("proofs.json");

test("shipped content is valid", () => {
  assert.deepEqual(validateContent(definitions, proofs), []);
});

test("every chapter has definitions and proofs", () => {
  for (const ch of Object.keys(CHAPTERS).map(Number)) {
    assert.ok(definitions.filter((d) => d.chapter === ch).length >= 5, `chapter ${ch} definitions`);
    assert.ok(proofs.filter((p) => p.chapter === ch).length >= 3, `chapter ${ch} proofs`);
  }
});

test("definitions don't give away their own term", () => {
  for (const d of definitions) {
    const plain = d.term.replace(/\$[^$]*\$/g, "").replace(/\(.*?\)/g, "").trim().toLowerCase();
    if (plain.length < 4) continue;
    assert.ok(!d.definition.toLowerCase().includes(plain), `${d.id}: "${plain}" appears in its definition`);
  }
});

test("every proof ends with a conclusion step", () => {
  for (const p of proofs) assert.equal(p.steps.at(-1).kind, "conclusion", p.id);
});

test("validator catches broken content", () => {
  const defs = [{ id: "even", chapter: 3, term: "Even", definition: "$n = 2k$" }];
  const bad = [
    { id: "a", chapter: 7, technique: "direct", statement: "x", steps: [{ text: "a", kind: "assumption" }] },
    {
      id: "b", chapter: 3, technique: "magic", statement: "$x",
      steps: [
        { text: "a", kind: "assumption", ref: "odd" },
        { text: "b", kind: "guess" },
        { text: "c\tc", kind: "conclusion" },
      ],
      distractors: ["a"],
      swappable: [[0, 5]],
    },
  ];
  const errors = validateContent(defs, bad).join("\n");
  for (const fragment of ["unknown chapter 7", "at least 3 steps", "unknown technique magic", "unbalanced $",
    "ref odd", "unknown kind guess", "control character", "same as a real step", "bad swappable"]) {
    assert.ok(errors.includes(fragment), `expected "${fragment}" in:\n${errors}`);
  }
});
