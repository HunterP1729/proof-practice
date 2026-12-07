// Entry point: loads content, keeps settings, and switches between the three views.

import { loadContent } from "./content.js";
import { $ } from "./dom.js";
import { createProgress } from "./progress.js";
import { spriteSvg } from "./sprites.js";
import { texToHtml } from "./tex.js";
import { CHAPTERS, byChapters } from "./util.js";
import { mountDefinitions } from "./ui-definitions.js";
import { mountFarm } from "./ui-farm.js";
import { mountProofs } from "./ui-proofs.js";

const SETTINGS_KEY = "proof-practice:settings";
const THEME_KEY = "proof-practice:theme";
const DEFAULTS = {
  chapters: Object.keys(CHAPTERS).map(Number),
  defFormat: "match",
  direction: "term",
  difficulty: "normal",
  technique: "all",
  pigName: "Lemma",
};

function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

async function main() {
  // katex and Sortable are classic deferred scripts; wait for them before rendering.
  if (document.readyState === "loading") await new Promise((r) => document.addEventListener("DOMContentLoaded", r));

  let content;
  try {
    content = await loadContent();
  } catch (err) {
    $("load-status").textContent = `${err.message}. Serve the folder over HTTP (npm start) rather than opening the file.`;
    $("load-status").classList.add("error");
    return;
  }
  $("load-status").hidden = true;

  const settings = loadSettings();
  const ctx = {
    content,
    settings,
    progress: createProgress(),
    tex: (text) => texToHtml(text, globalThis.katex),
    save() {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // Settings just won't persist.
      }
    },
    pool: (items) => items.filter(byChapters(settings.chapters)),
  };
  const farm = mountFarm(ctx);
  ctx.reward = farm.reward;

  const views = {
    home: { el: $("view-home"), show: renderHome },
    definitions: { el: $("view-definitions"), ...mountDefinitions(ctx) },
    proofs: { el: $("view-proofs"), ...mountProofs(ctx) },
  };

  function renderHome() {
    const list = $("chapter-list");
    list.replaceChildren();
    for (const [num, name] of Object.entries(CHAPTERS)) {
      const ch = Number(num);
      const nDefs = content.definitions.filter((d) => d.chapter === ch).length;
      const nProofs = content.proofs.filter((p) => p.chapter === ch).length;
      const li = document.createElement("li");
      li.innerHTML = `<label><input type="checkbox" value="${ch}"> <span class="ch-num">${ch}</span> ${name}
        <span class="muted">${nDefs} definitions, ${nProofs} proofs</span></label>`;
      const box = li.querySelector("input");
      box.checked = settings.chapters.includes(ch);
      box.addEventListener("change", () => {
        settings.chapters = [...list.querySelectorAll("input:checked")].map((b) => Number(b.value));
        ctx.save();
        updateCounts();
      });
      list.append(li);
    }
    updateCounts();
  }

  function updateCounts() {
    farm.renderHome();
    const defs = ctx.pool(content.definitions);
    const proofs = ctx.pool(content.proofs);
    const learned = (items, prefix = "") => items.filter((x) => ctx.progress.learned(prefix + x.id)).length;
    $("count-definitions").textContent = `${defs.length} terms · ${learned(defs)} learned`;
    $("count-proofs").textContent = `${proofs.length} proofs · ${learned(proofs, "proof:")} solved`;
  }

  const setAll = (chapters) => {
    settings.chapters = chapters;
    ctx.save();
    renderHome();
  };
  $("ch-all").addEventListener("click", () => setAll(DEFAULTS.chapters));
  $("ch-none").addEventListener("click", () => setAll([]));
  $("reset-progress").addEventListener("click", () => {
    if (confirm("Erase all saved practice progress, corn, chores and the barnyard?")) {
      ctx.progress.reset();
      farm.reset();
      updateCounts();
    }
  });

  function route() {
    const name = location.hash.slice(1) in views ? location.hash.slice(1) : "home";
    for (const [key, view] of Object.entries(views)) view.el.hidden = key !== name;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    farm.setPractice(name !== "home");
    views[name].show();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
}

function setupTheme() {
  const btn = $("theme-toggle");
  const current = () => document.documentElement.dataset.theme
    ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const label = () => { btn.textContent = current() === "dark" ? "light" : "dark"; };
  btn.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Theme just won't persist.
    }
    label();
  });
  label();
}

// The favicon is Lemma's head, drawn from the same sprite as the app.
function setupFavicon() {
  const link = document.querySelector('link[rel="icon"]');
  if (link) link.href = `data:image/svg+xml,${encodeURIComponent(spriteSvg("pig-head", { scale: 1, flat: true }))}`;
}

setupFavicon();
setupTheme();
main();
