"""Extract appearance cues, not survey coordinates, from the local port library."""
import csv
import hashlib
import json
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image

client = Path(__file__).resolve().parents[1]
library = client.parents[1]
with (library/'Nguon-tu-lieu.csv').open(encoding='utf-8-sig') as manifest:
    records = list(csv.DictReader(manifest))
sources = {}


def media(prefix):
    entry, = [r for r in records if r['SHA-256'].startswith(prefix)]
    path = library/entry['Tệp']
    with path.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    if digest != entry['SHA-256']:
        raise ValueError(path)
    sources[prefix] = digest
    return path


def photo(prefix):
    with Image.open(media(prefix)) as picture:
        return np.asarray(picture.convert('RGB').resize((860, round(860*picture.height/picture.width))))


def rgb(region):
    return np.median(region.reshape(-1, 3), axis=0).astype(int).tolist()


island, mainland, dawn = map(photo, ['189f8e977b69', 'bbcb8e602951', 'e753b17e6655'])
rails = mainland[375:530, 350:700].astype(float)
r, g, b = rails.transpose(2, 0, 1)
yellow = rails[(r > 140) & (g > 105) & (g < .95*r) & (b < .59*g)]
# Hand-picked centres of the uppers in the paired tyre fenders at Vạn Gia.
centres = [[306, 402], [378, 379], [473, 398], [542, 394], [587, 369], [631, 368], [665, 353]]
# General island water, not a geolocation of either quay. This is the aerial
# shot of the coast at Đầu Đông, using a patch on the open-water side only.
frames = imageio_ffmpeg.read_frames(str(media('4cfb076c06a0')))
w, h = next(frames)['size']
water = []
try:
    for i, frame in enumerate(frames):
        if i % 30 == 0:
            im = np.frombuffer(frame, np.uint8).reshape(h, w, 3)
            water.append(rgb(im[h//2:3*h//4, 3*w//4:9*w//10]))
        if i == 120:
            break
finally:
    frames.close()
assert len(water) == 5 and len(yellow) > 150
data = dict(sha256=sources, imageWidth=860, tyreCentres=centres,
            quay=rgb(island[416:450, 100:270]), truss=rgb(yellow),
            tile=rgb(mainland[512:566, 756:828]), dawn=rgb(dawn[142:178, 74:234]),
            portWater=rgb(mainland[226:313, 52:139]), videoWater=water,
            coastWater=rgb(np.array(water)))
out = client/'src/education/harbor-observations.json'
out.write_text('{\n'+',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in data.items())+'\n}\n')
print(out)
