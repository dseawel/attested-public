# One-time setup for reading Other writings aloud on Windows, with an NVIDIA card (or any DirectX 12 GPU).
# Run from the repo folder in PowerShell:   powershell -ExecutionPolicy Bypass -File scripts\library\tts-setup.ps1
$ErrorActionPreference = 'Stop'

if (-not (Get-Command py -ErrorAction SilentlyContinue)) {
  Write-Host 'Installing Python 3.12...'; winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
  Write-Host 'Python installed. Close this window, open a new PowerShell in the repo folder, and run this script again.'; exit
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Host 'Installing ffmpeg...'; winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
}

# A private Python environment for this, so nothing else on the machine changes.
if (-not (Test-Path .tts-venv)) { py -3.12 -m venv .tts-venv }
.\.tts-venv\Scripts\python -m pip install --upgrade pip
.\.tts-venv\Scripts\python -m pip install kokoro-onnx soundfile
# The GPU: DirectML runs on any DirectX 12 card, with no CUDA install.
# Both builds install the same module, so remove the plain one and put the GPU one back cleanly.
.\.tts-venv\Scripts\python -m pip uninstall -y onnxruntime onnxruntime-directml
.\.tts-venv\Scripts\python -m pip install --force-reinstall --no-deps onnxruntime-directml

# The voice model (about 350 MB), next to the repo's files; git ignores it.
$rel = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0'
foreach ($f in 'kokoro-v1.0.onnx', 'voices-v1.0.bin') {
  if (-not (Test-Path $f)) { Write-Host "Downloading $f..."; Invoke-WebRequest "$rel/$f" -OutFile $f }
}
.\.tts-venv\Scripts\python -c "import onnxruntime as rt; print('GPU ready' if 'DmlExecutionProvider' in rt.get_available_providers() else 'No GPU provider found: it will run on the processor')"
Write-Host ''
Write-Host 'Ready. Try one short book:   .\scripts\library\tts.ps1 laodiceans'
