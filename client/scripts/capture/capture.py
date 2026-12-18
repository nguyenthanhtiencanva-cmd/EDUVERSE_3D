import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from train import train, run

HERE = Path(__file__).resolve().parent
CLIENT = HERE.parents[1]
BASE = CLIENT.parent/'.capture'
BLENDER = os.getenv('BLENDER') or shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender'
QA = Path(os.getenv('BLENDER_QA_DIR', Path.home()/'.agents/skills/blender-asset-qa/scripts'))


def job(name):
    if not re.fullmatch('[a-z0-9][a-z0-9_-]{0,47}', name):
        raise argparse.ArgumentTypeError('Tên đợt chỉ gồm a-z, 0-9, _ và -')
    return BASE/'jobs'/name


def doctor():
    import pycolmap
    import imageio_ffmpeg
    print('PyCOLMAP', pycolmap.__version__, '· FFmpeg', imageio_ffmpeg.get_ffmpeg_version())
    for tool, path in [('Blender', BLENDER), ('Kiểm tra Blender', QA/'qa_check.py'),
                       ('Brush', os.getenv('BRUSH') or shutil.which('brush_app') or BASE/'brush-app-aarch64-apple-darwin/brush_app'),
                       ('Spark',CLIENT/'node_modules/@sparkjsdev/spark/package.json')]:
        print(tool, '✓' if Path(path).is_file() else 'chưa cài')
    key = os.getenv('MESHY_API_KEY')
    for folder in [CLIENT.parent, CLIENT]:
        for filename in ['.env', '.env.local']:
            file = folder/filename
            if file.is_file():
                match = re.search(r'(?m)^\s*MESHY_API_KEY\s*=\s*(.+)$', file.read_text())
                if match and not key:
                    key = match[1].strip().strip(chr(34)+chr(39))
    print('Meshy', 'đã cấu hình khóa, chưa gọi API' if key and key!='msy_YOUR_API_KEY_HERE' else 'chưa cấu hình')
    print('Nerfstudio và Graphdeco dùng môi trường CUDA riêng qua scripts/capture/train.py')


def main():
    p = argparse.ArgumentParser(description='Xử lý cục bộ ảnh khảo sát đảo Vĩnh Thực')
    sub = p.add_subparsers(dest='cmd',required=True)
    sub.add_parser('doctor',help='Kiểm tra cài đặt, không gọi dịch vụ ngoài')
    for name, desc in [('build','Dựng Gaussian PLY trực tiếp từ thư mục ảnh hoặc video'),
                       ('solve','Ghép bộ ảnh hoặc video'),('train','Huấn luyện Brush trên máy'),
                       ('mesh','Kiểm tra và xuất mô hình qua Blender'),('meshy','Gửi một ảnh tới Meshy, có thể mất phí')]:
        cmd = sub.add_parser(name,help=desc)
        cmd.add_argument('job',type=job)
        if name != 'train':
            cmd.add_argument('source',type=Path)
        if name in {'solve','build'}:
            cmd.add_argument('--fps',type=float,default=2)
        if name in {'train','build'}:
            cmd.add_argument('--steps',type=int,default=7000)
        if name == 'meshy':
            cmd.add_argument('--send',action='store_true',required=True,help='Đồng ý gửi ảnh đã chọn và dùng tín dụng Meshy')
    a = p.parse_args()
    if a.cmd=='doctor':
        return doctor()
    work = a.job
    if a.cmd in {'train','build'} and not 10 <= a.steps <= 100000:
        p.error('Cần từ 10 đến 100000 bước.')
    if a.cmd=='train':
        return train(work/'dataset', work/f'brush-{a.steps}', 'brush', a.steps)
    source = a.source.resolve(strict=True)
    if a.cmd in {'solve','build'}:
        from reconstruct import solve
        if not 0 < a.fps <= 30:
            p.error('--fps phải lớn hơn 0 và không quá 30.')
        if (work/'images').exists() or (work/'frames').exists():
            p.error('Đợt này đã có ảnh. Dùng mã đợt mới để giữ nguyên bản cũ.')
        work.mkdir(parents=True, exist_ok=True)
        solve(work,source,a.fps)
        if a.cmd=='build':
            train(work/'dataset', work/f'brush-{a.steps}', 'brush', a.steps)
        return

    work.mkdir(parents=True, exist_ok=True)
    if a.cmd=='meshy':
        from PIL import Image, ImageOps
        if (work/'meshy.glb').exists() or (work/'prop.jpg').exists():
            p.error('Đã có yêu cầu cho đợt này, dùng mã khác để tránh gửi lặp.')
        with Image.open(source) as raw:
            rgb = ImageOps.exif_transpose(raw).convert('RGB')
            rgb.thumbnail((2048,2048))
            rgb.info.clear()
            rgb.save(work/'prop.jpg', quality=95)
        return run('node',CLIENT/'scripts/meshy-api.mjs','image-to-3d',work/'prop.jpg',
                   '--out',work/'meshy.glb','--polycount','10000')
    out = work/'mesh.glb'
    if out.exists():
        p.error('Đã có mesh.glb, dùng mã đợt mới.')
    run(BLENDER,'-b','--factory-startup','--disable-autoexec','--python-exit-code','1',
        '-P',HERE/'blender_mesh.py','--',source,out,QA)
    if out.stat().st_size < 20 or out.open('rb').read(4)!=b'glTF':
        raise ValueError('Xuất GLB lỗi.')
    print(out)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
