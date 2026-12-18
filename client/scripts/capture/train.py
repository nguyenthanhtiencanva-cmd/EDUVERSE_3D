"""May also be run separately beside a copied COLMAP dataset on a CUDA machine."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys


def run(*cmd, cwd=None):
    subprocess.run([str(x) for x in cmd], check=True, cwd=cwd)


def train(dataset, out, backend, steps):
    if not (dataset/'sparse/0/points3D.bin').is_file() or not (dataset/'images').is_dir():
        raise ValueError('Thiếu dataset COLMAP. Chạy solve trước.')
    if not 10 <= steps <= 100000:
        raise ValueError('Cần từ 10 đến 100000 bước.')
    if out.exists():
        raise FileExistsError(f'Đã có {out}, hãy chọn số bước khác hoặc lưu sang thư mục mới.')
    result = out/'scene.ply'
    if backend == 'brush':
        app = os.getenv('BRUSH') or shutil.which('brush_app') or str(Path(__file__).resolve().parents[3]/'.capture/brush-app-aarch64-apple-darwin/brush_app')
        if not Path(app).is_file():
            raise ValueError('Chạy setup --brush hoặc đặt BRUSH trỏ tới brush_app.')
        out.mkdir(parents=True)
        run(app, dataset, '--total-steps', steps, '--max-resolution', 1024, '--sh-degree', 1,
            '--max-splats', 350000, '--export-every', steps, '--export-path', out,
            '--export-name', 'scene.ply', cwd=out)
    else:
        run(sys.executable, '-c', 'import torch; raise SystemExit(0 if torch.cuda.is_available() else "Cần PyTorch CUDA trong môi trường đang chạy")')
        if backend == 'nerfstudio':
            run('ns-train','splatfacto','--vis','tensorboard','--output-dir',out,
                '--max-num-iterations',steps,'colmap','--data',dataset,'--downscale-factor',1)
            config, = out.rglob('config.yml')
            run('ns-export','gaussian-splat','--load-config',config,'--output-dir',out/'export')
            result, = (out/'export').glob('*.ply')
        else:
            repo = Path(os.environ['GRAPHDECO']).resolve()
            run(sys.executable,repo/'train.py','-s',dataset,'-m',out,'--iterations',steps,cwd=repo)
            result = out/f'point_cloud/iteration_{steps}/point_cloud.ply'
    with result.open('rb') as f:
        header = f.read(16384).split(b'end_header')[0]
    if not all(key in header for key in [b'ply',b'opacity',b'scale_0',b'rot_0',b'f_dc_0']):
        raise ValueError('Tệp xuất không phải Gaussian PLY.')
    print('Nạp tệp này vào chế độ khảo sát Bến Hèn:',result)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('backend', choices=['nerfstudio','graphdeco','brush'])
    p.add_argument('dataset',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--steps',type=int,default=30000)
    a = p.parse_args()
    train(a.dataset.resolve(), a.out.resolve(), a.backend, a.steps)
