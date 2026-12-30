"""Sample the private reference library. No photos or video are shipped with the scene."""
import csv
import hashlib
import json
from pathlib import Path
import subprocess

import imageio_ffmpeg
import numpy as np
from PIL import Image

client = Path(__file__).resolve().parents[1]
library = client.parents[1]
with (library/'Nguon-tu-lieu.csv').open(encoding='utf-8-sig') as manifest:
    records = list(csv.DictReader(manifest))
sources = {}


def source(prefix):
    entry, = [r for r in records if r['SHA-256'].startswith(prefix)]
    path = library/entry['Tệp']
    with path.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != entry['SHA-256']:
            raise ValueError(path)
    sources[prefix] = entry['SHA-256']
    return path


def still(prefix):
    with Image.open(source(prefix)) as photo:
        return np.asarray(photo.convert('RGB').resize((600, round(600*photo.height/photo.width))))


def frame(path, second):
    video = subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(), '-nostdin', '-loglevel', 'error',
        '-ss', str(second), '-i', str(path), '-vf', 'scale=960:540', '-frames:v', '1', '-f', 'rawvideo',
        '-pix_fmt', 'rgb24', 'pipe:1'])
    return np.frombuffer(video, dtype=np.uint8).reshape(540, 960, 3)


def sample(im, left, top, right, bottom):
    rgb = np.median(im[top:bottom,left:right].reshape(-1, 3), axis=0).astype(int)
    return '#%02x%02x%02x' % tuple(rgb)


# Same headland from two oblique bearings. Coordinates below refer to 960 x 540 frames.
movie = source('2fa6b0')
front, high = frame(movie, 144), frame(movie, 192)
gate = frame(source('995d7c'), 4)
boat, catch, sorting, launch = map(still, ['0da067', '17e4f3', '38cdd3', '0fddfd'])
out = dict(sources=sources, flycamSeconds=[144,192], streetSecond=4,
    roof=sample(front,503,298,516,306), tin=sample(high,418,327,432,336),
    wall=sample(front,525,320,580,326), sand=sample(front,699,334,728,342),
    plaster=sample(gate,449,244,479,265), column=sample(gate,600,168,614,207),
    hull=sample(catch,290,181,323,210), tarp=sample(boat,170,191,201,196),
    crate=sample(sorting,405,135,428,147), launch=sample(launch,350,240,397,252))
target = client/'src/education/mui-ngoc-observations.json'
target.write_text(json.dumps(out, indent=2)+'\n')
