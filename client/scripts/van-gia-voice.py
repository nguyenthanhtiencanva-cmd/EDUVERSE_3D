"""Tạo thoại tiếng Việt ngoại tuyến từ danh sách do van-gia-voice.mjs cung cấp."""
import json
import re
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from island_speech import cfg,speak,synthesize

out=Path(sys.argv[1])
for row in json.load(sys.stdin):
    if row.get("live"):
        (out/row["filename"]).write_bytes(synthesize(row["text"],row["speaker"]))
        print(row["filename"],flush=True)
        continue
    parts=re.findall(r'[^.?!…]+[.?!…]?',row['text'].replace('…','.'))
    audio=np.concatenate([np.r_[speak(s,row['speaker']),np.zeros(2900)] for s in parts])
    print(row['filename'],round(len(audio)/24000,2),flush=True)
    peak=np.max(abs(audio))
    if not np.isfinite(peak) or peak < 1e-5:
        raise ValueError(row['filename'])
    wavfile.write(str(out/row['filename']),cfg['sample_rate'],(audio/peak*28400).astype('int16'))
