"""Tạo thoại tiếng Việt ngoại tuyến từ danh sách do van-gia-voice.mjs cung cấp."""
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import onnxruntime as ort
from scipy.io import wavfile

if not os.environ.get('V_TTS_DIR'):
    sys.exit('Đặt V_TTS_DIR trỏ đến thư mục V-TTS ONNX trước khi tạo thoại.')
model = Path(os.environ['V_TTS_DIR'])
out = Path(sys.argv[1])
lexicon = json.loads(Path(__file__).with_name('van-gia-ipa.json').read_text(encoding='utf-8'))
# V-TTS ONNX (letrggghieu, CC BY-NC 2.0), ngôn ngữ VI=7, offset thanh điệu 16.
cfg=json.load((model/'tts_config.json').open())
enc,dp,flow,dec=[ort.InferenceSession(str(model/(name+'.onnx')),providers=['CPUExecutionProvider']) for name in ['text_encoder','duration_predictor','flow','decoder']]
rng=np.random.default_rng(59)
def speak(text,speaker):
    p=['_']; t=[16]
    for w in re.findall(r'\w+|[,.!?]',text.lower()):
        if w in ',.!?':
            p.append(w);t.append(16);continue
        # Bảng phiên âm cố định để dựng lại bản thoại trên cả macOS và Linux.
        seq=lexicon.get(w)
        if seq is None:
            try:
                from viphoneme import convert
            except ImportError:
                sys.exit(f'Thiếu phiên âm cho "{w}". Bổ sung van-gia-ipa.json hoặc cài viphoneme.')
            seq=convert(w,'n',False,True,False,False,'').strip()
        if not seq or not seq[-1].isdigit(): raise ValueError((w,seq))
        for ch in seq[:-1]:
            if unicodedata.combining(ch):continue
            if ch in 'ʰʷː':
                if p[-1]+ch in cfg['symbol_to_id']:p[-1]+=ch
                continue
            p.append(ch);t.append(16+[0,0,2,3,4,1,5][int(seq[-1])])
    p.append('_'); t.append(16)
    def inter(xs):
        a=np.zeros((1,len(xs)*2+1),np.int64)
        a[0,1::2]=xs
        return a
    ids=inter([cfg['symbol_to_id'][x] for x in p])
    n=ids.size
    x,m,logs,mask,g=enc.run(None,dict(
        phone_ids=ids, phone_lengths=np.array([n],np.int64), tone_ids=inter(t),
        language_ids=inter([7]*len(t)), bert=np.zeros((1,1024,n),np.float32),
        ja_bert=np.zeros((1,768,n),np.float32),
        speaker_id=np.array([cfg['speakers'][speaker]],np.int64),
    ))
    logw,=dp.run(None,dict(x=x,x_mask=mask,g=g))
    lengths=np.ceil(np.exp(logw)*mask*.99).astype(int).ravel()
    noise=rng.standard_normal((1,m.shape[1],lengths.sum())).astype('f')
    z_p=np.repeat(m,lengths,axis=2)+noise*.52*np.exp(np.repeat(logs,lengths,axis=2))
    z,=flow.run(None,dict(z_p=z_p,y_mask=np.ones((1,1,z_p.shape[-1]),'f'),g=g))
    audio,=dec.run(None,dict(z=z,g=g))
    return audio.ravel()
for row in json.load(sys.stdin):
    parts=re.findall(r'[^.?!…]+[.?!…]?',row['text'].replace('…','.'))
    audio=np.concatenate([np.r_[speak(s,row['speaker']),np.zeros(2900)] for s in parts])
    print(row['filename'],round(len(audio)/24000,2),flush=True)
    peak=np.max(abs(audio))
    if not np.isfinite(peak) or peak < 1e-5:
        raise ValueError(row['filename'])
    wavfile.write(str(out/row['filename']),cfg['sample_rate'],(audio/peak*28400).astype('int16'))
