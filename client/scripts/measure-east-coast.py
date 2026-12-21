"""Reproduce relative silhouettes from the local research library, without publishing media."""
from hashlib import sha256
import json
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image

client = Path(__file__).resolve().parents[1]
library = client.parents[1]
sources = {}


def asset(place, suffix, key):
    source = next((library/place).glob('*/*'+suffix))
    sources[key] = sha256(source.read_bytes()).hexdigest()
    return source


def frames(path, indices):
    video = imageio_ffmpeg.read_frames(str(path))
    w, h = next(video)['size']
    try:
        for i, frame in enumerate(video):
            if i in indices:
                yield i, np.frombuffer(frame, np.uint8).reshape(h, w, 3)
            if i == indices[-1]:
                break
    finally:
        video.close()


def stripe(image, y):
    # Rows in an 820-wide preview. Use the long bright, warm run on the forest edge.
    scale = image.shape[1]/820
    k = round(y*scale)
    r, g, b = np.median(image[k-2:k+3], axis=0).T
    hits = np.where(np.convolve(((r > b+12) & (r > 162) & (g > 128)).astype(float),
                               np.ones(9), 'same') >= 6)[0]
    bands = np.split(hits, np.where(np.diff(hits) > 7)[0]+1)
    band = max(bands, key=len)
    if len(band) < 8:
        raise ValueError(f'No sand at row {y}')
    return [y, round(band[0]/scale, 1), round(band[-1]/scale, 1)]


beach = 'Anh Dau Dong'
photo = np.asarray(Image.open(asset(beach, 'd8327e10aa11.jpg', 'bay')).convert('RGB'))
rows = [stripe(photo, y) for y in range(192, 111, -8)]
# Independent video transects. Normalise per image before combining the two perspectives.
clip = asset(beach, '61.35-65.6-30e636b5.mp4', 'bayFlight')
runs = [[i, [stripe(im, y) for y in range(169, 96, -7)]] for i, im in frames(clip, [0, 27, 54, 81, 108])]


def detrend(lines):
    y, a, b = np.array(lines).T
    return (b-a)/np.polyval(np.polyfit(y, b-a, 1), y)


widths = np.median([detrend(rows), *(detrend(s) for _, s in runs)], axis=0)
station = 'Anh Hai Dang Vinh Thuc'
asset(station, 'c78f129a1d3e.jpg', 'front')
flight = asset(station, '71.5-75.65-2df86111.mp4', 'stationFlight')
# Hand landmarks on the front photo and the two flight frames. Measure horizontally
# between edges of the rotunda cornice, then between ends of the red eaves.
landmarks = {'front': [112, 232, 274, 563], 0: [280, 319, 333, 429], 216: [211, 266, 284, 409]}
ratios = [[(d-c)/(b-a), ((c+d)-(a+b))/(2*(b-a))] for a, b, c, d in landmarks.values()]
span, centre = np.median(ratios, axis=0)
ridge = []
centres = {0: (378, 346), 60: (437, 306), 120: (465, 334), 180: (506, 371), 216: (348, 266)}
for i, im in frames(flight, list(centres)):
    # Select the red tile band above the porch, excluding the courtyard and annex.
    x, y = centres[i]
    scale = im.shape[1]/820
    patch = im[round((y-6)*scale):round((y+6)*scale),
               round((x-27)*scale):round((x+27)*scale)].astype(float)
    r, g, b = patch.transpose(2, 0, 1)
    tiles = patch[(r > g*1.43) & (r > b*1.28) & (r > 91)]
    if len(tiles) < 15:
        raise ValueError(f"No tiles in frame {i}")
    ridge.append([i, *np.median(tiles, axis=0).astype(int).tolist()])
if len(runs) != 5 or len(ridge) != 5:
    raise ValueError('Expected both full clips')
data = dict(sha256=sources, previewWidth=820, sandPhoto=rows, sandVideo=runs,
            relativeWidths=np.clip(widths, .76, 1.24).round(3).tolist(),
            landmarks=landmarks, houseSpan=round(span, 3), houseCentre=round(centre, 3),
            tileSamples=ridge, tileRGB=np.median(ridge, axis=0)[1:].astype(int).tolist())
out = client/'src/education/east-coast-observations.json'
out.write_text('{\n'+',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in data.items())+'\n}\n')
print(data['relativeWidths'], data['houseSpan'], data['houseCentre'], ridge)
