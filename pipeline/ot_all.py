"""Build every Old Testament chapter: python3 pipeline/ot_all.py  (see ot_chapter.py)."""
import contextlib
import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ot_chapter import main  # noqa: E402

# BSB code, slug, name, chapters: the Protestant Old Testament in order.
OT = [
    ("GEN", "genesis", "Genesis", 50), ("EXO", "exodus", "Exodus", 40), ("LEV", "leviticus", "Leviticus", 27),
    ("NUM", "numbers", "Numbers", 36), ("DEU", "deuteronomy", "Deuteronomy", 34), ("JOS", "joshua", "Joshua", 24),
    ("JDG", "judges", "Judges", 21), ("RUT", "ruth", "Ruth", 4), ("1SA", "1-samuel", "1 Samuel", 31),
    ("2SA", "2-samuel", "2 Samuel", 24), ("1KI", "1-kings", "1 Kings", 22), ("2KI", "2-kings", "2 Kings", 25),
    ("1CH", "1-chronicles", "1 Chronicles", 29), ("2CH", "2-chronicles", "2 Chronicles", 36), ("EZR", "ezra", "Ezra", 10),
    ("NEH", "nehemiah", "Nehemiah", 13), ("EST", "esther", "Esther", 10), ("JOB", "job", "Job", 42),
    ("PSA", "psalms", "Psalms", 150), ("PRO", "proverbs", "Proverbs", 31), ("ECC", "ecclesiastes", "Ecclesiastes", 12),
    ("SNG", "song-of-songs", "Song of Songs", 8), ("ISA", "isaiah", "Isaiah", 66), ("JER", "jeremiah", "Jeremiah", 52),
    ("LAM", "lamentations", "Lamentations", 5), ("EZK", "ezekiel", "Ezekiel", 48), ("DAN", "daniel", "Daniel", 12),
    ("HOS", "hosea", "Hosea", 14), ("JOL", "joel", "Joel", 3), ("AMO", "amos", "Amos", 9), ("OBA", "obadiah", "Obadiah", 1),
    ("JON", "jonah", "Jonah", 4), ("MIC", "micah", "Micah", 7), ("NAM", "nahum", "Nahum", 3), ("HAB", "habakkuk", "Habakkuk", 3),
    ("ZEP", "zephaniah", "Zephaniah", 3), ("HAG", "haggai", "Haggai", 2), ("ZEC", "zechariah", "Zechariah", 14),
    ("MAL", "malachi", "Malachi", 4),
]

if __name__ == "__main__":
    total, warns, fails = 0, [], []
    for code, slug, name, n in OT:
        for ch in range(1, n + 1):
            err = io.StringIO()
            try:
                with contextlib.redirect_stderr(err):
                    total += main(code, slug, name, ch)
            except Exception as e:  # noqa: BLE001
                fails.append(f"{name} {ch}: {e!r}")
            warns += [f"{name} {ch}: {l}" for l in err.getvalue().splitlines()]
    print(f"{total} verses; {len(warns)} warnings; {len(fails)} failures")
    for f in fails:
        print("FAIL", f)
    open("/tmp/ot_warns.txt", "w").write("\n".join(warns))
