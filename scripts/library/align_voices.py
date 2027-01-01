"""Time the computer voices' Bible readings phrase by phrase, so the text follows them word for word as it does Bob's.

The voices are recorded a sentence at a time (scripts/library/tts.py --bible): their timing files know where each
verse starts and ends (exactly for a verse read alone, roughly for verses that share a sentence, listed in the
chapter's "g"), but not where its phrases start. This listens to each verse of the recordings already made
and lines it up with the exact words that were read (a forced aligner: torchaudio's MMS_FA model), then fills in
the start of each English phrase the reader shows: the same shape as Bob's timings (pipeline/audio_align.py).

    python scripts/library/align_voices.py                    every voice, every book
    python scripts/library/align_voices.py --voices anna --books mark      one voice, one book (try this first)

Reads  audio-library/bible/<voice>/<book>-NN.mp3        (what tts.py --bible made; --audio to point elsewhere)
       public/data/<book>-NN.json                        (the chapter's English phrases)
Writes public/data/audio-voices/<voice>/<book>.json      (each verse's phrase starts; the verse times stay)

Setup (once): pip install torch torchaudio soundfile        with an NVIDIA card, the CUDA build:
              pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu124
ffmpeg on the PATH. The first run downloads the aligner model (about 1 GB). A chapter already done is skipped
(--redo to do it again); it saves after every chapter, so a stopped run picks up where it left off.
"""
import argparse, json, os, re, shutil, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = os.path.join(ROOT, 'public', 'data')
VOICES = ['anna', 'lydia', 'michael', 'phoebe', 'george', 'lewis']

ap = argparse.ArgumentParser()
ap.add_argument('--voices', nargs='*', default=VOICES)
ap.add_argument('--books', nargs='*', default=[])
ap.add_argument('--audio', default=os.path.join(ROOT, 'audio-library', 'bible'))
ap.add_argument('--redo', action='store_true')
ap.add_argument('--cpu', action='store_true', help='run on the processor even if a GPU is there')
args = ap.parse_args()

if not shutil.which('ffmpeg'):
    sys.exit('ffmpeg is not on the PATH: install it (Windows: winget install ffmpeg) and open a new terminal.')

RESPELL = json.load(open(os.path.join(os.path.dirname(__file__), 'voices.json'), encoding='utf-8')).get('_say', {})
SR = 16000

# ---- the words as the voice said them -------------------------------------------------------------------------

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()


def say_number(n):
    """601730 -> 'six hundred one thousand seven hundred thirty' (near enough to how the voice reads it)."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + say_number(n % 100))
    for size, word in ((10 ** 9, 'billion'), (10 ** 6, 'million'), (1000, 'thousand')):
        if n >= size:
            return say_number(n // size) + ' ' + word + ('' if n % size == 0 else ' ' + say_number(n % size))
    return str(n)


def spoken(word):
    """One word of the text, as the aligner's letters: lowercase a-z and apostrophes, maybe several pieces."""
    if re.fullmatch(r'[0-9][0-9,]*', word):
        word = say_number(int(word.replace(',', '')))
    word = RESPELL.get(word, word)
    word = word.lower().replace('’', "'").replace('‘', "'")
    return [p for p in (re.sub(r"[^a-z']", '', x).strip("'") for x in re.split(r'[\s\-–]+', word)) if p]


def verse_words(v):
    """[(pieces, chunk index)] for a verse, in reading order."""
    out = []
    for ci, c in enumerate(v.get('chunks') or []):
        text = f"{c.get('pre') or ''}{c['t']}{c.get('p') or ''}"
        text = re.sub(r'⟦\d+⟧\s*', '', text)
        for w in re.findall(r"[A-Za-z0-9’'][A-Za-z0-9’',\-]*", text):
            w = w.rstrip(",-'’")
            p = spoken(w)
            if p:
                out.append((p, ci))
    return out

# ---- audio and the aligner ------------------------------------------------------------------------------------


def load(mp3):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


class Aligner:
    def __init__(self):
        import torch, torchaudio
        self.torch = torch
        self.dev = 'cuda' if torch.cuda.is_available() and not args.cpu else 'cpu'
        bundle = torchaudio.pipelines.MMS_FA
        self.model = bundle.get_model(with_star=False).to(self.dev).eval()
        self.tok = bundle.get_tokenizer()
        self.align = bundle.get_aligner()
        print('Aligner running on:', self.dev, flush=True)

    def starts(self, audio, pieces):
        """Start time (seconds into `audio`) of each piece."""
        torch = self.torch
        with torch.inference_mode():
            wav = torch.from_numpy(audio.copy()).unsqueeze(0).to(self.dev)
            emission, _ = self.model(wav)
            spans = self.align(emission[0], self.tok(pieces))
        step = audio.shape[0] / emission.shape[1] / SR
        return [s[0].start * step for s in spans]


