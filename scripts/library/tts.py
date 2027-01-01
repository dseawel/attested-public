"""Read the books of Other writings (and, with --bible, the Bible) aloud with an open-source computer voice, and time where each verse starts.

    python scripts/library/tts.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin [books ...] [--all]

Uses Kokoro (Apache 2.0) through kokoro-onnx. Setup, on Windows, macOS or Linux:

    pip install kokoro-onnx soundfile          (with an NVIDIA card: pip install "kokoro-onnx[gpu]")
    ffmpeg on the PATH                         (Windows: winget install ffmpeg; macOS: brew install ffmpeg)
    the two model files from github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)

Which voice reads which book is in scripts/library/voices.json. Each verse is read to its own WAV in --work, so a
run can stop and pick up again; a book or chapter already made is skipped (--redo to make it again).

Output, in --out (default audio-library/, git-ignored; upload it with rclone copy audio-library r2:attestedaudio/library/):
  a book of sayings or a one-page book: <slug>.mp3
  a book of chapters:                   <slug>/<NN>.mp3, one per chapter
and the book's data file gets `audio`: the files, how long each is, and where each verse starts (by the id of its
element on the page), with the credit.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIB = os.path.join(ROOT, 'public', 'data', 'library')

ap = argparse.ArgumentParser()
ap.add_argument('books', nargs='*', help='book slugs, e.g. didache gospel-of-mary')
ap.add_argument('--all', action='store_true', help='every book in voices.json "_order"')
ap.add_argument('--model', required=True)
ap.add_argument('--voices', required=True)
ap.add_argument('--out', default=os.path.join(ROOT, 'audio-library'))
ap.add_argument('--work', default=os.path.join(ROOT, '.tts-work'))
ap.add_argument('--voice', help='use this voice for every book given, instead of voices.json')
ap.add_argument('--set', help='record a whole voice of the voice picker (anna, lydia, michael, phoebe, george, lewis): its MP3s go in --out/voices/<name>/ and its timings in public/data/library/voices/<name>/, leaving the books\' own audio alone')
ap.add_argument('--bible', action='store_true', help='read the Bible (BSB) in a voice of the picker (needs --set): every book, or the books named, e.g. mark genesis')
ap.add_argument('--redo', action='store_true')
ap.add_argument('--cpu', action='store_true', help='run on the processor even if a GPU is there')
args = ap.parse_args()

if args.cpu:
    os.environ['ONNX_PROVIDER'] = 'CPUExecutionProvider'
import numpy as np, soundfile as sf  # noqa: E402
from kokoro_onnx import Kokoro  # noqa: E402

if not shutil.which('ffmpeg'):
    sys.exit('ffmpeg is not on the PATH: install it (Windows: winget install ffmpeg) and open a new terminal.')

VOICES = json.load(open(os.path.join(os.path.dirname(__file__), 'voices.json'), encoding='utf-8'))
SPEED = VOICES.get('_speed', 0.95)
SETS = VOICES.get('_sets', {})
RESPELL = VOICES.get('_say', {})
if args.set and args.set not in SETS:
    sys.exit(f'No voice named {args.set}: one of {", ".join(SETS)}')
k = Kokoro(args.model, args.voices)
try:
    print('Running on:', k.sess.get_providers()[0], flush=True)
except Exception:
    pass

def say(text):
    """What the voice should read: the translation's own words, without the editors' marks."""
    t = re.sub(r'⟦\d+⟧\s*', '', text)
    t = re.sub(r'[⌈⌉†<>\[\]/\\]', '', t)
    t = t.replace('…', '...').replace('—', ', ')
    # Names the model doesn't know, spelled the way they're said (voices.json "_say").
    for word, said in RESPELL.items():
        t = re.sub(rf'\b{re.escape(word)}\b', said, t)
    return re.sub(r'\s+', ' ', t).strip()

def speak(text, voice, wav, pause):
    if os.path.exists(wav):
        a, _ = sf.read(wav, dtype='float32')
        return a, 24000
    lang = 'en-gb' if voice.startswith('b') else 'en-us'
    parts, sr = [], 24000
    # Long verses go sentence by sentence, which the model reads better.
    for chunk in re.split(r'(?<=[.;:?!])\s+(?=[A-Z“"‘(])', text):
        if chunk.strip():
            a, sr = k.create(chunk, voice=voice, speed=SPEED, lang=lang)
            parts += [a.astype(np.float32), np.zeros(int(sr * 0.25), dtype=np.float32)]
    a = np.concatenate(parts + [np.zeros(int(sr * pause), dtype=np.float32)])
    os.makedirs(os.path.dirname(wav), exist_ok=True)
    sf.write(wav + '.tmp.wav', a, sr)
    os.replace(wav + '.tmp.wav', wav)
    return a, sr

def mp3(chunks, sr, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.wav'
    sf.write(tmp, np.concatenate(chunks), sr)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', path], check=True)
    os.remove(tmp)

def save(d, path):
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

def book(slug):
    path = os.path.join(LIB, f'{slug}.json')
    d = json.load(open(path, encoding='utf-8'))
    voice = SETS[args.set] if args.set else args.voice or VOICES.get(slug) or VOICES['_default']
    out = os.path.join(args.out, 'voices', args.set) if args.set else args.out
    # A voice of the picker keeps its timings beside the book, not in it: voices/<name>/<slug>.json.
    tpath = os.path.join(LIB, 'voices', args.set, f'{slug}.json') if args.set else None
    if tpath:
        os.makedirs(os.path.dirname(tpath), exist_ok=True)
        held = json.load(open(tpath, encoding='utf-8')) if os.path.exists(tpath) else {}
    else:
        held = d.get('audio') or {}
    def keep(a):
        if tpath:
            save(a, tpath)
        else:
            d['audio'] = a
            save(d, path)
    work = os.path.join(args.work, slug, voice)
    sayings, one = d.get('unit') == 'saying', bool(d.get('onePage'))
    t0 = time.time()

    def units(c, first):
        """(element id, words to read) for a chapter, its heading first (with the book's title at the start)."""
        out = []
        if sayings:
            for v in c['verses']:
                text = ' '.join(v['paras']) if v.get('paras') else v.get('en', '')
                head = f"The {d['name']}." if v['v'] == 0 else f"{v['v']}. {v.get('title', '')}."  # just the number, not "Saying 12"
                out.append((f"lv{v['v']}", head + ' ' + say(text)))
            return out
        title = f"{d.get('full') or d['name']}. " if first else ''
        head = title + (f"{c['title']}." if c.get('title') else '' if one else f"Chapter {c['n']}.")
        if head.strip():
            out.append((None, head))
        for v in c['verses']:
            if v.get('en'):
                out.append((f"lv{c['n']}-{v['v']}" if one else f"lv{v['v']}", say(v['en'])))
        return out

    def record(chs, target, first):
        chunks, rows, at, sr = [], [], 0.0, 24000
        for ci, c in enumerate(chs):
            for i, (el, text) in enumerate(units(c, first and ci == 0)):
                if not text:
                    continue
                pause = 1.1 if sayings else 0.6 if el is None else 0.35
                # The words are in the file's name, so changed words are read again (not taken from an older run's WAV).
                tag = hashlib.sha1(text.encode('utf-8')).hexdigest()[:8]
                a, sr = speak(text, voice, os.path.join(work, f"{c['n']:03d}-{i:04d}-{tag}.wav"), pause)
                if el:
                    rows.append([el, round(at, 2)])
                chunks.append(a)
                at += len(a) / sr
        mp3(chunks, sr, target)
        return rows, round(at, 2)

    credit = f'Read by a computer voice: Kokoro ({voice}), an open-source speech model, Apache 2.0. Not a human recording; names and rare words may be mispronounced.'
    if sayings or one:
        target = os.path.join(out, f'{slug}.mp3')
        if os.path.exists(target) and not args.redo and held.get('voice') == voice:
            print(f'{slug}: done already', flush=True)
            return
        rows, dur = record(d['chapters'], target, True)
        keep({'src': f'{slug}.mp3', 'd': dur, 't': rows, 'voice': voice, 'credit': credit})
    else:
        chapters = dict(held.get('chapters', {})) if held.get('voice') == voice else {}
        for c in d['chapters']:
            target = os.path.join(out, slug, f"{c['n']:02d}.mp3")
            if str(c['n']) in chapters and os.path.exists(target) and not args.redo:
                continue
            rows, dur = record([c], target, c['n'] == 1)
            chapters[str(c['n'])] = {'src': f"{slug}/{c['n']:02d}.mp3", 'd': dur, 't': rows}
            keep({'chapters': chapters, 'voice': voice, 'credit': credit})  # as it goes, so a stopped run keeps what it made
            print(f"  {slug} {c['n']}: {dur / 60:.1f} min", flush=True)
        keep({'chapters': chapters, 'voice': voice, 'credit': credit})
    print(f'{slug}: done in {(time.time() - t0) / 60:.1f} min ({args.set or voice})', flush=True)

# ——— The Bible (BSB), in a voice of the picker ———
# Each chapter: "<Book>, chapter <n>." then every verse, as the page shows it, without the section headings (the BSB's
# own, not the text). Output: --out/bible/<voice>/<slug>-<NN>.mp3, and the timings of every chapter of a book in
# public/data/audio-voices/<voice>/<slug>.json: {"<n>": {"d": seconds, "v": [[verse, start, end, []], ...]}}, the
# same rows as Bob Souer's (pipeline/audio_align.py), without his word-by-word times. A chapter's verse WAVs are
# deleted once its MP3 is made: the whole Bible as WAVs would be tens of gigabytes.
DATA = os.path.join(ROOT, 'public', 'data')

def bible_books():
    """(slug, name, chapters) in the order of src/data/books.js."""
    js = open(os.path.join(ROOT, 'src', 'data', 'books.js'), encoding='utf-8').read()
    return [(m.group(1), m.group(2), int(m.group(3))) for m in re.finditer(r"\{ slug: '([^']+)', name: '([^']+)', chapters: (\d+)", js)]

def verse_text(v, sup=None):
    """A verse's words; sup=True gives only a psalm's title (the BSB keeps it in verse 1), sup=False only the rest."""
    cs = [c for c in v.get('chunks', []) if sup is None or bool(c.get('sup')) == sup]
    t = ' '.join(f"{c.get('pre') or ''}{c['t']}{c.get('p') or ''}" for c in cs)
    return re.sub(r'\s+([,.;:?!’”])', r'\1', t)

ORDINAL = {'1': 'First', '2': 'Second', '3': 'Third'}

def spoken(text):
    """How the Bible's own words are read aloud: numbered books as First, Second, Third;
    words printed in capitals (LORD, GOD, I AM WHO I AM) read as words, never spelled out letter by letter."""
    t = re.sub(r'\b([123]) (?=[A-Z][a-z])', lambda m: ORDINAL[m.group(1)] + ' ', text)
    t = re.sub(r'\b(LORD|GOD)\b', lambda m: m.group(1).capitalize(), t)
    t = re.sub(r'\b([A-Z]{2,})\b', lambda m: m.group(1).lower() if m.group(1) not in ('II', 'III') else m.group(1), t)
    return t

# Bible names said the Midwestern American way, in every voice, as Kokoro's own phonemes
# (misaki's: A = ay, I = eye, O = oh). Only the PyTorch Kokoro (tts_torch.py) reads these; kokoro-onnx would read the
# brackets aloud, so there the words go as they are.
SAY_AS = {
    'Job': 'ʤˈOb', 'Selah': 'sˈAlə', 'Philemon': 'fIlˈimən', 'Gerasenes': 'ɡˈɛɹəsinz', 'Gadarenes': 'ɡˈædəɹinz',
    'Capernaum': 'kəpˈɜɹnAəm', 'Gethsemane': 'ɡɛθsˈɛməni', 'Caiaphas': 'kˈAəfəs', 'Bartimaeus': 'bˌɑɹtəmˈiəs',
    'Thaddaeus': 'θˈædiəs', 'Zacchaeus': 'zækˈiəs', 'Melchizedek': 'mɛlkˈɪzədˌɛk', 'Nebuchadnezzar': 'nˌɛbjəkədnˈɛzəɹ',
    'Habakkuk': 'həbˈækək', 'Haggai': 'hˈæɡI', 'Malachi': 'mˈæləkI', 'Elisha': 'əlˈIʃə', 'Esau': 'ˈisɔ',
    'Rahab': 'ɹˈAhæb', 'Bathsheba': 'bæθʃˈibə', 'Gomorrah': 'ɡəmˈɔɹə', 'Bethsaida': 'bɛθsˈAədə',
    'Gennesaret': 'ɡənˈɛsəɹˌɛt', 'Golgotha': 'ɡˈɑlɡəθə', 'Arimathea': 'ˌɛɹəməθˈiə', 'Ecclesiastes': 'əklˌiziˈæstiz',
    'Sadducees': 'sˈæʤəsiz', 'Higgaion': 'hɪɡˈAjən', 'Talitha': 'tˈæləθə', 'koum': 'kˈum', 'Ephphatha': 'ˈɛfəθə',
    'Eloi': 'ˌAlˈOi', 'lema': 'ləmˈɑ', 'sabachthani': 'səbˈɑktəni', 'Maranatha': 'mˌɛɹənˈæθə',
    'Colossians': 'kəlˈɑʃənz', 'Magdalene': 'mˈæɡdəlˌin', 'Pharaoh': 'fˈɛɹO', 'Pilate': 'pˈIlət',
}
SAY_RE = re.compile(r'\b(' + '|'.join(SAY_AS) + r')\b')

def lexicon(text):
    return SAY_RE.sub(lambda m: f'[{m.group(1)}](/{SAY_AS[m.group(1)]}/)', text) if hasattr(k, 'pipes') else text

# Passages missing from the earliest manuscripts (bracketed in the BSB): said so, plainly, before they are read.
NOT_EARLIEST = {('mark', 16, 9): 'The earliest manuscripts do not include Mark 16, verses 9 to 20.',
                ('john', 7, 53): 'The earliest manuscripts do not include John 7, verse 53, to chapter 8, verse 11.'}

# Which way of reading made a chapter: 2 = a sentence at a time, with the rules above. A chapter made an
# older way is recorded again without --redo, so a stopped run picks up where it left off.
READING = 2

def ends_sentence(text):
    return bool(re.search(r'[.?!][”’"\')]*\s*$', text.strip()))

def bible(slug, name, count):
    """Each chapter is read a sentence at a time, never a verse at a time: 1 in 8 verses ends mid-sentence, and a
    verse read alone drops its pitch and stops as if the sentence were over. Verses that share a sentence are spoken
    together as one group; where each of them starts is first estimated by length, then found exactly by
    align_voices.py, which lines the words up with the audio (the chapter's "g" lists those groups)."""
    voice = SETS[args.set]
    out = os.path.join(args.out, 'bible', args.set)
    tpath = os.path.join(DATA, 'audio-voices', args.set, f'{slug}.json')
    os.makedirs(os.path.dirname(tpath), exist_ok=True)
    held = json.load(open(tpath, encoding='utf-8')) if os.path.exists(tpath) else {}
    t0 = time.time()
    for n in range(1, count + 1):
        path = os.path.join(DATA, f'{slug}-{n:02d}.json')
        if not os.path.exists(path):
            continue
        target = os.path.join(out, f'{slug}-{n:02d}.mp3')
        if held.get(str(n), {}).get('r') == READING and os.path.exists(target) and not args.redo:
            continue  # already read this way (an older reading, without 'r', is read again)
        d = json.load(open(path, encoding='utf-8'))
        layout = d.get('layout') or {}
        work = os.path.join(args.work, 'bible', args.set, f'{slug}-{n:02d}')
        title = f'Psalm {n}.' if slug == 'psalms' else f'{name}, chapter {n}.' if count > 1 else f'{name}.'
        # Units to speak: (verses it covers, text, pause after). A verse joins the group before it while that
        # group's sentence is still going and no new paragraph or heading starts.
        units, group = [(None, spoken(title), 0.6)], None
        for v in d['verses']:
            vn = v['v']
            note = NOT_EARLIEST.get((slug, n, vn))
            if v.get('chunks') and any(c.get('sup') for c in v['chunks']):
                head, rest = say(spoken(verse_text(v, True))), say(spoken(verse_text(v, False)))
                if group: units.append(group); group = None
                units.append(([vn], head.rstrip('.') + '.', 0.7))  # a psalm's title, then a clear pause
                text, joined = rest, True
            else:
                text, joined = say(spoken(verse_text(v))), False
            if not text:
                continue
            fresh = note or str(vn) in layout and ('h' in layout[str(vn)] or 'p' in layout[str(vn)])
            if group and (fresh or ends_sentence(group[1])):
                units.append(group); group = None
            if note:
                units.append((None, note, 0.6))
            if group:
                group = (group[0] + [vn], group[1] + ' ' + text, 0.35)
            else:
                group = ([vn] if not joined else [vn, 'cont'], text, 0.35)
        if group:
            units.append(group)
        chunks, rows, groups, at, sr = [], {}, [], 0.0, 24000
        for verses, text, pause in units:
            key = hashlib.sha1(f'{voice}|{text}|{pause}'.encode()).hexdigest()[:16]
            a, sr = speak(lexicon(text), voice, os.path.join(work, f'{key}.wav'), pause)
            dur = len(a) / sr
            if verses:
                cont = verses[1:2] == ['cont']  # the rest of a psalm's verse 1, after its title (already started)
                real = [x for x in verses if x != 'cont']
                vt = lambda vn, first: say(spoken(verse_text(next(x for x in d['verses'] if x['v'] == vn), False if first and cont else None)))
                texts = [vt(vn, i == 0) for i, vn in enumerate(real)]
                # where each verse starts, by its share of the letters (align_voices.py makes it exact)
                total, k = sum(len(x) for x in texts) or 1, 0
                for i, (vn, tx) in enumerate(zip(real, texts)):
                    start, end = round(at + dur * k / total, 2), round(at + dur * (k + len(tx)) / total, 2)
                    rows[vn] = [vn, rows[vn][1] if i == 0 and cont else start, end, []]
                    k += len(tx)
                if len(real) > 1:
                    groups.append([real[0], real[-1]])
            chunks.append(a)
            at += dur
        mp3(chunks, sr, target)
        held[str(n)] = {'d': round(at, 2), 'r': READING, 'v': [rows[k] for k in sorted(rows)], **({'g': groups} if groups else {})}
        save(held, tpath)  # as it goes, so a stopped run keeps what it made
        shutil.rmtree(work, ignore_errors=True)
        print(f'  {name} {n}: {at / 60:.1f} min', flush=True)
    print(f'{name}: done in {(time.time() - t0) / 60:.1f} min ({args.set})', flush=True)

if args.bible:
    if not args.set:
        sys.exit('--bible reads in a voice of the picker: add --set anna (or lydia, michael, phoebe, george, lewis).')
    want = set(args.books)
    for slug, name, count in bible_books():
        if not want or slug in want:
            bible(slug, name, count)
    sys.exit(0)

slugs = args.books
if args.all:
    slugs = [s for s in VOICES.get('_order', []) if os.path.exists(os.path.join(LIB, f'{s}.json'))]
if not slugs:
    sys.exit('Name the books to read, or --all.')
for s in slugs:
    book(s)
