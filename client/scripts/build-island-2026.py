"""Build a local, north-up surface grid from Sentinel-2 L2A bands. Run from client/."""
import base64
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy import ndimage as nd
from PIL import Image
from skimage.measure import find_contours, approximate_polygon

def utm(lon,lat):
 # WGS 84 / UTM zone 48N
 a=6378137; e=0.0066943799901413165;k=.9996;ep=e/(1-e)
 p=np.deg2rad(lat); s,c=np.sin(p),np.cos(p); t=np.tan(p)**2; C=ep*c*c
 n=a/np.sqrt(1-e*s*s);A=c*np.deg2rad(lon-105)
 M=a*((1-e/4-3*e**2/64-5*e**3/256)*p-(3*e/8+3*e**2/32+45*e**3/1024)*np.sin(2*p)+(15*e**2/256+45*e**3/1024)*np.sin(4*p)-35*e**3/3072*np.sin(6*p))
 return (500000+k*n*(A+(1-t+C)*A**3/6+(5-18*t+t*t+72*C-58*ep)*A**5/120),k*(M+n*np.tan(p)*(A*A/2+(5-t+9*C+4*C*C)*A**4/24+(61-58*t+t*t+600*C-330*ep)*A**6/720)))

cache = Path(sys.argv[1] if len(sys.argv)>1 else '../.geo-cache')
files = json.loads((cache/'bands.json').read_text())
manifest = Path('scripts/data/island-bands-2026.json')
if files != json.loads(manifest.read_text()):
    raise ValueError('Dải phổ không trùng bản đối chiếu 21/09/2026')
origin = json.loads(Path('src/education/island-frame.json').read_text())
kx,ky = 111320*np.cos(np.deg2rad(origin['latitude'])),110574
west,north,width,height,step = 107.816,21.408,2080,876,10
xs = west+(np.arange(width)[None,:]+.5)*step/kx
ys = north-(np.arange(height)[:,None]+.5)*step/ky
east,south = west+width*step/kx,north-height*step/ky
X,Y = utm(xs,ys)

def sample(band):
    # Hai cửa sổ tiếp giáp tại E = 804000. Ghép trước khi nội suy.
    tiles=[]
    for key in ['YJ','ZJ']:
        info=next(f for f in files if f['file']==key+'-'+band+'.bin')
        raw=(cache/info['file']).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=info['sha256']:
            raise ValueError(info['file'])
        tiles.append(np.frombuffer(raw,dtype='u1' if band=='SCL' else '<u2').reshape(info['height'],info['width']))
    res=info['step']
    return nd.map_coordinates(np.concatenate(tiles,axis=1),[(2370500-Y)/res-.5,(X-791800)/res-.5],
                              order=0 if band=='SCL' else 1,output='float32')

def pack(grid):
    values=grid.astype('uint8').ravel()
    starts=np.r_[0,np.where(values[1:]!=values[:-1])[0]+1]
    out=bytearray()
    for v,n in zip(values[starts],np.diff(np.r_[starts,len(values)])):
        while n>255:
            out.extend((255,v))
            n-=255
        out.extend((n,v))
    return base64.b64encode(out).decode()

green,nir,red,blue,scl=map(sample,['B03','B08','B04','B02','SCL'])
frame=json.loads(Path('public/terrain/vinh-thuc.json').read_text())
dem=np.fromfile('public/terrain/vinh-thuc.f32',dtype='<f4').reshape(frame['height'],frame['width'])
rate=3600/frame['spacingArcSeconds']
elevation=nd.map_coordinates(dem,np.broadcast_arrays((frame['north']-ys)*rate,(xs-frame['west'])*rate),order=1)
ndwi=(green-nir)/np.maximum(1,green+nir)
ndvi=(nir-red)/np.maximum(1,nir+red)
# Ranh nước ngày chụp. Dùng phân lớp 20 m ở dải màu khó phân biệt.
water=(ndwi>.13)|((scl==6)&(ndwi>-.13))
uncertain=np.isin(scl,[0,1,2,3,8,9,10,11])
water[uncertain]=elevation[uncertain]<.3
# Giữ đồi trong bóng râm, lọc các đốm nhỏ nhưng giữ đầm, bãi triều.
water=nd.median_filter(water,size=3)&(elevation<8)
def remove_specks(mask):
    labels,n=nd.label(mask)
    return mask&(np.bincount(labels.ravel())[labels]>=9)
water=~remove_specks(~remove_specks(water))
signed=nd.distance_transform_edt(~water)-nd.distance_transform_edt(water)
signed=nd.gaussian_filter((signed-.5*np.sign(signed))*step,.72)
# Đóng gói khoảng cách, không suy ra độ sâu thật từ phổ vệ tinh.
dist=np.clip(np.rint(signed/2),-50,50)+50
cover=nd.gaussian_filter(np.where(water,0,np.clip(ndvi,0,1)),2)
surface=np.rint(cover.reshape(height//4,4,width//4,4).mean(axis=(1,3))*10)
out=Path('src/education')
meta=dict(date='2026-09-21',source='Contains modified Copernicus Sentinel data 2026',crs='EPSG:4326',
          west=west,north=north,east=east,south=south,step=step,width=width,height=height,
          distance=pack(dist),cover=pack(surface))
(out/'island-shore-2026.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')

# Xuất đường đồng mức 0 của chính lưới đóng gói cho QGIS.
folder=Path('../docs/development-plan/vinh-thuc-2026/du-lieu')
folder.mkdir(exist_ok=True,parents=True)
edges=[]
for path in find_contours(dist,50):
    if len(path)<3:
        continue
    points=approximate_polygon(path,.32)
    coords=[[round(west+(x+.5)*step/kx,7),round(north-(z+.5)*step/ky,7)] for z,x in points]
    if len(coords)<2 or len(set(map(tuple,coords)))<2:
        continue
    props=dict(id='water-'+str(len(edges)+1),date=meta['date'],resolution_m=step,
               source=meta['source'],tide='unknown',kind='observed_water_edge',surveyed=False)
    edges.append(dict(type='Feature',properties=props,geometry=dict(type='LineString',coordinates=coords)))
(folder/'mep-nuoc.geojson').write_text(json.dumps(dict(type='FeatureCollection',features=edges),
                                                separators=(',',':'))+'\n')
print('Đường mép nước trong khung',len(edges))
# Phản xạ ba dải phổ chuyển sang màu hiển thị cho lớp sa bàn.
rgb=np.stack([red,green,blue],axis=-1)
rgb=np.sqrt(np.clip((rgb-[45,85,125])/[2920,3130,3110],0,1))*235
rgb[water]=[50,127,144]
rgba=np.dstack([rgb,255*np.clip(.5+signed/10,0,1)])
Image.fromarray(rgba.astype('uint8')).save('src/assets/terrain/vinh-thuc-2026.webp',quality=91)
print('Lưới',width,height,'· SCL bị che',int(uncertain.sum()))
for p in json.loads((out/'island-places.json').read_text()):
    x,z=int((p['longitude']-west)*kx/step),int((north-p['latitude'])*ky/step)
    print(p['poiId'],round(signed[z,x],1),'m từ ranh nước')
