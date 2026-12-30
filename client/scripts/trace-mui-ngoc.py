import json
from pathlib import Path
import numpy as np
import pycolmap as col

client = Path(__file__).resolve().parents[1]
work = client.parent/'.capture/jobs/mui-ngoc-2023-ke-cong'
report = json.loads((work/'report.json').read_text())
model = col.Reconstruction(work/'models/0')
images = {int(im.name[:-4])+1:im for im in model.images.values()}
if len(images)!=29 or report['error_px']>1.5:
    raise ValueError('Kiểm tra lại bộ ảnh, vị trí khung hình hoặc độ khớp.')


def ray(frame, pixel):
    im = images[frame]
    uv = im.camera.cam_from_img(np.asarray(pixel)*im.camera.width/960)
    line = im.cam_from_world().rotation.matrix().T @ np.array([*uv,1.])
    return im.projection_center(), line/np.linalg.norm(line)


def triangulate(*pairs):
    a, b = np.zeros((3,3)), np.zeros(3)
    for frame,pixel in zip([4,13,28],pairs):
        origin, line = ray(frame,pixel)
        perp = np.eye(3)-np.outer(line,line)
        a += perp
        b += perp@origin
    return np.linalg.solve(a,b)


# Independently marked image correspondences on the level of the upper promenade.
gate = triangulate([333,354],[713,321],[493,251])
north = triangulate([269,261],[433,313],[413,375])
grove = triangulate([551,397],[824,284],[473,198])
station = triangulate([346,310],[604,305],[445,288])
ramp = triangulate([333,386],[768,334],[515,238])
axis = (north-gate)/np.linalg.norm(north-gate)
normal = np.cross(axis,grove-gate)
normal /= np.linalg.norm(normal)
inside = np.cross(normal,axis)
if (station-gate)@inside<0:
    inside *= -1
# Normalise the distance to the northern end in game units, not metres.
scale = 42/np.linalg.norm(north-gate)


def local(point):
    return (np.array([axis,inside,normal])@(point-gate)*scale).round(2).tolist()


def onto(frame,x,y):
    origin, line = ray(frame,[x,y])
    return local(origin+line*((gate-origin)@normal)/(line@normal))[:2]

# Mark the seawall in the most frontal frame for each run. Interpolate only in the
# small occluded area at the landing. Recover relative ground positions, no GPS.
south = [onto(4,*xy) for xy in [(945,388),(786,400),(660,401),(551,397),(450,386),(373,366)]]
straight = [onto(13,*xy) for xy in [(615,319),(510,317),(433,313)]]
profile = south+[[0,0]]+straight
if not all(a[0]<b[0] for a,b in zip(profile,profile[1:])) or not 10<local(station)[0]<20:
    raise ValueError('Cần đối chiếu lại mốc và hướng đường bờ.')
out = dict(source='ETX2x4Gk7l8', seconds=[108,196], frames=[4,13,28],
           registered=report['registered'], points=report['points'], errorPx=round(report['error_px'],3),
           baseline=42, profile=profile, station=local(station)[:2], treeLine=local(grove)[:2])
target = client/'src/education/mui-ngoc-profile.json'
target.write_text(json.dumps(out,indent=2)+'\n')


# Optional local interchange file for Blender. Avoid exporting the source images.
if __name__=='__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--ply', type=Path)
    destination = parser.parse_args().ply
    if destination:
        up = normal if normal@(images[13].projection_center()-gate)>0 else -normal
        basis = np.array([-axis,inside,up])
        with destination.open('w', encoding='ascii') as stream:
            stream.write('ply\nformat ascii 1.0\ncomment ETX2x4Gk7l8 108-196 s relative scale Z up\n')
            stream.write(f'element vertex {model.num_points3D()}\n')
            for field in ['x','y','z']:
                stream.write(f'property float {field}\n')
            for field in ['red','green','blue']:
                stream.write(f'property uchar {field}\n')
            stream.write('end_header\n')
            for point in model.points3D.values():
                xyz = basis@(point.xyz-gate)*scale
                print(*xyz.round(5), *point.color, file=stream)
