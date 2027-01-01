// Later layers: passages that every surviving copy has, but that scholars argue were not part of the book as its
// writer first wrote it ('later': added, or another letter joined on), or that the writer quoted from something
// older ('older'). These are judgments, not counts: they never change Attested's confidence colors. Each gives how
// widely the view is held (TIERS).
// `ref` is [book, fromChapter, fromVerse, toChapter, toVerse].

export const TIERS = {
  wide: { label: 'Widely agreed' },
  many: { label: 'Many scholars' },
  debated: { label: 'Debated' },
  minority: { label: 'Minority view' },
};

export const LAYER_KINDS = {
  later: { label: 'In every copy, but argued to be a later layer' },
  older: { label: 'Older than the book' },
};

export const LAYERS = [
  { id: 'john-21', kind: 'later', tier: 'many', ref: ['john', 21, 1, 21, 25] },
  { id: 'women-silent', kind: 'later', tier: 'debated', ref: ['1-corinthians', 14, 34, 14, 35] },
  { id: '1thess-2', kind: 'later', tier: 'debated', ref: ['1-thessalonians', 2, 13, 2, 16] },
  { id: '2cor-6', kind: 'later', tier: 'debated', ref: ['2-corinthians', 6, 14, 7, 1] },
  { id: '2cor-10-13', kind: 'later', tier: 'debated', ref: ['2-corinthians', 10, 1, 13, 14] },
  { id: 'romans-16', kind: 'later', tier: 'minority', ref: ['romans', 16, 1, 16, 23] },
  { id: 'luke-1-2', kind: 'later', tier: 'minority', ref: ['luke', 1, 5, 2, 52] },
  { id: '1cor-15', kind: 'older', tier: 'wide', ref: ['1-corinthians', 15, 3, 15, 5] },
  { id: 'phil-2', kind: 'older', tier: 'many', ref: ['philippians', 2, 6, 2, 11] },
  { id: 'col-1', kind: 'older', tier: 'many', ref: ['colossians', 1, 15, 1, 20] },
  { id: 'john-1', kind: 'older', tier: 'debated', ref: ['john', 1, 1, 1, 18] },
];

// The layers that touch a chapter: where each starts and ends within it (null when it starts or ends elsewhere).
export function layersIn(slug, chapter) {
  return LAYERS.filter((l) => l.ref[0] === slug && l.ref[1] <= chapter && chapter <= l.ref[3]).map((l) => ({
    ...l,
    startsAt: l.ref[1] === chapter ? l.ref[2] : null,
    endsAt: l.ref[3] === chapter ? l.ref[4] : null,
  }));
}

export const layerRef = (l, name) => {
  const [, c1, v1, c2, v2] = l.ref;
  return c1 === c2 ? `${name} ${c1}:${v1}–${v2}` : `${name} ${c1}:${v1}–${c2}:${v2}`;
};
