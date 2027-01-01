// Hand corrections to the word matching in Parallels, applied over the automatic pairs (pipeline/parallels2.py) as
// each passage loads. One line per pair, the words named as in the editor's keys, chapter:verse:word index:
//   [passage, 'mk|mt', '10:46:14', '20:29:7', kind]
// kind: 'v' word for word, 'e' the same word in another form, 'w' another word for the same thing, 'x' not a match
// (takes the pair away). The first Gospel of the pair name goes with the first word. A kind ending in '+' ('v+')
// adds the pair alongside the word's existing partner instead of replacing it, for a word drawn from two places.
export const PAIR_FIXES = [
  // Bartimaeus: Mark's "a large crowd" (ὄχλου ἱκανοῦ) and Matthew's (ὄχλος πολύς), which a stray "and" kept apart.
  [193, 'mk|mt', '10:46:14', '20:29:7', 'e'], // ὄχλου / ὄχλος: crowd, another form
  [193, 'mk|mt', '10:46:15', '20:29:8', 'w'], // ἱκανοῦ / πολύς: large, another word
  [193, 'mk|mt', '10:46:13', '20:30:0', 'x'], // καὶ ("with") / Καὶ ("And behold"): not the same "and"
  // Adultery: "if your eye causes you to stumble": Mark's ἐάν (with the subjunctive) and Matthew's εἰ (with the
  // indicative), two words for "if".
  [23, 'mk|mt', '9:47:1', '5:29:0', 'w'],
  // Temptations and Trespasses: Matthew 18:8 folds Mark's hand (9:43) and foot (9:45) into one saying. Its "causes you
  // to stumble, cut it off" follows the foot verse's word order; "it is better for you" stands in both.
  [131, 'mk|mt', '9:45:5', '18:8:9', 'e'],   // σκανδαλίζῃ / σκανδαλίζει: subjunctive, indicative
  [131, 'mk|mt', '9:45:6', '18:8:10', 'v'],  // σε
  [131, 'mk|mt', '9:45:7', '18:8:11', 'e'],  // ἀπόκοψον / ἔκκοψον: "cut off", "cut out": one verb, another prefix
  [131, 'mk|mt', '9:45:8', '18:8:12', 'v'],  // αὐτόν
  [131, 'mk|mt', '9:45:9', '18:8:17', 'v+'], // καλόν, also from 9:43
  [131, 'mk|mt', '9:45:11', '18:8:18', 'e'], // σε / σοί: "for you to enter", "good for you"
  // Welcoming a child: Mark's "one of such children" (ἓν τῶν τοιούτων παιδίων) is Luke's "this child" (τοῦτο τὸ
  // παιδίον), the child standing there. Told in both passages.
  [129, 'mk|lk', '9:37:5', '9:48:8', 'e'], // παιδίων / παιδίον
  [129, 'mk|lk', '9:37:4', '9:48:6', 'e'], // τοιούτων / τοῦτο: "such", "this": close, so another form
  [63, 'mk|lk', '9:37:5', '9:48:8', 'e'],
  [63, 'mk|lk', '9:37:4', '9:48:6', 'e'],
  // Who argued: Luke's "them" (ἐν αὐτοῖς, which the BSB gives as "the disciples") is Matthew's "the disciples".
  [129, 'mt|lk', '18:1:6', '9:46:4', 'w'], // μαθηταί / αὐτοῖς
  [92, 'mt|lk', '13:17:9', '10:24:8', 'w'], // ἐπεθύμησαν / ἠθέλησαν: longed / desired, another word
  // "Whoever welcomes one such child": Mark's opening words, which the aligner passed over.
  [129, 'mk|mt', '9:37:0', '18:5:1', 'v'], // Ὃς
  [129, 'mk|mt', '9:37:1', '18:5:2', 'e'], // ἄν / ἐάν
  [129, 'mk|mt', '9:37:5', '18:5:5', 'e'], // παιδίων / παιδίον
  [129, 'mt|lk', '18:5:6', '9:48:6', 'e'], // τοιοῦτο / τοῦτο: "such", "this"
  // The millstone: Mark's "thrown into the sea" (βέβληται), Luke's "hurled" (ἔρριπται), Matthew's "drowned"
  // (καταποντισθῇ, "sunk"). Three verbs in the same place, for the same end.
  [131, 'mk|lk', '9:42:25', '17:2:11', 'w'],
  [131, 'mk|mt', '9:42:25', '18:6:23', 'w'],
  [131, 'mt|lk', '18:6:23', '17:2:11', 'w'],
  // "Stumbling blocks must come": Luke's τὰ σκάνδαλα is Matthew's (18:7). The aligner had tied Luke's noun to the verb
  // "causes to stumble" (σκανδαλίσῃ) of the millstone saying instead, whose own match is Luke 17:2.
  [131, 'mt|lk', '18:7:10', '17:1:10', 'v'], // σκάνδαλα
  [131, 'mt|lk', '18:7:9', '17:1:9', 'v'],   // τὰ
  [131, 'mt|lk', '18:6:3', '17:2:17', 'v'],  // σκανδαλίσῃ
  [131, 'mk|lk', '9:42:3', '17:2:17', 'v'],  // σκανδαλίσῃ
  // The same verses again in Temptations and Trespasses (part 2).
  [178, 'mk|lk', '9:42:25', '17:2:11', 'w'],
  [178, 'mk|mt', '9:42:25', '18:6:23', 'w'],
  [178, 'mt|lk', '18:6:23', '17:2:11', 'w'],
  [178, 'mt|lk', '18:7:10', '17:1:10', 'v'],
  [178, 'mt|lk', '18:7:9', '17:1:9', 'v'],
  [178, 'mt|lk', '18:6:3', '17:2:17', 'v'],
  [178, 'mk|lk', '9:42:3', '17:2:17', 'v'],
];

// The passage-relative index of a word (its verse's offset in the passage plus its place in the verse).
const at = (p, g, ref) => {
  const [c, v, i] = ref.split(':').map(Number);
  const vs = p.cols?.[g]?.find((x) => x.c === c && x.v === v);
  return vs ? vs.o + i : null;
};

// Apply the corrections to a passage group (g-NN.json) as it loads.
export function fixPairs(group) {
  const list = Array.isArray(group) ? group : group?.passages ?? Object.values(group ?? {});
  for (const [n, key, ra, rb, kind] of PAIR_FIXES) {
    const p = list.find((x) => x && String(x.n) === String(n));
    if (!p?.pairs) continue;
    const [ga, gb] = key.split('|');
    const flip = !p.pairs[key] && p.pairs[`${gb}|${ga}`];
    const k = flip ? `${gb}|${ga}` : key;
    let a = at(p, ga, ra), b = at(p, gb, rb);
    if (a == null || b == null) continue;
    if (flip) [a, b] = [b, a];
    const also = kind.endsWith('+'), cls = kind.replace('+', '');
    const pairs = (p.pairs[k] ??= []).filter((x) => also ? !(x[0] === a && x[1] === b) : x[0] !== a && x[1] !== b);
    if (cls !== 'x') pairs.push([a, b, cls]);
    p.pairs[k] = pairs.sort((x, y) => x[0] - y[0]);
  }
  return group;
}
