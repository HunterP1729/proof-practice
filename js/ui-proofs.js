// Proofs view: drag step cards from the bank into the proof, in order, then check.

import { $, choiceButtons } from "./dom.js";
import { DIFFICULTIES, KINDS, TECHNIQUES, buildCards, gradeOrder, nextHint } from "./proofs.js";
import { CHAPTERS, weightedSample } from "./util.js";

const LEVELS = { easy: "easy", normal: "normal", hard: "hard" };
const progressId = (proof) => `proof:${proof.id}`;

export function mountProofs(ctx) {
  const { settings, progress, content } = ctx;
  const view = $("view-proofs");
  const list = $("proof-list");
  const bank = $("proof-bank");
  const status = $("proof-status");
  const hintBox = $("proof-hint");
  const solution = $("proof-solution");

  let proof = null;
  let recorded = false;
  // Corn for this proof: "none" yet, "missed" the first try (a later solve still pays a little),
  // "paid", or "shown" (Show proof was used, so no corn).
  let payout = "none";
  let lastDrag = 0;

  const sortableOptions = {
    group: "proof",
    animation: 150,
    onStart: () => { lastDrag = Date.now(); },
    onEnd: () => { lastDrag = Date.now(); },
    onSort: changed,
  };
  new globalThis.Sortable(list, sortableOptions);
  new globalThis.Sortable(bank, sortableOptions);

  choiceButtons($("proof-difficulty"), LEVELS, settings.difficulty, (v) => {
    settings.difficulty = v;
    ctx.save();
    load(proof);
  });

  const techniqueSelect = $("proof-technique");
  techniqueSelect.addEventListener("change", () => {
    settings.technique = techniqueSelect.value;
    ctx.save();
    next();
  });

  function pool() {
    const inChapters = ctx.pool(content.proofs);
    return settings.technique === "all" ? inChapters : inChapters.filter((p) => p.technique === settings.technique);
  }

  function fillTechniques() {
    const present = new Set(ctx.pool(content.proofs).map((p) => p.technique));
    if (settings.technique !== "all" && !present.has(settings.technique)) settings.technique = "all";
    techniqueSelect.replaceChildren(new Option("all", "all"));
    for (const [key, label] of Object.entries(TECHNIQUES)) {
      if (present.has(key)) techniqueSelect.append(new Option(label, key));
    }
    techniqueSelect.value = settings.technique;
  }

  function next() {
    const candidates = pool().filter((p) => p !== proof);
    const [pick] = weightedSample(candidates.length ? candidates : pool(), 1, (p) => progress.weight(progressId(p)));
    load(pick ?? null);
  }

  function card(c) {
    const li = document.createElement("li");
    li.className = `card kind-${c.kind}`;
    li.tabIndex = 0;
    li.dataset.key = c.key;
    li.innerHTML = `<span class="kind">${KINDS[c.kind]}</span><span class="card-text">${ctx.tex(c.text)}</span>`;
    return li;
  }

  function load(p) {
    proof = p;
    recorded = false;
    payout = "none";
    list.replaceChildren();
    bank.replaceChildren();
    hintBox.hidden = true;
    solution.hidden = true;
    status.textContent = "";
    status.classList.remove("error");
    $("theorem").hidden = !p;
    if (!p) {
      status.textContent = "No proofs match. Pick more chapters on the home page, or another technique.";
      return;
    }
    const level = DIFFICULTIES[settings.difficulty];
    view.classList.toggle("no-labels", !level.labels);
    $("theorem-meta").textContent = `(§${p.section}, ${CHAPTERS[p.chapter]}) · ${TECHNIQUES[p.technique]}`;
    $("theorem-statement").innerHTML = ctx.tex(p.statement);
    for (const c of buildCards(p, { distractors: level.distractors })) bank.append(card(c));
    changed();
  }

  function keys() {
    return [...list.children].map((li) => li.dataset.key);
  }

  function changed() {
    list.querySelectorAll(".card").forEach((li) => li.classList.remove("correct", "wrong"));
    if (proof) $("proof-count").textContent = `${list.children.length} of ${proof.steps.length} steps`;
  }

  function recordOnce(ok) {
    if (recorded || !proof) return;
    recorded = true;
    progress.record(progressId(proof), ok);
  }

  function rewardCheck(solved) {
    if (payout === "none") {
      ctx.reward({ type: "proof", firstTry: solved, hard: settings.difficulty === "hard" });
      payout = solved ? "paid" : "missed";
    } else if (payout === "missed" && solved) {
      ctx.reward({ type: "proof-help-solved" });
      payout = "paid";
    }
  }

  function rewardMiss(final) {
    if (payout === "none") ctx.reward({ type: "proof", firstTry: false });
    if (payout !== "paid") payout = final ? "shown" : "missed";
  }

  // Clicking moves a card between the bank and the end of the proof.
  view.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c || Date.now() - lastDrag < 250) return;
    (c.parentElement === bank ? list : bank).append(c);
    changed();
    c.focus();
  });
  view.addEventListener("keydown", (e) => {
    const c = e.target.closest?.(".card");
    if (!c) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      c.click();
    } else if (e.altKey && c.parentElement === list && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const sib = e.key === "ArrowUp" ? c.previousElementSibling : c.nextElementSibling?.nextElementSibling;
      if (e.key === "ArrowUp" && !sib) return;
      list.insertBefore(c, sib ?? null);
      changed();
      c.focus();
    }
  });

  $("proof-check").addEventListener("click", () => {
    if (!proof) return;
    const g = gradeOrder(proof, keys());
    [...list.children].forEach((li, i) => {
      li.classList.toggle("correct", g.marks[i]);
      li.classList.toggle("wrong", !g.marks[i]);
    });
    recordOnce(g.solved);
    rewardCheck(g.solved);
    if (g.solved) {
      status.textContent = "Correct. The proof is complete. ∎";
      return;
    }
    const missing = g.total - list.children.length;
    status.textContent = `${g.correct} of ${g.total} steps are in the right place`
      + (missing > 0 ? `; ${missing} still missing.` : missing < 0 ? `; ${-missing} extra step${missing < -1 ? "s" : ""} don't belong.` : ".");
  });

  $("proof-hint-btn").addEventListener("click", () => {
    if (!proof) return;
    const h = nextHint(proof, keys());
    if (!h) {
      status.textContent = "Every step is already in place.";
      return;
    }
    recordOnce(false);
    rewardMiss(false);
    const el = view.querySelector(`.card[data-key="${h.key}"]`);
    el.remove();
    list.insertBefore(el, list.children[h.slot] ?? null);
    changed();
    el.classList.add("hinted");
    const def = h.step.ref && content.defsById.get(h.step.ref);
    hintBox.innerHTML = def
      ? `<p>Step ${h.slot + 1} uses <strong>${ctx.tex(def.term)}</strong>: ${ctx.tex(def.definition)}</p>`
      : `<p>Step ${h.slot + 1} has been placed for you.</p>`;
    hintBox.hidden = false;
  });

  $("proof-clear").addEventListener("click", () => {
    [...list.children].forEach((c) => bank.append(c));
    hintBox.hidden = true;
    status.textContent = "";
    changed();
  });

  $("proof-show").addEventListener("click", () => {
    if (!proof) return;
    recordOnce(false);
    rewardMiss(true);
    const items = proof.steps.map((s) => `<li class="card kind-${s.kind}"><span class="kind">${KINDS[s.kind]}</span>
      <span class="card-text">${ctx.tex(s.text)}</span></li>`).join("");
    solution.innerHTML = `<p class="bank-label"><em>Proof.</em></p><ol class="steps solved">${items}</ol><p class="qed">∎</p>`;
    solution.hidden = false;
    solution.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  $("proof-next").addEventListener("click", next);

  return {
    show() {
      fillTechniques();
      if (!proof || !pool().includes(proof)) next();
    },
  };
}
