# tts.ps1 on the NVIDIA GPU, through PyTorch (see tts_torch.py for its setup). From the repo folder:
#   powershell -ExecutionPolicy Bypass -File scripts\library\tts-gpu.ps1 gospel-of-mary
#   powershell -ExecutionPolicy Bypass -File scripts\library\tts-gpu.ps1 --all
.\.tts-venv\Scripts\python scripts\library\tts_torch.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin @args
