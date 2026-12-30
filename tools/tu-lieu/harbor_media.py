"""Import selected local footage and public stills. Keep the web build independent."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen
import imageio_ffmpeg
from PIL import Image

here = Path(__file__).resolve().parent
cache = here.parents[1]/'.capture'/'web'
folder = cache/'files'/'2026-12-21'
catalog = json.loads((here/'mui-ngoc-2026.json').read_text())
hosts = {'assets.baoquangninh.vn', 'media.baoquangninh.vn', 'cdn.baophapluat.vn',
         'media.tripmap.vn', 'lalago.vn', 'hungvuonghotel.com.vn'}
form = {'JPEG':'jpg', 'AVIF':'avif', 'PNG':'png', 'WEBP':'webp'}


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def video_info(path):
    p = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-nostdin', '-protocol_whitelist',
                        'file', '-i', str(path), '-map', '0:v:0', '-frames:v', '1', '-f', 'null', '-'],
                       capture_output=True, timeout=90)
    log = p.stderr.decode(errors='replace')
    size = re.search(r'Video: .*? (\d{3,5})x(\d{3,5})', log)
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log)
    if not size or not dur or p.returncode:
        raise ValueError('Video không đọc được')
    sec = int(dur[1])*3600+int(dur[2])*60+float(dur[3])
    return dict(width=int(size[1]), height=int(size[2]), seconds=sec, ext='mp4')


def read_still(path):
    with Image.open(path) as im:
        if im.width*im.height > 30_000_000 or min(im.size) < 110:
            raise ValueError('Kiểm tra kích thước ảnh')
        im.load()
        return dict(width=im.width, height=im.height, ext=form[im.format])


def fetch(item):
    name = item['label']
    if not re.fullmatch('[a-z0-9-]+', name):
        raise ValueError(name)
    url = urlsplit(item['url'])
    if item['kind'] == 'video':
        vid = parse_qs(url.query)['v'][0]
        if not re.fullmatch('[a-zA-Z0-9_-]{11}', vid):
            raise ValueError(vid)
        path = folder/(vid+'.mp4')
        if not path.is_file():
            raise FileNotFoundError(vid)
        props = video_info(path)
    else:
        if url.scheme != 'https' or url.hostname not in hosts:
            raise ValueError(url.hostname)
        path = folder/(name+'.img')
        if not path.exists() and '--photos' in sys.argv:
            req = Request(item['url'], headers={'User-Agent':'VinhThucProject/1.0 (reference library)'})
            with urlopen(req, timeout=24) as r:
                if not r.headers.get_content_type().startswith('image/'):
                    raise ValueError('Không nhận được ảnh')
                data = r.read(16_000_001)
            if len(data) > 16_000_000:
                raise ValueError('Tệp quá lớn')
            tmp = path.with_suffix('.part')
            tmp.write_bytes(data)
            read_still(tmp)
            tmp.replace(path)
        props = read_still(path)
    return dict(**item, **props, path=str(path), size=path.stat().st_size, sha256=digest(path),
                rights='Tham khảo nội bộ • ngày ghi theo bài đăng, chưa xác minh quyền tái sử dụng')


def main():
    folder.mkdir(exist_ok=True, parents=True)
    entries, missing = [], []
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        jobs = [(m,pool.submit(fetch,m)) for m in catalog]
        for item, job in jobs:
            try:
                entries.append(job.result())
            except Exception as e:
                missing.append(item['label'])
                print(item['label'],str(e)[:115])
    print(len(entries),'đã kiểm tra,',len(missing),'chưa có tệp')
    if missing:
        # A failed refresh must not replace a complete offline catalogue.
        sys.exit(1)
    temp = cache/'harbor-media.tmp'
    temp.write_text(json.dumps(entries,ensure_ascii=False,indent=2))
    temp.replace(cache/'harbor-media.json')


if __name__ == '__main__':
    main()
