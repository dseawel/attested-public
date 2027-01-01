// The three Synoptic Gospels as the Parallels tool uses them.
export const GOSPELS = {
  mk: { id: 'mk', name: 'Mark', color: 'var(--mk)' },
  mt: { id: 'mt', name: 'Matthew', color: 'var(--mt)' },
  lk: { id: 'lk', name: 'Luke', color: 'var(--lk)' },
  // Kings & Chronicles: the history the Chronicler retold, and his retelling.
  sk: { id: 'sk', name: 'Samuel–Kings', color: 'var(--sk)' },
  ch: { id: 'ch', name: 'Chronicles', color: 'var(--ch)' },
};

// The six possible orders of writing. Each later Gospel is shown using the earlier ones as sources.
// Named theories are noted where one matches; the most widely held view, the Two-Source Hypothesis,
// has Matthew and Luke using Mark independently: pick Mark first and switch off the other source.
export const ORDERS = [
  { id: 'mk-mt-lk', order: ['mk', 'mt', 'lk'], label: 'Mark → Matthew → Luke', note: 'Farrer hypothesis' },
  { id: 'mk-lk-mt', order: ['mk', 'lk', 'mt'], label: 'Mark → Luke → Matthew', note: 'Wilke hypothesis' },
  { id: 'mt-mk-lk', order: ['mt', 'mk', 'lk'], label: 'Matthew → Mark → Luke', note: 'Augustinian hypothesis (traditional order)' },
  { id: 'mt-lk-mk', order: ['mt', 'lk', 'mk'], label: 'Matthew → Luke → Mark', note: 'Griesbach (or Two-Gospel) hypothesis' },
  { id: 'lk-mt-mk', order: ['lk', 'mt', 'mk'], label: 'Luke → Matthew → Mark' },
  { id: 'lk-mk-mt', order: ['lk', 'mk', 'mt'], label: 'Luke → Mark → Matthew' },
];
// Kings & Chronicles: most scholars hold that the Chronicler used Samuel–Kings (some argue both drew on an
// older shared account); the reverse is shown so you can try it.
export const KORDERS = [
  { id: 'sk-ch', order: ['sk', 'ch'], label: 'Samuel–Kings → Chronicles' },
  { id: 'ch-sk', order: ['ch', 'sk'], label: 'Chronicles → Samuel–Kings' },
];
export const orderById = (id) => ORDERS.find((o) => o.id === id) ?? KORDERS.find((o) => o.id === id) ?? ORDERS[0];

// The two sets Parallels compares. A passage id starting with k, or a writer from Samuel–Kings or Chronicles,
// belongs to Kings & Chronicles.
export const PSETS = {
  gospels: { id: 'gospels', label: 'Gospels', books: ['mk', 'mt', 'lk'], orders: ORDERS, dir: 'parallels', pref: 'porder', home: '6' },
  kings: { id: 'kings', label: 'Kings & Chronicles', books: ['sk', 'ch'], orders: KORDERS, dir: 'parallels-ot', pref: 'korder', home: 'k3' },
};
export const isKingsWriter = (w) => w === 'sk' || w === 'ch';
export const setOf = (passage, writer, fallback = 'gospels') =>
  (passage ? (String(passage).startsWith('k') ? PSETS.kings : PSETS.gospels)
    : writer ? (isKingsWriter(writer) ? PSETS.kings : PSETS.gospels) : PSETS[fallback] ?? PSETS.gospels);
