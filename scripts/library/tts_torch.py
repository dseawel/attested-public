"""Run tts.py on an NVIDIA GPU through PyTorch, the original form of the Kokoro model, in place of kokoro-onnx.

    python scripts/library/tts_torch.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin [books ...] [--all]

Same arguments as tts.py (the model and voice files are not used here: PyTorch's Kokoro downloads its own copy of the
same model and voices from Hugging Face, hexgrad/Kokoro-82M, the first time). Setup:

    pip install torch --index-url https://download.pytorch.org/whl/cu128     (CUDA 12.8: RTX 50-series)
    pip install kokoro soundfile
    winget install espeak-ng           (if it asks for espeak; it reads unusual words with it)

It stands in for kokoro_onnx's Kokoro class and then runs tts.py unchanged, so both share one script.
"""
import os, runpy, sys, types

import numpy as np


class Kokoro:
    def __init__(self, *args, **kwargs):
        import torch
        from kokoro import KPipeline
        self._KPipeline = KPipeline
        self.device = 'cuda' if torch.cuda.is_available() and os.getenv('ONNX_PROVIDER') != 'CPUExecutionProvider' else 'cpu'
        self.pipes = {}
        name = torch.cuda.get_device_name(0) if self.device == 'cuda' else 'the processor'
        self.sess = types.SimpleNamespace(get_providers=lambda: [f'PyTorch on {name}'])

    def create(self, text, voice, speed=1.0, lang='en-us', **kwargs):
        code = 'b' if str(lang).startswith('en-gb') else 'a'
        if code not in self.pipes:
            self.pipes[code] = self._KPipeline(lang_code=code, repo_id='hexgrad/Kokoro-82M', device=self.device)
        parts = [r.audio.detach().cpu().numpy() for r in self.pipes[code](text, voice=voice, speed=speed, split_pattern=None) if r.audio is not None]
        audio = np.concatenate(parts).astype(np.float32) if parts else np.zeros(1, dtype=np.float32)
        return audio, 24000

    def get_voices(self):
        return []


sys.modules['kokoro_onnx'] = types.SimpleNamespace(Kokoro=Kokoro)
script = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tts.py')
sys.argv = [script] + sys.argv[1:]
runpy.run_path(script, run_name='__main__')
