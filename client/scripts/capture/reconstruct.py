"""One fixed-lens capture per job. Raw media never goes to public/."""
import json
import subprocess
from pathlib import Path
import imageio_ffmpeg
from PIL import Image, ImageOps
import pycolmap as col


def ingest(source, work, fps):
    if not source.exists():
        raise ValueError(f'Không tìm thấy {source}')
    if source.is_dir():
        frames = sorted(x for x in source.iterdir() if x.suffix.lower() in {'.jpg', '.jpeg', '.png'} and not x.name.startswith('.'))
    else:
        tmp = work / 'frames'
        tmp.mkdir()
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-nostdin', '-loglevel', 'error',
                        '-protocol_whitelist', 'file', '-i', str(source), '-vf', f'fps={fps}',
                        '-frames:v', '501', '-q:v', '2', str(tmp/'%06d.jpg')], check=True)
        frames = sorted(tmp.glob('*.jpg'))
    if not 10 <= len(frames) <= 500:
        raise ValueError(f'Có {len(frames)} ảnh. Cần 10–500 ảnh mỗi lượt, hãy chia đoạn hoặc đổi --fps.')
    images = work / 'images'
    images.mkdir()
    size = None
    for index, path in enumerate(frames):
        with Image.open(path) as raw:
            rgb = ImageOps.exif_transpose(raw).convert('RGB')
            rgb.thumbnail((2400, 2400))
            if size and rgb.size != size:
                raise ValueError('Dùng cùng ống kính, kích thước và chiều ảnh trong một lượt.')
            size = rgb.size
            rgb.info.clear()
            rgb.save(images / f'{index:06}.jpg', quality=95)
    return images, len(frames)


def solve(work, source, fps):
    images, count = ingest(source, work, fps)
    db = work / 'camera.db'
    models = work / 'models'
    models.mkdir()
    extract = col.FeatureExtractionOptions()
    extract.num_threads = 4
    extract.max_image_size = 2000
    match = col.FeatureMatchingOptions()
    match.num_threads = 4
    col.extract_features(db, images, camera_mode=col.CameraMode.SINGLE,
                         extraction_options=extract, device=col.Device.cpu)
    (col.match_sequential if count > 75 else col.match_exhaustive)(
        db, matching_options=match, device=col.Device.cpu)
    opts = col.IncrementalPipelineOptions()
    opts.num_threads = 4
    results = col.incremental_mapping(db, images, models, options=opts)
    if not results:
        raise ValueError('COLMAP chưa ghép được cảnh. Cần ảnh rõ có vùng chồng và dịch chuyển máy.')
    best = max(results, key=lambda i: results[i].num_reg_images())
    model = results[best]
    report = dict(images=count, registered=model.num_reg_images(), points=model.num_points3D(),
                  error_px=model.compute_mean_reprojection_error())
    (work/'report.json').write_text(json.dumps(report, indent=2))
    print(report, flush=True)
    if report['registered'] < max(6, count*.6) or not report['points']:
        raise ValueError('Quá ít ảnh khớp. Kiểm tra report.json và chụp bổ sung trước khi huấn luyện.')
    dataset = work / 'dataset'
    col.undistort_images(dataset, models/str(best), images, num_threads=4)
    sparse = dataset / 'sparse'
    # Graphdeco, Brush and Nerfstudio accept the same undistorted COLMAP layout.
    if (sparse/'cameras.bin').is_file():
        (sparse/'0').mkdir()
        for path in sparse.glob('*.bin'):
            path.rename(sparse/'0'/path.name)
    if not (sparse/'0'/'points3D.bin').is_file():
        raise ValueError('Thiếu điểm 3D trong bộ ảnh đã khử méo.')
    print('Đã dựng bộ dữ liệu', dataset)
