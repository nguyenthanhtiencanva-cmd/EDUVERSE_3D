"""Sample apparent sand widths and colour contrast. No metric scale or lens pose is implied."""
from pathlib import Path
from hashlib import sha256
import json
import numpy as np
from PIL import Image
import imageio_ffmpeg

client = Path(__file__).resolve().parents[1]
library = client.parents[1]/'Anh Ben Hen'
photo = next(library.glob('Anh tham khao/*3da055fc3c9d.jpg'))
clip = next(library.glob('Flycam can xac minh/*30e636b5.mp4'))
pic = np.asarray(Image.open(photo))
if pic.shape[:2] != (1365,2048):
    raise ValueError('Sai kích thước ảnh')
# One horizontal strip per station. Reject detached highlights on the inland side.
lines = []
for y in [157,178,200,225,245,268,290,318,345,369,403,442,478,520,550]:
    j = round(y*2048/860)
    r,g,b = np.median(pic[j-4:j+5,:,:3],axis=0).T
    sand = (r>b+13)&(g>130)&(r>177)
    hits = np.where(np.convolve(sand.astype(float),np.ones(11),'same')>=7)[0]
    bands = [s for s in np.split(hits,np.where(np.diff(hits)>10)[0]+1) if len(s)>=13]
    stripe = max(bands,key=len)
    lines.append([j,int(stripe[0]),int(stripe[-1])])
y,left,right = np.asarray(lines).T
# Remove a linear perspective trend. Only relative deviations are used in the game.
width = right-left
trend = np.polyval(np.polyfit(y,width,1),y)
ratios = np.clip(width/trend,.75,1.25).round(3)
seq = imageio_ffmpeg.read_frames(str(clip))
w,h = next(seq)['size']
samples = []
for i,frame in enumerate(seq):
    if i not in (1,30,60,90,115):
        continue
    im = np.frombuffer(frame,np.uint8).reshape(h,w,3)
    # Adjacent damp sand and foam in this shot. Avoid the trees, sky and sea.
    strip = np.median(im[675:695,:,:],axis=0)
    sand = strip[10:270].mean()
    wash = strip[580:1000].mean(axis=1)
    samples.append([i,round(float(sand),1),round(float(np.percentile(wash,95)),1)])
if len(samples)!=5:
    raise ValueError('Thiếu khung hình')
data = dict(photoSha256=sha256(photo.read_bytes()).hexdigest(),rows=lines,relativeWidths=ratios.tolist(),
            candidateSha256=sha256(clip.read_bytes()).hexdigest(),samples=samples,
            dampToFoam=round(float(np.median([s/f for _,s,f in samples])),3))
(client/'src/education/ben-hen-observations.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(ratios, samples, data['dampToFoam'])
