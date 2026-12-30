"""Reconstruct the QTV flyover and derive relative façade/depth controls for the game."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
from tempfile import TemporaryDirectory
import imageio_ffmpeg
from PIL import Image
import sqlite3
import pycolmap as col
import numpy as np

def solve(work, focal, target):
    target.mkdir(exist_ok=True)
    with sqlite3.connect(work/'camera.db') as original, sqlite3.connect(target/'camera.db') as db:
        original.backup(db)
        ids = [i for i, in db.execute('SELECT image_id FROM images ORDER BY name')]
        params = np.array([focal,960.,540.,0.],dtype=np.float64)
        db.execute('UPDATE cameras SET params=?, prior_focal_length=1 WHERE camera_id=1',(params.tobytes(),))
        db.commit()
    options = col.IncrementalPipelineOptions()
    # Forward flight makes the default pair search unstable. Use the two ends
    # of the same shot, never the photograph or a camera from Mũi Ngọc.
    options.init_image_id1 = ids[0]
    options.init_image_id2 = ids[-1]
    options.multiple_models = False
    options.num_threads = 4
    options.ba_refine_focal_length = False
    options.ba_refine_extra_params = False
    options.mapper.abs_pose_refine_focal_length = False
    options.mapper.abs_pose_refine_extra_params = False
    options.mapper.init_max_forward_motion = 1.
    options.mapper.init_min_tri_angle = .65
    options.mapper.filter_min_tri_angle = .75
    options.triangulation.min_angle = .75
    options.mapper.random_seed = 42
    out = col.incremental_mapping(target/'camera.db',work/'images',target,options=options)
    for m in out.values():
        print(m.summary())


# Manually labelled patches of static scenery in the first frame at 960 x 540.
# Do not use the channel logo, clock, water or floating craft for placement.
regions = {
    'pier':(24,333,130,351),'landing':(82,306,149,319),
    'saffron':(1,248,98,289),'rust':(147,244,205,294),
    'balcony':(211,257,248,289),'cream':(293,234,352,276),
    'quay':(165,304,334,319),
    'yard':(579,286,713,313),
    'timber':(732,282,851,316),'telecom':(146,78,174,152),
    'hill':(58,157,321,221),'coast':(830,239,951,287),
}
def points(m):
    ref=next(i for i in m.images.values() if i.name=='000000.jpg')
    out=[]
    for pt in m.points3D.values():
        if pt.track.length()<6 or pt.error>1.35:continue
        x,y,z=ref.cam_from_world()*pt.xyz
        if z<1:continue
        u,v=ref.camera.img_from_cam(np.array([x,y,z]))/2
        out.append([u,v,x,y,z])
    return np.array(out)
def select(a,rect):
    x1,y1,x2,y2=rect
    return a[(a[:,0]>=x1)&(a[:,0]<x2)&(a[:,1]>=y1)&(a[:,1]<y2)]

client = Path(__file__).resolve().parents[1]
cache = client.parent/'.capture'
work = cache/'jobs/van-gia-qtv'
source = cache/'web/files/van-gia-qtv-source.mp4'
photo = cache/'web/files/2026-12-21/van-gia-ben-nghieng.img'
focals = [1120,1380,1660]


def require_asset(path, sha):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=sha:
        raise ValueError('Nguồn đã thay đổi, kiểm tra lại các mốc trong ảnh')
    return sha


def prepare():
    if not (work/'camera.db').is_file():
        import sys
        sys.path.insert(0,str(client/'scripts/capture'))
        from reconstruct import ingest
        work.mkdir(exist_ok=True,parents=True)
        with TemporaryDirectory(dir=work) as tmp:
            frames = Path(tmp)
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-loglevel','error',
                '-ss','1.75','-i',str(source),'-t','3.333','-vf','fps=6','-q:v','2',str(frames/'%03d.jpg')],check=True)
            images,count = ingest(frames, frames, 6)
            if count!=20:
                raise ValueError(count)
            if not (work/'images').exists():
                images.rename(work/'images')
            elif any((work/'images'/p.name).read_bytes()!=p.read_bytes() for p in images.iterdir()):
                raise ValueError('Ảnh trong bộ nhớ đệm đã thay đổi.')
        images=work/'images'
        ex = col.FeatureExtractionOptions()
        ex.num_threads=4
        ex.max_image_size=2000
        match = col.FeatureMatchingOptions()
        match.num_threads=4
        with TemporaryDirectory(dir=work) as tmp:
            db=Path(tmp)/'camera.db'
            col.extract_features(db,images,camera_mode=col.CameraMode.SINGLE,
                                 extraction_options=ex,device=col.Device.cpu)
            col.match_exhaustive(db,matching_options=match,device=col.Device.cpu)
            db.rename(work/'camera.db')
    for focal in focals:
        dest=work/f'solve-{focal}'
        if not (dest/'0/points3D.bin').is_file():
            solve(work,focal,dest)


def palette():
    with Image.open(photo) as img:
        pixels=np.array(img.convert('RGB').resize((850,566)))
    # Reference published in November 2026. These are observed colours in overcast light.
    boxes={'water':(220,428,420,502),'hill':(105,229,255,275),'mud':(453,354,480,365),
           'bricks':(74,304,113,309),'plaster':(211,306,252,310),'bands':(216,317,243,321),
           'cream':(346,298,373,301),'trees':(326,341,380,351),'sky':(560,77,700,182)}
    return {key:'#%02x%02x%02x'%tuple(np.median(pixels[y:b,x:a],axis=(0,1)).astype(int))
            for key,(x,y,a,b) in boxes.items()}


def extract(ply, solve_cameras=False):
    video_sha=require_asset(source,'52bf7e91c6ecf9fa3ce061bfee05a2a1610bf4985cd061de22d252b5bbdc0657')
    photo_sha=require_asset(photo,'5216815f1c10b414e9389bc9c257d7e3551980e3218cce497c3e31a74e36b919')
    if solve_cameras:
        prepare()
    reports=[]
    for f in focals:
        m=col.Reconstruction(work/f'solve-{f}/0')
        if m.num_reg_images()!=20 or m.num_points3D()<2000 or m.compute_mean_reprojection_error()>=1:
            raise ValueError('Bộ camera chưa đủ tin cậy.')
        a=points(m)
        groups={k:select(a,rect) for k,rect in regions.items()}
        if min(len(g) for g in groups.values())<12:
            raise ValueError('Mốc quá thưa')
        reports.append(dict(focal=f,frames=m.num_reg_images(),count=m.num_points3D(),
                            errorPx=round(m.compute_mean_reprojection_error(),3),
                            depth={k:float(np.median(v[:,4])) for k,v in groups.items()}))
        if f==1380:
            model,selection=m,groups

    # Reject unstable controls. The central ramp has too little parallax and is excluded.
    depths={k:[s['depth'][k] for s in reports] for k in regions}
    for k in ['pier','rust','cream','yard']:
        if np.ptp(depths[k])/np.mean(depths[k])>.08:
            raise ValueError('Mốc nhạy với tiêu cự '+k)
    markers={}
    for key,pts in selection.items():
        _,_,x,_,z=np.median(pts,axis=0)
        markers[key]={'x':round(float(x),2),'z':round(float(z),2),'support':len(pts),
                      'spread':round(float(np.ptp(depths[key])),2)}
    for s in reports:
        del s['depth']
    product=dict(video='1nUrWc4vgR8',start=476.75,seconds=round(80/24,4),videoSha=video_sha,
                 photoSha=photo_sha,assumedFocal=1380,solutions=reports,markers=markers,colors=palette())
    if ply:
        ref=next(i for i in model.images.values() if i.name=='000000.jpg')
        origin=np.median(selection['pier'][:,2:],axis=0)
        ply.parent.mkdir(parents=True,exist_ok=True)
        with ply.open('w',encoding='ascii') as dest:
            dest.write('ply\nformat ascii 1.0\ncomment QTV 1nUrWc4vgR8 relative camera axes; no georeferencing\n')
            dest.write(f'element vertex {model.num_points3D()}\n')
            dest.write('property float x\nproperty float y\nproperty float z\n')
            dest.write('property uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n')
            for p in model.points3D.values():
                x,y,z=ref.cam_from_world()*p.xyz-origin
                print(*np.round([x,z,-y],5),*p.color,file=dest)
    target=client/'src/education/van-gia-profile.json'
    target.write_text(json.dumps(product,indent=2)+'\n')
    report=dict(model='solve-1380/0',solutions=reports,source=video_sha,photo=photo_sha)
    (work/'van-gia-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(reports))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--solve',action='store_true')
    parser.add_argument('--ply',type=Path)
    args=parser.parse_args()
    extract(args.ply,args.solve)
