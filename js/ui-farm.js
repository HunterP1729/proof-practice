// The farm layer: Lemma the black pig, the corn/combo HUD, toasts and banners, and the
// home page's pen, chores and barnyard. Practice screens report results through ctx.reward().

import { $ } from "./dom.js";
import { ANIMALS, MASTERY_GOAL, chapterMastery, createGame } from "./game.js";
import { spriteSvg } from "./sprites.js";
import { CHAPTERS } from "./util.js";

const SLEEP_AFTER_MS = 60_000;
const COMBO_PIPS = 10;

function pigMarkup(scale) {
  return `<span class="lemma-body">${spriteSvg("pig", { scale })}${spriteSvg("pig-blink", { scale })}</span>
    <span class="lemma-fx" aria-hidden="true"></span>`;
}

export function mountFarm(ctx) {
  const game = createGame();
  const hud = $("farm-hud");
  const toasts = $("farm-toasts");
  const banner = $("farm-banner");
  const name = () => ctx.settings.pigName || "Lemma";

  // ---- Lemma, in the HUD and in the home pen --------------------------------
  const hudPig = hud.querySelector(".lemma");
  hudPig.innerHTML = pigMarkup(3);
  const penPig = $("pen-pig");
  penPig.innerHTML = pigMarkup(5);

  let sleepTimer = 0;
  function wake() {
    hudPig.classList.remove("is-asleep");
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => hudPig.classList.add("is-asleep"), SLEEP_AFTER_MS);
  }
  document.addEventListener("pointerdown", wake);
  document.addEventListener("keydown", wake);

  // Restarts a one-shot CSS animation class.
  function react(pig, cls, fx) {
    pig.classList.remove("is-happy", "is-sad");
    void pig.offsetWidth;
    pig.classList.add(cls);
    pig.querySelector(".lemma-fx").innerHTML = fx;
    clearTimeout(pig.reactTimer);
    pig.reactTimer = setTimeout(() => pig.classList.remove(cls), 900);
  }

  // ---- HUD ------------------------------------------------------------------
  const cornIcon = spriteSvg("corn", { scale: 2 });
  function renderHud() {
    const lv = game.level();
    const span = lv.next ? lv.next - lv.floor : 1;
    const pct = lv.next ? Math.round(((game.corn - lv.floor) / span) * 100) : 100;
    const pips = Array.from({ length: COMBO_PIPS }, (_, i) =>
      `<i class="${i < Math.min(game.combo, COMBO_PIPS) ? "on" : ""}${i >= 4 ? " tier2" : ""}${i >= 9 ? " tier3" : ""}"></i>`).join("");
    const mult = Math.min(3, 1 + Math.floor(game.combo / 5));
    hud.querySelector(".hud-stats").innerHTML = `
      <span class="hud-corn" title="Corn">${cornIcon}<b>${game.corn}</b></span>
      <span class="hud-combo" title="Combo: answers right in a row">
        <span class="hud-label">combo ${game.combo}${mult > 1 ? ` <b>×${mult}</b>` : ""}</span>
        <span class="pips">${pips}</span></span>
      <span class="hud-level" title="${lv.next ? `${lv.next - game.corn} corn to the next level` : "Top level"}">
        <span class="hud-label">${lv.title}</span><span class="meter"><span style="width:${pct}%"></span></span></span>`;
    hudPig.classList.toggle("is-hot", game.combo >= 5);
    hudPig.setAttribute("aria-label", `${name()} the pig`);
  }

  function toast(html, kind = "") {
    const t = document.createElement("div");
    t.className = `toast ${kind}`;
    t.innerHTML = html;
    toasts.append(t);
    setTimeout(() => t.remove(), 1800);
  }

  let bannerTimer = 0;
  function showBanner(html) {
    banner.innerHTML = html;
    banner.hidden = false;
    banner.classList.remove("show");
    void banner.offsetWidth;
    banner.classList.add("show");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { banner.hidden = true; }, 2800);
  }

  function reward(event) {
    const r = game.award(event);
    wake();
    if (r.gained > 0) {
      react(hudPig, "is-happy", spriteSvg("heart", { scale: 3 }));
      toast(`+${r.gained} ${spriteSvg("corn", { scale: 2 })}${r.multiplier > 1 ? ` <b>×${r.multiplier}</b>` : ""}`);
    } else if (r.miss) {
      react(hudPig, "is-sad", spriteSvg("puff", { scale: 3 }));
    }
    for (const c of r.choresDone) toast(`${spriteSvg("egg", { scale: 2 })} Chore done: ${c.label}`, "chore");
    if (r.levelUp) showBanner(`${spriteSvg("pig-head", { scale: 3 })}<span>Level up! You're now a <b>${r.levelUp}</b>.</span>`);
    else if (r.allChores) showBanner(`${spriteSvg("egg", { scale: 4 })}<span>All chores done! +25 corn and an egg for the nest.</span>`);
    renderHud();
    return r;
  }

  // ---- Home -----------------------------------------------------------------
  function speech() {
    const lv = game.level();
    if (!game.corn) return `Oink! I'm ${name()}. Practise and I'll earn corn for the farm.`;
    if (game.streak >= 2) return `${game.streak} days in a row! The hens are impressed.`;
    if (game.chores().every((c) => c.done)) return "Chores are done. Time for a mud bath.";
    return `Farmer level: ${lv.title}. Snout's ready when you are.`;
  }

  function renderHome() {
    $("pen-speech").textContent = speech();
    $("pen-name").textContent = name();

    const lv = game.level();
    const pct = lv.next ? Math.round(((game.corn - lv.floor) / (lv.next - lv.floor)) * 100) : 100;
    const eggs = Array.from({ length: Math.min(game.eggs, 7) }, () => spriteSvg("egg", { scale: 2 })).join("");
    $("farm-stats").innerHTML = `
      <div class="stat"><span class="stat-label">Level</span><b>${lv.title}</b>
        <span class="meter"><span style="width:${pct}%"></span></span>
        <span class="muted">${lv.next ? `${lv.next - game.corn} corn to go` : "top of the farm"}</span></div>
      <div class="stat"><span class="stat-label">Corn</span><b class="corn-count">${cornIcon} ${game.corn}</b>
        <span class="muted">best combo ${game.bestCombo}</span></div>
      <div class="stat"><span class="stat-label">Streak</span><b>${game.streak} day${game.streak === 1 ? "" : "s"}</b>
        <span class="nest">${eggs || '<span class="muted">no eggs yet</span>'}</span></div>`;

    $("chore-list").innerHTML = game.chores().map((c) => `
      <li class="${c.done ? "done" : ""}"><span class="chore-box" aria-hidden="true">${c.done ? spriteSvg("egg", { scale: 2 }) : ""}</span>
        <span>${c.label}</span><span class="muted">${c.kind === "combo" ? `best ${c.count}` : `${c.count}/${c.goal}`}</span></li>`).join("");

    $("barnyard").innerHTML = Object.entries(ANIMALS).map(([ch, animal]) => {
      const m = chapterMastery(ctx.progress, ctx.content, Number(ch));
      const home = m >= MASTERY_GOAL;
      return `<li class="${home ? "home" : "locked"}" title="${home ? "Mastered" : `Joins at ${MASTERY_GOAL * 100}% learned`}">
        ${spriteSvg(animal, { scale: 3, label: animal })}
        <span class="yard-ch">Ch ${ch}</span><span class="yard-name">${CHAPTERS[ch]}</span>
        <span class="meter"><span style="width:${Math.round(Math.min(1, m / MASTERY_GOAL) * 100)}%"></span></span>
        <span class="muted">${Math.round(m * 100)}% learned</span></li>`;
    }).join("");
  }

  // Renaming is an inline field (window.prompt doesn't exist in the desktop app).
  $("pen-name").addEventListener("click", () => {
    const btn = $("pen-name");
    const input = document.createElement("input");
    input.className = "pen-name-input";
    input.maxLength = 20;
    input.value = name();
    input.setAttribute("aria-label", "Your pig's name");
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      const next = input.value.trim();
      if (keep && next) {
        ctx.settings.pigName = next;
        ctx.save();
      }
      input.replaceWith(btn);
      renderHome();
      renderHud();
      btn.focus();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") finish(true);
      else if (e.key === "Escape") finish(false);
    });
    input.addEventListener("blur", () => finish(true));
    btn.replaceWith(input);
    input.focus();
    input.select();
  });
  penPig.addEventListener("click", () => react(penPig, "is-happy", spriteSvg("heart", { scale: 4 })));

  renderHud();
  wake();

  return {
    reward,
    renderHome,
    setPractice(on) { hud.hidden = !on; },
    reset() {
      game.reset();
      renderHud();
      renderHome();
    },
  };
}
