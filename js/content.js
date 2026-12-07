// Loads the JSON content and checks it is well formed.

import { CHAPTERS } from "./util.js";
import { KINDS, TECHNIQUES } from "./proofs.js";

// Returns a list of problems; empty means the content is valid.
export function validateContent(definitions, proofs) {
  const errors = [];
  const ids = new Set();
  const chapterOk = (c) => Object.hasOwn(CHAPTERS, c);
  const checkText = (where, text) => {
    if (typeof text !== "string" || !text.trim()) errors.push(`${where}: missing text`);
    else if (/[\t\n\f\r\b]/.test(text)) errors.push(`${where}: control character (unescaped backslash in JSON?)`);
    else if ((text.replace(/\\\$/g, "").match(/\$/g) ?? []).length % 2) {
      errors.push(`${where}: unbalanced $`);
    }
  };

  for (const d of definitions) {
    if (ids.has(d.id)) errors.push(`definition ${d.id}: duplicate id`);
    ids.add(d.id);
    if (!chapterOk(d.chapter)) errors.push(`definition ${d.id}: unknown chapter ${d.chapter}`);
    checkText(`definition ${d.id} term`, d.term);
    checkText(`definition ${d.id} definition`, d.definition);
  }

  const proofIds = new Set();
  for (const p of proofs) {
    const where = `proof ${p.id}`;
    if (proofIds.has(p.id)) errors.push(`${where}: duplicate id`);
    proofIds.add(p.id);
    if (!chapterOk(p.chapter)) errors.push(`${where}: unknown chapter ${p.chapter}`);
    if (!Object.hasOwn(TECHNIQUES, p.technique)) errors.push(`${where}: unknown technique ${p.technique}`);
    checkText(`${where} statement`, p.statement);
    if (!Array.isArray(p.steps) || p.steps.length < 3) {
      errors.push(`${where}: needs at least 3 steps`);
      continue;
    }
    p.steps.forEach((s, i) => {
      checkText(`${where} step ${i}`, s.text);
      if (!Object.hasOwn(KINDS, s.kind)) errors.push(`${where} step ${i}: unknown kind ${s.kind}`);
      if (s.ref && !ids.has(s.ref)) errors.push(`${where} step ${i}: ref ${s.ref} is not a definition id`);
    });
    (p.distractors ?? []).forEach((t, i) => {
      checkText(`${where} distractor ${i}`, t);
      if (p.steps.some((s) => s.text === t)) errors.push(`${where} distractor ${i}: same as a real step`);
    });
    for (const group of p.swappable ?? []) {
      if (group.length < 2 || group.some((i) => !Number.isInteger(i) || i < 0 || i >= p.steps.length)) {
        errors.push(`${where}: bad swappable group ${JSON.stringify(group)}`);
      }
    }
  }
  return errors;
}

export async function loadContent(fetchImpl = fetch) {
  const get = async (path) => {
    const res = await fetchImpl(path);
    if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
    return res.json();
  };
  const [definitions, proofs] = await Promise.all([get("data/definitions.json"), get("data/proofs.json")]);
  const errors = validateContent(definitions, proofs);
  if (errors.length) console.warn("Content problems:\n" + errors.join("\n"));
  return { definitions, proofs, defsById: new Map(definitions.map((d) => [d.id, d])) };
}
