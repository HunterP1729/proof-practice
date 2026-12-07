// Per-item practice history, kept in localStorage. Items you miss are drawn more often.
//
// Stored shape: { "<item id>": { right: number, wrong: number } }. Definitions and proofs
// share one store; their ids don't collide because proof ids are prefixed "proof:".

const KEY = "proof-practice:progress";

function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function createProgress(storage = browserStorage()) {
  let data = {};
  try {
    data = JSON.parse(storage?.getItem(KEY) ?? "{}") ?? {};
  } catch {
    data = {};
  }

  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage can be full or blocked; progress just won't persist.
    }
  };

  return {
    record(id, ok) {
      const s = (data[id] ??= { right: 0, wrong: 0 });
      if (ok) s.right++;
      else s.wrong++;
      save();
    },
    stats: (id) => data[id] ?? { right: 0, wrong: 0 },
    // Unseen items get a small boost; each miss raises the weight and each hit lowers it.
    weight(id) {
      const s = data[id];
      if (!s) return 1.5;
      return Math.max(0.2, (1 + 2 * s.wrong) / (1 + s.right));
    },
    // An item counts as learned once it has been answered right more often than wrong, twice.
    learned(id) {
      const s = data[id];
      return !!s && s.right >= 2 && s.right > s.wrong;
    },
    reset() {
      data = {};
      save();
    },
  };
}
