// After `vite build`: write a ready-made HTML page for every chapter, passage and the explainer,
// so search engines and link previews see real titles, descriptions and text without running
// the app. The app then starts as usual and replaces the static text.
//
// Also writes sitemap.xml and robots.txt. Run: node scripts/prerender.mjs (npm run build does).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const SITE = 'https://attested.study';
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const index = JSON.parse(readFileSync(join(dist, 'data/parallels/index.json'), 'utf8'));
const GOSPEL = { mt: 'Matthew', mk: 'Mark', lk: 'Luke' };
const SLUG = { mt: 'matthew', mk: 'mark', lk: 'luke' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const chunksText = (chunks) => chunks.map((c) => `${c.pre ?? ''}${c.t}${c.p ?? ''}`).join(' ');

function page({ path, title, description, body, canonical = path, jsonld }) {
  const url = SITE + canonical;
  const head = [
    '<base href="/" />',
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Attested" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : '',
  ].join('\n    ');
  let html = shell
    .replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${head}`)
    // Icons as full addresses: the iPhone share sheet reads the page itself and ignores <base>, so a relative icon on
    // a deep page (/mark/1) pointed nowhere and it showed a blank compass. A PNG icon too, since it can't use SVG.
    .replace('<link rel="apple-touch-icon" href="./apple-touch-icon.png" />',
      `<link rel="apple-touch-icon" href="${SITE}/apple-touch-icon.png" />\n    <link rel="icon" type="image/png" sizes="192x192" href="${SITE}/icon-192.png" />`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('</div></div></div>\n', `</div></div><div class="static-page">${body}</div></div>\n`);
  const file = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const nav = `<nav><a href="/">Attested</a> · <a href="/mark/1">New Testament</a> · <a href="/p">Parallels</a> · <a href="/how-it-works">How it works</a></nav>`;
const urls = [];

// Text: one page per chapter of every book that has data.
const BOOKS = [
  ['matthew', 'Matthew', 28], ['mark', 'Mark', 16], ['luke', 'Luke', 24], ['john', 'John', 21], ['acts', 'Acts', 28],
  ['romans', 'Romans', 16], ['1-corinthians', '1 Corinthians', 16], ['2-corinthians', '2 Corinthians', 13],
  ['galatians', 'Galatians', 6], ['ephesians', 'Ephesians', 6], ['philippians', 'Philippians', 4], ['colossians', 'Colossians', 4],
  ['1-thessalonians', '1 Thessalonians', 5], ['2-thessalonians', '2 Thessalonians', 3], ['1-timothy', '1 Timothy', 6],
  ['2-timothy', '2 Timothy', 4], ['titus', 'Titus', 3], ['philemon', 'Philemon', 1], ['hebrews', 'Hebrews', 13],
  ['james', 'James', 5], ['1-peter', '1 Peter', 5], ['2-peter', '2 Peter', 3], ['1-john', '1 John', 5], ['2-john', '2 John', 1],
  ['3-john', '3 John', 1], ['jude', 'Jude', 1], ['revelation', 'Revelation', 22],
];
// Each book's full traditional name, for titles and descriptions that match how people search
// ("Gospel of Mark chapter 1"). Neutral on authorship: "Letter to the Ephesians", not "Paul's".
const FULL = {
  matthew: 'Gospel of Matthew', mark: 'Gospel of Mark', luke: 'Gospel of Luke', john: 'Gospel of John',
  acts: 'Acts of the Apostles', romans: 'Letter to the Romans',
  '1-corinthians': 'First Letter to the Corinthians', '2-corinthians': 'Second Letter to the Corinthians',
  galatians: 'Letter to the Galatians', ephesians: 'Letter to the Ephesians', philippians: 'Letter to the Philippians',
  colossians: 'Letter to the Colossians', '1-thessalonians': 'First Letter to the Thessalonians',
  '2-thessalonians': 'Second Letter to the Thessalonians', '1-timothy': 'First Letter to Timothy',
  '2-timothy': 'Second Letter to Timothy', titus: 'Letter to Titus', philemon: 'Letter to Philemon',
  hebrews: 'Letter to the Hebrews', james: 'Letter of James', '1-peter': 'First Letter of Peter',
  '2-peter': 'Second Letter of Peter', '1-john': 'First Letter of John', '2-john': 'Second Letter of John',
  '3-john': 'Third Letter of John', jude: 'Letter of Jude', revelation: 'Book of Revelation',
};
const built = [];
for (const [slug, name, n] of BOOKS) {
  if (!existsSync(join(dist, `data/${slug}-01.json`))) continue;
  built.push([slug, name, n]);
  for (let ch = 1; ch <= n; ch++) {
    const data = JSON.parse(readFileSync(join(dist, `data/${slug}-${String(ch).padStart(2, '0')}.json`), 'utf8'));
    const words = data.verses.flatMap((v) => v.words ?? []).filter(Boolean);
    const doubted = words.filter((w) => w.c != null && w.c < 90).length;
    const lay = data.layout ?? {};
    const ref = n === 1 ? name : `${name} ${ch}`;
    const full = FULL[slug] ?? name;
    let body = `${nav}<h1>${esc(ref)}</h1><p>${n === 1 ? `The ${esc(full)}` : `Chapter ${ch} of the ${esc(full)}`}, in the Berean Standard Bible, with the Greek behind every word and how well the earliest manuscripts support it.</p>`;
    let para = [];
    const flush = () => { if (para.length) body += `<p>${para.join(' ')}</p>`; para = []; };
    for (const v of data.verses) {
      const l = lay[v.v] ?? {};
      if (l.h) { flush(); body += `<h2>${esc(l.h)}</h2>`; } else if (l.p) flush();
      para.push(`<sup>${v.v}</sup> ${esc(chunksText(v.chunks ?? []))}`);
    }
    flush();
    const link = (c) => `<a href="/${slug}/${c}">${esc(name)} ${c}</a>`;
    body += `<p>${[ch > 1 && link(ch - 1), ch < n && link(ch + 1)].filter(Boolean).join(' · ')}</p>`;
    // A book's first page lists every chapter, so search engines (and readers) find them all.
    if (ch === 1 && n > 1) body += `<h2>Chapters of the ${esc(full)}</h2><p>${Array.from({ length: n }, (_, i) => link(i + 1)).join(' · ')}</p>`;
    const heads = Object.values(lay).map((x) => x.h).filter(Boolean);
    page({
      path: `/${slug}/${ch}`,
      title: `${ref} (${full}): the Greek and its manuscript evidence · Attested`,
      description: `Read ${ref} from the ${full} (BSB)${heads.length ? `: ${heads.slice(0, 3).join(', ')}` : ''}. See the Greek behind each word and the earliest manuscripts${doubted ? `; ${doubted} of ${words.length} words differ among them` : ''}.`.slice(0, 300),
      body,
      jsonld: {
        '@context': 'https://schema.org', '@type': 'WebPage', name: `${ref} (${full})`,
        about: { '@type': 'Book', name: `The ${full}`, alternateName: name },
        isPartOf: { '@type': 'WebSite', name: 'Attested', url: SITE },
      },
    });
    urls.push(`/${slug}/${ch}`);
  }
}

// Gospel Parallels: one page per passage (and per Gospel's desk, pointing back to the passage).
for (const p of index.passages) {
  const data = JSON.parse(readFileSync(join(dist, `data/parallels/g-${String(p.g).padStart(2, '0')}.json`), 'utf8'))[p.f];
  const refs = Object.entries(p.refs).map(([g, r]) => `${GOSPEL[g]} ${r}`);
  let body = `${nav}<h1>${esc(p.title)}</h1><p>${esc(refs.join(' · '))}. Compare the Gospels word for word and see what each writer copied.</p>`;
  for (const [g, verses] of Object.entries(data.cols)) {
    body += `<h2>${GOSPEL[g]} ${esc(p.refs[g])}</h2><p>${verses.map((v) => `<sup>${v.c}:${v.v}</sup> ${esc(chunksText(v.chunks ?? []))}`).join(' ')}</p>`;
  }
  const description = `${p.title}: ${refs.join(', ')} side by side. See, word by word in the Greek, what each Gospel writer took from the others.`;
  page({ path: `/p/${p.n}`, title: `${p.title} (${refs.join(', ')}) · Parallels · Attested`, description, body });
  for (const g of Object.keys(p.refs)) {
    page({ path: `/p/${p.n}/${SLUG[g]}`, canonical: `/p/${p.n}`, title: `${p.title}, as ${GOSPEL[g]} wrote it · Parallels · Attested`, description, body });
  }
  urls.push(`/p/${p.n}`);
}

// Kings & Chronicles: one page per passage, Chronicles' retelling beside Samuel–Kings.
const kIndex = JSON.parse(readFileSync(join(dist, 'data/parallels-ot/index.json'), 'utf8'));
for (const p of kIndex.passages) {
  const data = JSON.parse(readFileSync(join(dist, `data/parallels-ot/g-${String(p.g).padStart(2, '0')}.json`), 'utf8'))[p.f];
  const refs = [p.refs.ch, p.refs.sk];
  let body = `${nav}<h1>${esc(p.title)}</h1><p>${esc(refs.join(' · '))}. Compare Chronicles with Samuel–Kings word for word and see what the Chronicler kept, changed and added.</p>`;
  for (const g of ['sk', 'ch']) {
    body += `<h2>${esc(p.refs[g])}</h2><p>${data.cols[g].map((v) => `<sup>${v.c}:${v.v}</sup> ${esc(chunksText(v.chunks ?? []))}`).join(' ')}</p>`;
  }
  const description = `${p.title}: ${refs.join(' and ')} side by side. See, word by word in the Hebrew, how Chronicles retells Samuel–Kings.`;
  page({ path: `/p/${p.n}`, title: `${p.title} (${refs.join(', ')}) · Kings & Chronicles · Parallels · Attested`, description, body });
  for (const [g, slug] of [['ch', 'chronicles'], ['sk', 'samuel-kings']]) {
    page({ path: `/p/${p.n}/${slug}`, canonical: `/p/${p.n}`, title: `${p.title} (${refs.join(', ')}) · Kings & Chronicles · Parallels · Attested`, description, body });
  }
  urls.push(`/p/${p.n}`);
}

const gpList = index.passages.map((p) => `<li><a href="/p/${p.n}">${esc(p.title)}</a> (${esc(Object.entries(p.refs).map(([g, r]) => `${GOSPEL[g]} ${r}`).join(', '))})</li>`).join('');
page({
  path: '/p',
  title: 'Parallels: how Matthew, Mark and Luke used each other, and how Chronicles retold Kings · Attested',
  description: 'Choose a book to write and an order of authorship, and see, word by word in the Greek or Hebrew, what each writer copied: the Gospels, and Kings and Chronicles.',
  body: `${nav}<h1>Parallels</h1><h2>The Gospels</h2><p>Matthew, Mark and Luke share so much wording that one must have copied from another. Pick who wrote first and watch it happen, word by word.</p><ul>${gpList}</ul><h2>Kings &amp; Chronicles</h2><p>Chronicles retells much of Samuel and Kings, often word for word in the Hebrew.</p><ul>${kIndex.passages.map((p) => `<li><a href="/p/${p.n}">${esc(p.title)}</a> (${esc(`${p.refs.ch}, ${p.refs.sk}`)})</li>`).join('')}</ul>`,
});
urls.push('/p');

page({
  path: '/p/improve',
  title: 'Help improve Parallels: an invitation to readers of the Greek New Testament · Attested',
  description: 'Attested is looking for professors, seminary students, translators and readers of Koine Greek to find the holes in how it matches the words Matthew, Mark and Luke share.',
  body: `${nav}<h1>Help improve Parallels</h1><p>Parallels is made by a developer and an AI. We study code, not theology. We’re looking for people who have given years to the text of the New Testament and read it critically: professors and students, readers of Koine Greek, Bible translators, and anyone who knows Matthew, Mark and Luke well enough to have already seen the differences.</p>`,
});
urls.push('/p/improve');

page({
  path: '/how-it-works',
  title: 'How Attested works: manuscripts, confidence scores and Parallels',
  description: 'How Attested checks every word of the Berean Standard Bible against the earliest Greek manuscripts, how its confidence score works and how Parallels finds copied words.',
  body: `${nav}<h1>How Attested works</h1>
<h2>Reading the evidence</h2><p>Attested shows, word by word, how confident we can be that the Greek behind an English Bible is what the author wrote, by checking every word against the earliest surviving manuscripts, transcribed by the Center for New Testament Restoration.</p>
<h2>Why the Berean Standard Bible</h2><p>The BSB is a modern, public-domain translation whose English is aligned word by word with the Greek, which is what lets Attested link each English word to the Greek behind it.</p>
<h2>The confidence score</h2><p>Each Greek word gets a score from 0 to 100, weighting each manuscript by its age: the earliest copies count most.</p>
<h2>Parallels</h2><p>Gospel passage divisions are adapted from Burton H. Throckmorton Jr., Gospel Parallels (5th ed., Thomas Nelson, 1992). The comparison itself is computed from the Greek.</p>`,
});
urls.push('/how-it-works');

// Verses of a book as BSB text, for the pages below: [chapter, from, to].
const chapterCache = {};
const chapterOf = (slug, c) => (chapterCache[`${slug}-${c}`] ??= JSON.parse(readFileSync(join(dist, `data/${slug}-${String(c).padStart(2, '0')}.json`), 'utf8')));
const versesText = (slug, [c, f, t], withNums = false) => chapterOf(slug, c).verses.filter((v) => v.v >= f && v.v <= t)
  .map((v) => `${withNums ? `<sup>${c}:${v.v}</sup> ` : ''}${esc(chunksText(v.chunks ?? []))}`).join(' ');
const rangeLabel = ([c, f, t]) => `${c}:${f}${t > f ? `–${t}` : ''}`;
const NAMES = { matthew: 'Matthew', mark: 'Mark', luke: 'Luke', john: 'John', acts: 'Acts' };

// Author's choices: what each Gospel's author did with Mark, with the telling edits in full.
const { WRITERS } = await import('../src/data/writers.js');
const { EDITS } = await import('../src/data/edits.js');
const profiles = JSON.parse(readFileSync(join(dist, 'data/parallels/profiles.json'), 'utf8'));
for (const w of ['mk', 'mt', 'lk']) {
  const name = GOSPEL[w];
  const info = WRITERS[w];
  const edits = EDITS[w] ?? [];
  const pr = profiles[w];
  const title = w === 'mk'
    ? 'Mark, the first Gospel: what Matthew and Luke kept and left out · Author’s choices · Attested'
    : `How the Gospel of ${name} changes Mark: the author’s choices · Attested`;
  const description = w === 'mk'
    ? `The Gospel of Mark as Matthew and Luke used it: the stories neither later Gospel kept, and the words both smoothed away. ${info.lede}`.slice(0, 300)
    : `What the author of ${name} kept, cut and rewrote from Mark, word by word in the Greek: ${edits.slice(0, 3).map((e) => e.title.replace(/[“”]/g, '"')).join('; ')}.`.slice(0, 300);
  let body = `${nav}<h1>Author’s choices: the Gospel of ${name}</h1><p>${esc(info.lede)}</p><ul>${info.points.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>`;
  if (edits.length) {
    body += `<h2>Telling edits</h2>`;
    for (const e of edits) {
      body += `<h3>${esc(e.title)}</h3><p><b>Mark ${rangeLabel(e.mk)}:</b> ${versesText('mark', e.mk)}</p><p><b>${name} ${rangeLabel(e.w)}:</b> ${versesText(SLUG[w], e.w)}</p><p>${esc(e.note)}</p>`;
    }
  }
  if (w !== 'mk' && pr) {
    body += `<p>The author of ${name} keeps ${Math.round(pr.keepsOfMark * 100)}% of Mark’s wording in the stories they retell, leave out ${pr.leftOut.length} of Mark’s sections and add ${pr.own.length} of their own.</p>`;
    body += `<h2>What they left out of Mark</h2><ul>${pr.leftOut.map((x) => `<li>${esc(x.title)} (Mark ${esc(x.ref)})</li>`).join('')}</ul>`;
    body += `<h2>What they added</h2><ul>${pr.own.map((x) => `<li>${esc(x.title || `${name} ${x.ref}`)} (${name} ${esc(x.ref)})</li>`).join('')}</ul>`;
  } else if (pr) {
    body += `<h2>Only in Mark</h2><ul>${pr.alone.map((x) => `<li>${esc(x.title)} (Mark ${esc(x.ref)})</li>`).join('')}</ul>`;
  }
  page({ path: `/p/profile/${SLUG[w]}`, title, description, body });
  urls.push(`/p/profile/${SLUG[w]}`);
}

// The pages behind Parallels' ? menu.
{
  const q = ['/q', 'What about Q? The case for and against a lost Gospel source', 'Matthew and Luke share dozens of passages Mark lacks. Was there a lost source called Q, or did Luke copy Matthew? The evidence each side points to, including Mark Goodacre’s case against Q.'];
  page({ path: '/p/q', title: `${q[1]} · Parallels · Attested`, description: q[2], body: `${nav}<h1>${esc(q[1])}</h1><p>${esc(q[2])}</p>` });
  urls.push('/p/q');
}
page({ path: '/p/first', title: 'Which Gospel came first? Markan priority, Griesbach, Farrer and more · Parallels · Attested',
  description: 'Mark first, Matthew first or Luke first? The orders of authorship scholars have proposed for the first three Gospels, the evidence each rests on, and the replies.',
  body: `${nav}<h1>Which Gospel came first?</h1><p>Mark first (Markan priority, the Farrer and Wilke views), Matthew first (Augustine’s order and Griesbach’s), and Luke first (Lindsey): the arguments and the replies.</p>` });
urls.push('/p/first');
page({ path: '/p/why', title: 'Why does copying matter? Matthew, Mark and Luke on the page · Parallels · Attested',
  description: 'Matthew, Mark and Luke share whole sentences, word for word in the Greek. What that means, read from more than one side; what Matthew and Luke left out of Mark; and why they changed what they kept.',
  body: `${nav}<h1>Why does copying matter?</h1><p>What Parallels shows and what it doesn’t; trusted sources or one story retold; what Matthew and Luke left out of Mark; and why they changed the rest.</p>` });
urls.push('/p/why');
page({ path: '/p/history', title: 'Seeing the Gospels side by side: from Tatian to Throckmorton · Parallels · Attested',
  description: 'Who noticed that Matthew, Mark and Luke share so much wording, and how they laid it out: Tatian’s Diatessaron, Ammonius’s first synopsis, Eusebius’s canon tables, Augustine, Griesbach, Huck and Throckmorton’s Gospel Parallels.',
  body: `${nav}<h1>Seeing the Gospels side by side</h1><p>From Tatian’s blended Gospel to Ammonius’s first columns, Eusebius’s tables, Griesbach’s synopsis and Throckmorton’s Gospel Parallels: who noticed, and what they made of it.</p>` });
urls.push('/p/history');
page({ path: '/p/bsb', title: 'The Berean Standard Bible · Parallels · Attested',
  description: 'Why Parallels shows the English of the Berean Standard Bible: a modern, readable translation in the public domain, aligned word by word to the Greek and Hebrew.',
  body: `${nav}<h1>The Berean Standard Bible</h1><p>A modern, readable translation in the public domain, aligned word by word to the Greek and Hebrew.</p>` });
urls.push('/p/bsb');
const bookLinks = built.map(([slug, name]) => `<a href="/${slug}/1" title="The ${esc(FULL[slug] ?? name)}">${esc(name)}</a>`).join(' · ');
page({
  path: '/',
  title: 'Attested: read the Bible the way historians read it',
  description: 'Read the Bible in the Berean Standard Bible with the Greek and Hebrew behind every word, the manuscript evidence for the New Testament, and how the Gospel writers and the Chronicler used their sources.',
  body: `${nav}<h1>Attested</h1><p>Read the Bible the way historians read it: the manuscript evidence beneath every word of the New Testament, the Hebrew behind the Old, and the words the Gospel writers share.</p><p>${bookLinks}</p><p><a href="/p">Parallels</a>: how Matthew, Mark and Luke used each other. What each author changed: <a href="/p/profile/matthew">Matthew</a> · <a href="/p/profile/luke">Luke</a> · <a href="/p/profile/mark">Mark</a>.</p>`,
  canonical: '/',
  jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Attested', url: SITE, description: 'Read the Bible the way historians read it.' },
});

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...urls].map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`prerendered ${urls.length + 1} pages (+ per-Gospel passage pages), sitemap.xml, robots.txt`);
