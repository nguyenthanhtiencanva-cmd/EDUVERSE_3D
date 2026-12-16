"""Vietnamese speech for both the game service and pre-rendered voice lines."""
import io, json, os, re, unicodedata, wave
from pathlib import Path
import numpy as np
import onnxruntime as ort

model = Path(os.getenv('V_TTS_DIR') or Path(__file__).resolve().parents[2]/'.island-ai'/'tts')
names = ['text_encoder','duration_predictor','flow','decoder']
if not all((model/(n+'.onnx')).is_file() for n in names) or not (model/'tts_config.json').is_file():
    from huggingface_hub import snapshot_download
    snapshot_download("letrggghieu/v-tts-onnx", revision="b315f0581e36fc0cc280415583bac900ff38528f",
                      local_dir=model,allow_patterns=[n+'.onnx' for n in names]+['tts_config.json'])
def dictionary(name):
    return json.loads(Path(__file__).with_name(name).read_text(encoding='utf8'))
lexicon={**dictionary('island-ipa.json'),**dictionary('van-gia-ipa.json')}
cfg=json.loads((model/'tts_config.json').read_text())
options=ort.SessionOptions()
options.intra_op_num_threads=3
options.inter_op_num_threads=1
options.add_session_config_entry("session.intra_op.allow_spinning","0")
enc,dp,flow,dec=[ort.InferenceSession(str(model/(name+'.onnx')),sess_options=options,providers=['CPUExecutionProvider']) for name in names]
rng=np.random.default_rng(59)
def speak(text,speaker,live=False):
    p=['_']; t=[16]
    for w in re.findall(r'\w+|[,.!?]',text.lower()):
        if w in ',.!?':
            p.append(w);t.append(16);continue
        # Bảng phiên âm cố định để dựng lại bản thoại trên cả macOS và Linux.
        seq=lexicon.get(w)
        if seq is None:
            if live:
                p.append(',');t.append(16);continue
            from viphoneme import convert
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
    if lengths.sum()>1800:raise ValueError("Utterance too long")
    noise=rng.standard_normal((1,m.shape[1],lengths.sum())).astype('f')
    z_p=np.repeat(m,lengths,axis=2)+noise*.52*np.exp(np.repeat(logs,lengths,axis=2))
    z,=flow.run(None,dict(z_p=z_p,y_mask=np.ones((1,1,z_p.shape[-1]),'f'),g=g))
    audio,=dec.run(None,dict(z=z,g=g))
    return audio.ravel()

_digits="không một hai ba bốn năm sáu bảy tám chín".split()
def number(match):
    n=int(match[0])
    if n<10:return _digits[n]
    if n>=100:return ' '.join(_digits[int(d)] for d in match[0])
    a,b=divmod(n,10)
    tens='mười' if a==1 else _digits[a]+' mươi'
    return tens if b==0 else tens+' '+('lăm' if b==5 else 'mốt' if b==1 and a>1 else _digits[b])

def synthesize(text,speaker):
    if speaker not in ('NF','NM2') or not 1<=len(text)<=180:
        raise ValueError()
    text=unicodedata.normalize("NFC",text.lower())
    text=re.sub(r'[0-9]+', number, text)
    text=re.sub(r'\b[nkjf]\b',lambda m:{'n':'en','k':'ca','j':'giây','f':'ép'}[m[0]],text)
    if len(text)>350 or not any(w in lexicon for w in re.findall(r'\w+',text)):
        raise ValueError()
    audio=speak(text,speaker,True)
    peak=np.max(np.abs(audio))
    if not np.isfinite(peak) or peak<1e-5:raise ValueError()
    stream=io.BytesIO()
    with wave.open(stream,'wb') as out:
        out.setparams((1,2,cfg['sample_rate'],0,'NONE',''))
        out.writeframes((audio/peak*27500).astype('<i2').tobytes())
    return stream.getvalue()
