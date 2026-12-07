// The farm game: corn (points), combo multiplier, farmer levels, a day streak and daily chores.
// Pure apart from the injected storage and clock, so it is fully testable.
//
// Stored shape (key "proof-practice:game"):
// { corn, bestCombo, streak, lastDay, eggs, chores: { day, counts: {kind: n}, done: [kind], paid } }
// The live combo is per session and is not stored.

const KEY = "proof-practice:game";

export const CORN = {
  defRight: 5,
  matchItem: 5,
  matchPerfect: 10,
  proofFirstTry: 30,
  proofHardBonus: 15,
  proofWithHelp: 10,
  allChores: 25,
};

export const LEVELS = [
  { at: 0, title: "Farmhand" },
  { at: 100, title: "Stable Hand" },
  { at: 300, title: "Shepherd" },
  { at: 700, title: "Rancher" },
  { at: 1400, title: "Barn Boss" },
  { at: 2500, title: "Lemma's Equal" },
];

// Each chapter's barnyard animal; it joins the yard at MASTERY_GOAL.
export const ANIMALS = { 1: "sheep", 2: "owl", 3: "hen", 4: "cow", 5: "goat", 6: "duck", 9: "rabbit", 10: "horse" };
export const MASTERY_GOAL = 0.7;

// Chore templates. `kind` is what award() counts; the day's three chores have different kinds.
export const CHORES = [
  { kind: "defRight", goal: 10, label: "Get 10 definitions right" },
  { kind: "defRight", goal: 15, label: "Get 15 definitions right" },
  { kind: "proofFirstTry", goal: 1, label: "Solve a proof on the first try" },
  { kind: "proofFirstTry", goal: 2, label: "Solve 2 proofs on the first try" },
  { kind: "combo", goal: 5, label: "Reach a 5 combo" },
  { kind: "combo", goal: 8, label: "Reach an 8 combo" },
  { kind: "perfectMatch", goal: 1, label: "Match a whole round perfectly" },
  { kind: "proofHard", goal: 1, label: "Solve a proof on hard" },
];

export const multiplier = (combo) => Math.min(3, 1 + Math.floor(combo / 5));

export function level(corn) {
  let i = 0;
  while (i + 1 < LEVELS.length && corn >= LEVELS[i + 1].at) i++;
  const next = LEVELS[i + 1] ?? null;
  return { index: i, title: LEVELS[i].title, floor: LEVELS[i].at, next: next?.at ?? null };
}

export function dayKey(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function previousDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

// Three chores of different kinds, the same for everyone on a given day.
export function choresFor(day) {
  let seed = [...day].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 2 ** 32;
  };
  const picked = [];
  const pool = [...CHORES];
  while (picked.length < 3 && pool.length) {
    const c = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    if (!picked.some((p) => p.kind === c.kind)) picked.push(c);
  }
  return picked;
}

// Fraction of a chapter's definitions and proofs that progress counts as learned.
export function chapterMastery(progress, content, chapter) {
  const ids = [
    ...content.definitions.filter((d) => d.chapter === chapter).map((d) => d.id),
    ...content.proofs.filter((p) => p.chapter === chapter).map((p) => `proof:${p.id}`),
  ];
  if (!ids.length) return 0;
  return ids.filter((id) => progress.learned(id)).length / ids.length;
}

function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const fresh = () => ({ corn: 0, bestCombo: 0, streak: 0, lastDay: null, eggs: 0, chores: null });

export function createGame(storage = browserStorage(), now = () => new Date()) {
  let data = fresh();
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object") data = { ...fresh(), ...saved };
  } catch {
    data = fresh();
  }
  if (!Number.isFinite(data.corn)) data.corn = 0;
  let combo = 0;

  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage can be full or blocked; the farm just won't persist.
    }
  };

  function today() {
    const day = dayKey(now());
    if (data.chores?.day !== day) data.chores = { day, counts: {}, done: [], paid: false };
    return day;
  }

  function touchStreak(day) {
    if (data.lastDay === day) return;
    data.streak = data.lastDay === previousDay(day) ? data.streak + 1 : 1;
    data.lastDay = day;
  }

  // Bumps chore counters and returns the chores this event finished.
  function countChores(day, bumps) {
    const state = data.chores;
    for (const [kind, n] of Object.entries(bumps)) {
      state.counts[kind] = kind === "combo" ? Math.max(state.counts[kind] ?? 0, n) : (state.counts[kind] ?? 0) + n;
    }
    const finished = choresFor(day).filter((c) => !state.done.includes(c.kind) && (state.counts[c.kind] ?? 0) >= c.goal);
    state.done.push(...finished.map((c) => c.kind));
    return finished;
  }

  return {
    get corn() { return data.corn; },
    get combo() { return combo; },
    get bestCombo() { return data.bestCombo; },
    get streak() {
      // A streak only counts if it reaches today or yesterday.
      const day = dayKey(now());
      return data.lastDay === day || data.lastDay === previousDay(day) ? data.streak : 0;
    },
    get eggs() { return data.eggs; },
    level: () => level(data.corn),
    chores() {
      const day = today();
      return choresFor(day).map((c) => ({
        ...c,
        count: Math.min(c.goal, data.chores.counts[c.kind] ?? 0),
        done: data.chores.done.includes(c.kind),
      }));
    },

    // event: { type: "def", ok } | { type: "match", correct, total }
    //      | { type: "proof", firstTry, solved, hard }   (firstTry: solved on the first check)
    //      | { type: "proof-help-solved" }               (solved later, after a miss or a hint)
    award(event) {
      const day = today();
      touchStreak(day);
      const before = level(data.corn).index;
      let base = 0;
      let hits = 0;
      let miss = false;
      const bumps = {};

      if (event.type === "def") {
        if (event.ok) { base = CORN.defRight; hits = 1; bumps.defRight = 1; } else miss = true;
      } else if (event.type === "match") {
        base = CORN.matchItem * event.correct;
        hits = event.correct;
        bumps.defRight = event.correct;
        if (event.correct === event.total) {
          base += CORN.matchPerfect;
          bumps.perfectMatch = 1;
        } else miss = true;
      } else if (event.type === "proof") {
        if (event.firstTry) {
          base = CORN.proofFirstTry + (event.hard ? CORN.proofHardBonus : 0);
          hits = 1;
          bumps.proofFirstTry = 1;
          if (event.hard) bumps.proofHard = 1;
        } else miss = true;
      } else if (event.type === "proof-help-solved") {
        base = CORN.proofWithHelp;
      }

      // Hits raise the combo first, so a mixed match round still pays for its right answers.
      combo += hits;
      const mult = multiplier(combo);
      let gained = base * mult;
      data.bestCombo = Math.max(data.bestCombo, combo);
      bumps.combo = combo;
      if (miss) combo = 0;

      const choresDone = countChores(day, bumps);
      let allChores = false;
      if (!data.chores.paid && data.chores.done.length >= 3) {
        data.chores.paid = true;
        data.eggs++;
        gained += CORN.allChores;
        allChores = true;
      }

      data.corn += gained;
      save();
      const after = level(data.corn);
      return {
        gained,
        combo,
        multiplier: mult,
        miss,
        levelUp: after.index > before ? after.title : null,
        choresDone,
        allChores,
      };
    },

    reset() {
      data = fresh();
      combo = 0;
      save();
    },
  };
}
