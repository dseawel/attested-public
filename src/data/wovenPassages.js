// Five Torah passages whose sources are divided more finely than in data/torahSources.js (the flood, the sale of
// Joseph, the crossing of the sea, the spies, and Korah's rebellion), verse by verse. Where the two overlap, these win.
// The format is explained at parseParts in data/sources.js.
export const WOVEN = [
  {
    book: 'genesis',
    ranges: [[6, 5, 22], [7, 1, 24], [8, 1, 22], [9, 1, 17]],
    splits: {"7:16":9, "8:2":5, "8:3":5, "8:13":11},
    parts: 'J 6:5-8; P 6:9-22; J 7:1-5; P 7:6; ? 7:7-9; J 7:10; P 7:11; J 7:12; P 7:13-16a; J 7:16b-17; P 7:18-21; J 7:22-23; P 7:24-8:2a; J 8:2b-3a; P 8:3b-5; J 8:6; ? 8:7; J 8:8-12; P 8:13a; J 8:13b; P 8:14-19; J 8:20-22; P 9:1-17',
  },
  {
    book: 'genesis',
    ranges: [[37, 1, 36]],
    splits: {"37:2":3, "37:25":3, "37:28":7},
    parts: 'P 37:1-2a; ? 37:2b-20; E 37:21-22; ? 37:23; E 37:24-25a; J 37:25b-27; E 37:28a; J 37:28b; E 37:29-30; J 37:31-35; E 37:36',
  },
  {
    book: 'exodus',
    ranges: [[14, 1, 31]],
    splits: {"14:10":10, "14:19":9, "14:21":[5, 16], "14:27":5},
    parts: 'P 14:1-4; J 14:5-7; P 14:8-9; J 14:10a; E 14:10b; J 14:11-14; P 14:15-18; E 14:19a; J 14:19b-20; P 14:21a; J 14:21b; P 14:21c-23; J 14:24-25; P 14:26-27a; J 14:27b; P 14:28-29; J 14:30-31',
  },
  {
    book: 'numbers',
    ranges: [[13, 1, 33], [14, 1, 45]],
    splits: {"13:17":6, "13:26":10, "13:32":10},
    parts: 'P 13:1-17a; JE 13:17b-20; P 13:21; JE 13:22-24; P 13:25-26a; JE 13:26b-31; P 13:32a; JE 13:32b-33; P 14:1-2; JE 14:3-4; P 14:5-7; JE 14:8-9; P 14:10; JE 14:11-25; P 14:26-30; JE 14:31-33; P 14:34-38; JE 14:39-45',
  },
  {
    book: 'numbers',
    ranges: [[16, 1, 50]],
    splits: {"16:1":7, "16:2":3, "16:27":6, "16:32":7},
    parts: 'P 16:1a; JE 16:1b-2a; P 16:2b-11; JE 16:12-15; P 16:16-24; JE 16:25-26; P 16:27a; JE 16:27b-32a; P 16:32b; JE 16:33-34; P 16:35-50',
  },
];
