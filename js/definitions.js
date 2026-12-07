// Definitions mode: building match rounds and multiple-choice questions, and grading them.
//
// A definition looks like { id, chapter, section, term, definition }.
// "Direction" names what is shown as the prompt: "term" shows the term and asks for its
// definition; "definition" shows the definition and asks for the term.

import { shuffle, weightedSample } from "./util.js";

export const DIRECTIONS = {
  term: "term → definition",
  definition: "definition → term",
  mixed: "mixed",
};

export const other = (side) => (side === "term" ? "definition" : "term");

export function resolveDirection(direction, rng = Math.random) {
  if (direction === "mixed") return rng() < 0.5 ? "term" : "definition";
  return direction;
}

// Picks up to `size` definitions with no repeated term or definition text, so every
// prompt has exactly one right answer.
export function buildMatchRound(pool, size, { rng = Math.random, weightOf } = {}) {
  const picked = [];
  const seen = new Set();
  for (const item of weightedSample(pool, pool.length, weightOf, rng)) {
    if (seen.has(item.term) || seen.has(item.definition)) continue;
    seen.add(item.term);
    seen.add(item.definition);
    picked.push(item);
    if (picked.length === size) break;
  }
  return { items: picked, answers: shuffle(picked, rng) };
}

// placed[i] is the id dropped next to items[i] (or null). Returns one boolean per item.
export function gradeMatch(items, placed) {
  return items.map((item, i) => placed[i] === item.id);
}

// One prompt with `n` choices. Wrong choices come from the same chapter when possible,
// so they are plausible.
export function buildQuestion(item, pool, side, { n = 4, rng = Math.random } = {}) {
  const answerSide = other(side);
  const usable = pool.filter((d) => d.id !== item.id && d[answerSide] !== item[answerSide]);
  const same = shuffle(usable.filter((d) => d.chapter === item.chapter), rng);
  const rest = shuffle(usable.filter((d) => d.chapter !== item.chapter), rng);
  const wrong = [];
  const texts = new Set([item[answerSide]]);
  for (const d of [...same, ...rest]) {
    if (wrong.length === n - 1) break;
    if (texts.has(d[answerSide])) continue;
    texts.add(d[answerSide]);
    wrong.push(d);
  }
  const choices = shuffle([item, ...wrong], rng).map((d) => ({ id: d.id, text: d[answerSide] }));
  return { item, side, prompt: item[side], choices, answerId: item.id };
}
