#!/usr/bin/env bash
# Old Testament audio: Bob Souer's public-domain BSB narration, from openbible.com/audio/souer/
# (BSB_00_Souer_OT.zip, about 4 GB). Re-encodes every chapter the way the New Testament's audio is
# (mono, 24 kHz, 48 kbps, about a third of the size) and names it as the app expects:
#   BSB_09_1Sa_017.mp3  ->  audio-ot/1-samuel-17.mp3
# Then upload audio-ot to the R2 bucket (see README). Needs ffmpeg: brew install ffmpeg.
#
# Usage: bash scripts/ot-audio.sh ~/Downloads/BSB_00_Souer_OT     (the unzipped folder)
set -euo pipefail
SRC="${1:?Give the unzipped folder of BSB_00_Souer_OT.zip}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/audio-ot"
mkdir -p "$OUT"
command -v ffmpeg >/dev/null || { echo "Needs ffmpeg: brew install ffmpeg"; exit 1; }

# The zip numbers the books 01-39 in Protestant order, the same order as OT_BOOKS.
SLUGS=(genesis exodus leviticus numbers deuteronomy joshua judges ruth 1-samuel 2-samuel 1-kings 2-kings
  1-chronicles 2-chronicles ezra nehemiah esther job psalms proverbs ecclesiastes song-of-songs isaiah
  jeremiah lamentations ezekiel daniel hosea joel amos obadiah jonah micah nahum habakkuk zephaniah haggai
  zechariah malachi)

jobs=()
while IFS= read -r f; do
  base="$(basename "$f" .mp3)"                      # BSB_09_1Sa_017
  IFS=_ read -r _ nn _ ccc <<<"$base"
  n=$((10#$nn)); c=$((10#$ccc))
  (( n >= 1 && n <= 39 )) || continue
  dest="$OUT/${SLUGS[$((n - 1))]}-$(printf '%02d' "$c").mp3"
  [[ -s "$dest" ]] && continue                      # already done: safe to run again
  jobs+=("$f|$dest")
done < <(find "$SRC" -type f -name 'BSB_*.mp3' | sort)

echo "Converting ${#jobs[@]} chapters into $OUT ..."
printf '%s\n' "${jobs[@]+"${jobs[@]}"}" | xargs -P "$(sysctl -n hw.ncpu 2>/dev/null || nproc)" -I{} bash -c '
  src="${1%%|*}"; dest="${1##*|}"
  ffmpeg -nostdin -loglevel error -y -i "$src" -ac 1 -ar 24000 -b:a 48k -map_metadata -1 "$dest.tmp.mp3" && mv "$dest.tmp.mp3" "$dest" && echo "  $(basename "$dest")"
' _ {}
echo "Done: $(ls "$OUT" | wc -l | tr -d ' ') files, $(du -sh "$OUT" | cut -f1). Expected 929."
