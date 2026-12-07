// Proofs mode: shuffled step cards, grading an arrangement, and hints.
//
// A proof looks like
//   { id, chapter, section, technique, statement,
//     steps: [{ text, kind, ref? }], distractors?: [text], swappable?: [[i, j, ...]] }
// Cards are keyed "s<i>" for step i and "d<i>" for distractor i. `swappable` lists groups of
// step indices that may appear in any order among those positions.

import { shuffle } from "./util.js";

export const KINDS = {
  assumption: "premise",
  definition: "definition",
  implication: "implication",
  conclusion: "conclusion",
};

export const TECHNIQUES = {
  direct: "direct proof",
  contrapositive: "contrapositive",
  cases: "proof by cases",
  trivial: "trivial proof",
  vacuous: "vacuous proof",
  equivalence: "logical equivalence",
  contradiction: "contradiction",
  counterexample: "counterexample",
  existence: "existence",
  induction: "induction",
  "strong-induction": "strong induction",
  "minimum-counterexample": "minimum counterexample",
  biconditional: "biconditional",
};

export const DIFFICULTIES = {
  easy: { distractors: false, labels: true },
  normal: { distractors: true, labels: true },
  hard: { distractors: true, labels: false },
};

// Distractors are plain strings, so give them a believable kind label. Otherwise the
// label alone would give them away.
export function guessKind(text) {
  if (/^(Therefore|Thus|Hence|So the|In (both|every|either) case)/.test(text)) return "conclusion";
  if (/^(Assume|Let|Suppose|Consider|We prove|We show|Begin)/.test(text)) return "assumption";
  if (/for some integer|^Then \$[a-z] = /.test(text)) return "definition";
  return "implication";
}

export function buildCards(proof, { distractors = true } = {}, rng = Math.random) {
  const cards = proof.steps.map((s, i) => ({ key: `s${i}`, text: s.text, kind: s.kind, ref: s.ref ?? null }));
  if (distractors) {
    (proof.distractors ?? []).forEach((text, i) =>
      cards.push({ key: `d${i}`, text, kind: guessKind(text), ref: null, distractor: true }));
  }
  return shuffle(cards, rng);
}

const stepIndex = (key) => (key && key[0] === "s" ? Number(key.slice(1)) : -1);

// Step indices that may sit at position `slot`.
export function acceptable(proof, slot) {
  const ok = new Set([slot]);
  for (const group of proof.swappable ?? []) {
    if (group.includes(slot)) group.forEach((i) => ok.add(i));
  }
  const text = proof.steps[slot]?.text;
  proof.steps.forEach((s, i) => { if (s.text === text) ok.add(i); });
  return ok;
}

// keys: card keys in the order the student arranged them.
// Returns { marks: boolean per placed card, correct, total, solved }.
export function gradeOrder(proof, keys) {
  const marks = keys.map((key, slot) => slot < proof.steps.length && acceptable(proof, slot).has(stepIndex(key)));
  const correct = marks.filter(Boolean).length;
  const total = proof.steps.length;
  return { marks, correct, total, solved: correct === total && keys.length === total };
}

// The first position that is empty or wrong, and the card that belongs there.
// Returns null when the proof is already solved.
export function nextHint(proof, keys) {
  const { marks } = gradeOrder(proof, keys);
  const settled = new Set(keys.filter((_, i) => marks[i]).map(stepIndex));
  for (let slot = 0; slot < proof.steps.length; slot++) {
    if (marks[slot]) continue;
    const index = [...acceptable(proof, slot)].sort((a, b) => a - b).find((i) => !settled.has(i));
    return { slot, key: `s${index}`, step: proof.steps[index] };
  }
  return null;
}
