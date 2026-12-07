// Small shared helpers. No DOM, so everything here runs under node:test.

export const CHAPTERS = {
  1: "Sets",
  2: "Logic",
  3: "Direct Proof and Proof by Contrapositive",
  4: "More on Direct Proof and Proof by Contrapositive",
  5: "Existence and Proof by Contradiction",
  6: "Mathematical Induction",
  9: "Equivalence Relations",
  10: "Functions",
};

export function shuffle(items, rng = Math.random) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Picks n distinct items, each draw proportional to weightOf(item).
export function weightedSample(items, n, weightOf = () => 1, rng = Math.random) {
  const pool = items.map((item) => ({ item, w: Math.max(weightOf(item), 1e-6) }));
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, p) => a + p.w, 0);
    let r = rng() * total;
    let i = 0;
    while (i < pool.length - 1 && r >= pool[i].w) r -= pool[i++].w;
    out.push(pool.splice(i, 1)[0].item);
  }
  return out;
}

export const byChapters = (chapters) => (item) => chapters.includes(item.chapter);
