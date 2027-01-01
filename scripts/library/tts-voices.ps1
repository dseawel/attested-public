# Record every book of Other writings in all six voices of the voice picker, one voice after another (see tts.py --set),
# on the NVIDIA GPU through PyTorch (tts_torch.py, as tts-gpu.ps1; DirectML fails on this model).
# From the repo folder, after tts-setup.ps1:
#   powershell -ExecutionPolicy Bypass -File scripts\library\tts-voices.ps1
# It can stop and start again: finished chapters are kept and skipped. Then upload and commit:
#   rclone copy audio-library r2:attestedaudio/library/ --progress
#   (the MP3s land in library/voices/<name>/; the timings are in public/data/library/voices/<name>/)
$names = 'anna', 'phoebe', 'michael', 'lydia', 'george', 'lewis'
foreach ($n in $names) {
  Write-Host "=== $n ===" -ForegroundColor Cyan
  .\.tts-venv\Scripts\python scripts\library\tts_torch.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin --set $n --all
  if ($LASTEXITCODE -ne 0) { Write-Host "$n stopped with an error; run this again to carry on." -ForegroundColor Red; exit 1 }
}
Write-Host 'All six voices done.' -ForegroundColor Green