def even(dur, pieces):
    """Fallback for a verse the aligner can't do: spread the pieces by their length (the voices keep an even pace)."""
    total = sum(len(p) + 2 for p in pieces) or 1
    at, out = 0.0, []
    for p in pieces:
        out.append(dur * at / total)
        at += len(p) + 2
    return out

# ---- the books --------------------------------------------------------------------------------------------------


def bible_books():
    js = open(os.path.join(ROOT, 'src', 'data', 'books.js'), encoding='utf-8').read()
    return [(m.group(1), int(m.group(3))) for m in re.finditer(r"\{ slug: '([^']+)', name: '([^']+)', chapters: (\d+)", js)]


def run():
    al = Aligner()
    want = set(args.books)
    for voice in args.voices:
        for slug, count in bible_books():
            if want and slug not in want:
                continue
            tpath = os.path.join(DATA, 'audio-voices', voice, f'{slug}.json')
            if not os.path.exists(tpath):
                continue
            timings = json.load(open(tpath, encoding='utf-8'))
            t0, done, fell = time.time(), 0, 0
            for n in range(1, count + 1):
                ch = timings.get(str(n))
                mp3 = os.path.join(args.audio, voice, f'{slug}-{n:02d}.mp3')
                cpath = os.path.join(DATA, f'{slug}-{n:02d}.json')
                if not ch or not os.path.exists(mp3) or not os.path.exists(cpath):
                    continue
                if not args.redo and ch.get('w'):
                    continue  # done before
                verses = {v['v']: v for v in json.load(open(cpath, encoding='utf-8'))['verses']}
                audio = load(mp3)
                rows = {row[0]: row for row in ch['v']}
                # Verses spoken together as one sentence (tts.py's "g"): line the whole group up at once, which also
                # finds where each of its verses starts (tts.py could only estimate that).
                grouped = set()
                for a, b in ch.get('g', []):
                    members = [rows[x] for x in sorted(rows) if a <= x <= b]
                    words = [(verse_words(verses[r[0]]) if r[0] in verses else []) for r in members]
                    pieces = [p for ws in words for ps, _ in ws for p in ps]
                    if not pieces:
                        continue
                    start, end = members[0][1], members[-1][2]
                    try:
                        at = al.starts(audio[int(start * SR):int(end * SR)], pieces)
                    except Exception:
                        fell += 1
                        continue  # keep tts.py's estimates
                    k = 0
                    for r, ws in zip(members, words):
                        grouped.add(r[0])
                        if not ws:
                            continue
                        firsts = {}
                        for ps, ci in ws:
                            firsts.setdefault(ci, round(start + at[k], 2))
                            k += len(ps)
                        if r is not members[0]:
                            r[1] = firsts[min(firsts)]
                        r[3] = [firsts.get(c) for c in range(max(firsts) + 1)]
                    for prev, nxt in zip(members, members[1:]):
                        prev[2] = nxt[1]
                for row in ch['v']:
                    if row[0] in grouped:
                        continue
                    vn, start, end = row[0], row[1], row[2]
                    v = verses.get(vn)
                    words = verse_words(v) if v else []
                    if not words:
                        continue
                    pieces = [p for ps, _ in words for p in ps]
                    seg = audio[int(start * SR):int(end * SR)]
                    try:
                        at = al.starts(seg, pieces)
                    except Exception:
                        at, fell = even(end - start, pieces), fell + 1
                    # Each English phrase starts where its first word does.
                    firsts, k = {}, 0
                    for ps, ci in words:
                        firsts.setdefault(ci, round(start + at[k], 2))
                        k += len(ps)
                    row[3] = [firsts.get(c) for c in range(max(firsts) + 1)]
                ch['w'] = 1  # phrase-timed (the app reads the phrase starts; this just marks the chapter done)
                done += 1
                json.dump(timings, open(tpath, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            if done:
                print(f'{voice} {slug}: {done} chapters in {(time.time() - t0) / 60:.1f} min'
                      + (f' ({fell} verses spread evenly: the aligner could not do them)' if fell else ''), flush=True)


if __name__ == '__main__':
    run()
