# Read books of Other writings aloud (see scripts/library/tts.py). From the repo folder, after tts-setup.ps1:
#   .\scripts\library\tts.ps1 didache gospel-of-mary      some books
#   .\scripts\library\tts.ps1 --all                       every book in voices.json "_order", skipping finished ones
#   .\scripts\library\tts.ps1 --all --cpu                 if the GPU gives trouble
# Then upload:   rclone copy audio-library r2:attestedaudio/library/ --progress
# and commit the books' data files (public/data/library/*.json now hold the timings).
.\.tts-venv\Scripts\python scripts\library\tts.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin @args
