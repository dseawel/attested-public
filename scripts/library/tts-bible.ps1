# Record the whole Bible (BSB) in all six voices of the voice picker, one voice after another (tts.py --bible), on the
# NVIDIA GPU through PyTorch (tts_torch.py). About 80 hours of audio per voice: an hour or so each on a fast card.
# From the repo folder, after tts-setup.ps1:
#   powershell -ExecutionPolicy Bypass -File scripts\library\tts-bible.ps1
# Name books to do only those (e.g. ... tts-bible.ps1 mark genesis). It can stop and start again: finished chapters
# are kept and skipped. Then upload and commit:
#   rclone copy audio-library r2:attestedaudio/library/ --progress
#   (the MP3s land in library/bible/<name>/; the timings are in public/data/audio-voices/<name>/)
$names = 'anna', 'phoebe', 'michael', 'lydia', 'george', 'lewis'
foreach ($n in $names) {
  Write-Host "=== $n ===" -ForegroundColor Cyan
  .\.tts-venv\Scripts\python scripts\library\tts_torch.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin --bible --set $n @args
  if ($LASTEXITCODE -ne 0) { Write-Host "$n stopped with an error; run this again to carry on." -ForegroundColor Red; exit 1 }
}
Write-Host 'The Bible in all six voices: done.' -ForegroundColor Green
