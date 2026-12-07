// Definitions view: a drag-to-match board and a multiple-choice quiz.

import { DIRECTIONS, buildMatchRound, buildQuestion, gradeMatch, other, resolveDirection } from "./definitions.js";
import { $, choiceButtons } from "./dom.js";
import { weightedSample } from "./util.js";

const FORMATS = { match: "match", quiz: "quiz" };
const ROUND_SIZE = 5;
const SIDE_LABEL = { term: "Term", definition: "Definition" };

export function mountDefinitions(ctx) {
  const { settings, progress } = ctx;
  const status = $("def-status");
  const weightOf = (d) => progress.weight(d.id);
  const pool = () => ctx.pool(ctx.content.definitions);
  let score = { right: 0, total: 0 };

  choiceButtons($("def-format"), FORMATS, settings.defFormat, (v) => {
    settings.defFormat = v;
    ctx.save();
    start();
  });
  choiceButtons($("def-direction"), DIRECTIONS, settings.direction, (v) => {
    settings.direction = v;
    ctx.save();
    start();
  });

  function start() {
    $("match").hidden = settings.defFormat !== "match";
    $("quiz").hidden = settings.defFormat !== "quiz";
    status.classList.remove("error");
    if (pool().length < 4) {
      status.textContent = "Pick at least one chapter on the home page.";
      $("match").hidden = $("quiz").hidden = true;
      return;
    }
    if (settings.defFormat === "match") newRound();
    else newQuestion();
  }

  // ---- Match board -------------------------------------------------------
  // Each row has a prompt and one slot. Answer chips start in the bank and are dragged
  // (or clicked) into slots. Clicking a chip selects it; clicking another slot or chip
  // then swaps the two.
  const rows = $("match-rows");
  const bank = $("match-bank");
  let round = null;
  let checked = false;
  let selected = null;
  let lastDrag = 0;
  const dragged = () => {
    lastDrag = Date.now();
    select(null);
  };

  new globalThis.Sortable(bank, { group: "match", animation: 150, onStart: dragged, onEnd: dragged, onAdd: clearMarks });

  function chip(item, side) {
    const li = document.createElement("li");
    li.className = "chip";
    li.tabIndex = 0;
    li.dataset.id = item.id;
    li.innerHTML = ctx.tex(item[side]);
    return li;
  }

  function newRound() {
    round = buildMatchRound(pool(), ROUND_SIZE, { weightOf });
    round.side = resolveDirection(settings.direction);
    checked = false;
    selected = null;
    rows.replaceChildren();
    bank.replaceChildren();
    for (const item of round.items) {
      const li = document.createElement("li");
      li.className = "match-row";
      li.innerHTML = `<div class="match-prompt"><span class="side-tag">${SIDE_LABEL[round.side]}</span>
        <span>${ctx.tex(item[round.side])}</span></div><ul class="slot" aria-label="Drop the matching answer here"></ul>`;
      const slot = li.querySelector(".slot");
      new globalThis.Sortable(slot, {
        group: "match",
        animation: 150,
        onStart: dragged,
        onEnd: dragged,
        onAdd(evt) {
          // One chip per slot: whatever was already there goes where the dropped chip came from.
          [...slot.children].filter((c) => c !== evt.item).forEach((c) => evt.from.append(c));
          clearMarks();
        },
      });
      slot.addEventListener("click", (e) => { if (e.target === slot) placeSelected(slot); });
      rows.append(li);
    }
    for (const item of round.answers) bank.append(chip(item, other(round.side)));
    status.textContent = `Match each ${SIDE_LABEL[round.side].toLowerCase()} with its ${other(round.side)}.`;
  }

  function placeSelected(target) {
    if (!selected) return;
    const from = selected.parentElement;
    if (target !== bank) {
      const existing = target.firstElementChild;
      if (existing) from === bank ? bank.append(existing) : from.append(existing);
    }
    target.append(selected);
    select(null);
    clearMarks();
  }

  function select(el) {
    selected?.classList.remove("selected");
    selected = el;
    selected?.classList.add("selected");
  }

  // Swaps two chips' positions, whether each is in the bank or a slot.
  function swap(a, b) {
    const mark = document.createComment("");
    a.replaceWith(mark);
    b.replaceWith(a);
    mark.replaceWith(b);
    clearMarks();
  }

  $("view-definitions").addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c || $("match").hidden || Date.now() - lastDrag < 250) return;
    if (!selected) select(c);
    else if (selected === c) select(null);
    else if (c.parentElement === bank && selected.parentElement === bank) select(c);
    else {
      swap(selected, c);
      select(null);
    }
  });
  bank.addEventListener("click", (e) => { if (e.target === bank) placeSelected(bank); });
  $("view-definitions").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("chip")) {
      e.preventDefault();
      e.target.click();
    }
  });

  function placed() {
    return [...rows.querySelectorAll(".slot")].map((s) => s.firstElementChild?.dataset.id ?? null);
  }

  function clearMarks() {
    rows.querySelectorAll(".match-row").forEach((r) => r.classList.remove("correct", "wrong"));
  }

  $("match-check").addEventListener("click", () => {
    if (!round) return;
    const marks = gradeMatch(round.items, placed());
    rows.querySelectorAll(".match-row").forEach((r, i) => {
      r.classList.toggle("correct", marks[i]);
      r.classList.toggle("wrong", !marks[i]);
    });
    const n = marks.filter(Boolean).length;
    if (!checked) {
      round.items.forEach((item, i) => progress.record(item.id, marks[i]));
      ctx.reward({ type: "match", correct: n, total: marks.length });
    }
    checked = true;
    status.textContent = n === marks.length
      ? "All matched."
      : `${n} of ${marks.length} matched. Fix the red rows and check again.`;
  });

  $("match-reveal").addEventListener("click", () => {
    if (!round) return;
    const chips = new Map([...$("match").querySelectorAll(".chip")].map((c) => [c.dataset.id, c]));
    rows.querySelectorAll(".slot").forEach((slot, i) => slot.append(chips.get(round.items[i].id)));
    if (!checked) {
      round.items.forEach((item) => progress.record(item.id, false));
      ctx.reward({ type: "match", correct: 0, total: round.items.length });
    }
    checked = true;
    clearMarks();
    status.textContent = "Answers shown. Start a new round when you're ready.";
  });

  $("match-next").addEventListener("click", newRound);

  // ---- Quiz --------------------------------------------------------------
  let question = null;
  let answered = false;

  function newQuestion() {
    const [item] = weightedSample(pool(), 1, weightOf);
    question = buildQuestion(item, pool(), resolveDirection(settings.direction));
    answered = false;
    $("quiz-side").textContent = `${SIDE_LABEL[question.side]} · §${item.section}`;
    $("quiz-prompt").innerHTML = ctx.tex(question.prompt);
    const list = $("quiz-choices");
    list.replaceChildren();
    question.choices.forEach((c, i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice-btn";
      b.dataset.id = c.id;
      b.innerHTML = `<span class="choice-key">${i + 1}</span><span>${ctx.tex(c.text)}</span>`;
      b.addEventListener("click", () => answer(c.id));
      li.append(b);
      list.append(li);
    });
    $("quiz-next").hidden = true;
    showScore(`Choose the matching ${other(question.side)}.`);
  }

  function answer(id) {
    if (answered) return;
    answered = true;
    const ok = id === question.answerId;
    progress.record(question.answerId, ok);
    ctx.reward({ type: "def", ok });
    score.total++;
    if (ok) score.right++;
    $("quiz-choices").querySelectorAll("button").forEach((b) => {
      b.disabled = true;
      if (b.dataset.id === question.answerId) b.classList.add("correct");
      else if (b.dataset.id === id) b.classList.add("wrong");
    });
    $("quiz-next").hidden = false;
    $("quiz-next").focus();
    showScore(ok ? "Correct." : "Not quite. The correct answer is marked.");
  }

  function showScore(msg) {
    status.textContent = score.total ? `${msg} (${score.right} / ${score.total} this session)` : msg;
  }

  $("quiz-next").addEventListener("click", newQuestion);
  document.addEventListener("keydown", (e) => {
    if ($("view-definitions").hidden || $("quiz").hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const n = Number(e.key);
    if (!answered && n >= 1 && n <= question?.choices.length) answer(question.choices[n - 1].id);
  });

  return { show: start };
}
