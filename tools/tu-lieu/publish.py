"""Publish a private, browsable reference library alongside the project."""
from pathlib import Path
import csv, hashlib, html, json, re, shutil, subprocess
from urllib.parse import quote
import imageio_ffmpeg
from harbor_media import video_info

here = Path(__file__).resolve().parent
work = here.parents[1]/'.capture'/'web'
root = here.parents[2]
def read(name):
    return json.loads((work/(name+'.json')).read_text())
def checksum(f):
    with f.open('rb') as data:
        return hashlib.file_digest(data,'sha256').hexdigest()
def esc(text):
    return html.escape(str(text),quote=True)

review = json.loads((here/'review.json').read_text())
places = read('places')
items = read('items')
downloads = read('verified')
videos = read('videos')
if (work/'harbor-media.json').is_file():
    extra = read('harbor-media')
    for row in extra:
        if (not re.fullmatch('[a-z0-9-]+',row['label']) or row['place'] not in places
                or row['ext'] not in {'mp4','avif','jpg','webp','png'}
                or not Path(row['path']).resolve().is_relative_to((work/'files').resolve())):
            raise ValueError('Kiểm tra đường dẫn tư liệu')
    items.extend(extra)
    downloads.update({r['url']:r for r in extra})
    present = {r['url'].split('&')[0] for r in extra if r['kind']=='video'}
    videos = [v for v in videos if v['url'].split('&')[0] not in present]
names = dict(hen='Bãi Bến Hèn',dong='Bãi Đầu Đông',light='Hải đăng Vĩnh Thực',
             port='Cảng Vạn Gia',dam='Vụng Dầm',island='Toàn đảo và cảnh chưa định vị',
             route='Tuyến Mũi Ngọc',school='Trường Vĩnh Thực',branch='Phân hiệu Vĩnh Trung')
assets,failed,skipped = {},[],[]
for m in items:
    info=downloads.get(m['page'] if m.get('local') else m['url'],{})
    if 'path' not in info:
        failed.append(dict(url=m['url'],page=m['page'],error=info.get('error','Không có tệp trong bộ nhớ đệm')))
        continue
    sha=info['sha256']
    if sha in review['skip']:
        skipped.append(m['url'])
        continue
    record=assets.setdefault(sha,{**m,**info,'sources':[]})
    record['sources'].append(m['page'])
    record['place']=review['location'].get(sha,record['place'])
for copy,original in review['copies'].items():
    if copy in assets and original in assets:
        assets[original]['sources'].extend(assets.pop(copy)['sources'])

results=[]
def export(m):
    sub='Video tham khao' if m['kind']=='video' else 'Ban do' if m.get('map') else 'Anh co giay phep' if m.get('licensed') else 'Anh tham khao'
    src=Path(m['path'])
    if not src.is_relative_to(work/'files') and not src.is_relative_to(here.parents[1]/'docs'):
        raise ValueError(src)
    label={'30e636b5e583':'phat-trien-vinh-thuc','1d716c68b806':'vien-ngoc-tho','2df86111f421':'hai-dang-vinh-thuc'}.get(m['sha256'][:12], m.get('label',m['place']))
    name=f"{label}-{m['width']}x{m['height']}-{m['sha256'][:12]}.{m['ext']}"
    file=root/places[m['place']]/sub/name
    file.parent.mkdir(exist_ok=True,parents=True)
    if not file.exists():
        shutil.copyfile(src,file)
    if checksum(file)!=m['sha256']:
        raise ValueError('Tệp đích khác bản gốc, giữ nguyên để kiểm tra: '+str(file))
    results.append({**m,'file':file,'type':'Phim đầy đủ' if m['kind']=='video' else 'Bản đồ' if m.get('map') else 'Ảnh'})
    for c in review['clips']:
        if c['sha']!=m['sha256']:
            continue
        start,end=c['start'],c['end']
        assert 0<=start<end<=m['seconds']
        folder='Flycam can xac minh' if c.get('candidate') else 'Flycam tham khao'
        clip=root/places[c['place']]/folder/f"{c['tag']}-{start}-{end}-{c['sha'][:8]}.mp4"
        clip.parent.mkdir(exist_ok=True,parents=True)
        if not clip.exists():
            tmp=clip.with_suffix('.part.mp4')
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-loglevel','error','-y',
                '-ss',str(start),'-i',str(file),'-t',str(end-start),'-map','0:v:0','-an','-c:v','libx264',
                '-vf',r'scale=min(1920\,iw):-2','-threads','4','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],check=True)
            tmp.replace(clip)
        dimensions = video_info(clip)
        results.append({**m,**c,**dimensions,'type':'Đoạn bay','file':clip,'original':file,'seconds':round(end-start,2),
                        'size':clip.stat().st_size,'sha256':checksum(clip)})

for m in assets.values():
    export(m)
# Only the short, continuous QTV shot is available as a reference here.
# Its timestamps refer to the broadcaster's video, not to our six-second cache.
source = work/'files'/'van-gia-qtv-clip.mp4'
if source.is_file():
    sha=checksum(source)
    if sha!='b1468c0df7929b6396e136fb0cb24f31461a2639dce11a9e5a8e57c7c4a0e8fb':
        raise ValueError('Cần kiểm tra lại thời điểm trích cảnh Vạn Gia')
    path=root/places['port']/'Flycam tham khao'/f'van-gia-qtv-2025-{sha[:12]}.mp4'
    path.parent.mkdir(exist_ok=True,parents=True)
    if not path.exists():
        shutil.copyfile(source,path)
    if checksum(path)!=sha:
        raise ValueError('Tệp tham khảo Vạn Gia không khớp')
    link='https://www.youtube.com/watch?v=1nUrWc4vgR8&t=477s'
    results.append(dict(**video_info(path),kind='video',place='port',type='Đoạn bay',file=path,
        size=path.stat().st_size,sha256=sha,by='Quảng Ninh TV',stamp='16/08/2025',
        page=link,url=link,sources=[link],start=476.75,end=480.0833,
        rights='Tham khảo nội bộ • kiểm tra quyền trước khi tái sử dụng',
        caption='Vạn Gia nhìn từ mặt nước • cầu trên cọc, mặt tiền, dốc giữa bến và thuyền neo.'))
# Local poster frames for browsing offline, excluded from the asset counts.
for m in results:
    if m['kind']!='video':
        continue
    poster=m['file'].parent/'.preview'/(m['file'].stem+'.jpg')
    poster.parent.mkdir(exist_ok=True)
    if not poster.exists():
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-loglevel','error','-ss',
            str(0.6 if m.get('original') else min(7,m['seconds']/2)), '-i',str(m['file']),'-frames:v','1',
            '-vf','scale=720:-2','-pix_fmt','yuvj420p','-q:v','3',str(poster)],check=True)
    m['poster']=poster

order=['Đoạn bay','Phim đầy đủ','Ảnh','Bản đồ']
results.sort(key=lambda m:(order.index(m['type']),not m.get('licensed'),-m['width']))
def local(file,folder):
    return quote(str(file.relative_to(folder)))
def csvsafe(s):
    return "'"+s if isinstance(s,str) and s.lstrip().startswith(('=','+','-','@')) else s
def write_csv(folder,rows):
    with (folder/'Nguon-tu-lieu.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(['Địa điểm','Loại','Tệp','Kích thước','Số giây','Mô tả','Tác giả hoặc nguồn','Ngày theo nguồn','Quyền','Trang','URL tệp','SHA-256','Tệp gốc','Từ giây','Đến giây','Các trang đăng'])
        for m in rows:
            w.writerow([csvsafe(x) for x in [names[m['place']],m['type'],str(m['file'].relative_to(folder)),
                f"{m['width']}×{m['height']}",round(m.get('seconds',0),2) or '',m['caption'],m['by'],m['stamp'],m['rights'],
                m['page'],m['url'],m['sha256'],str(m['original'].relative_to(root)) if 'original' in m else '',
                m.get('start',''),m.get('end',''),' | '.join(dict.fromkeys(m['sources']))]])
def page(folder,title,rows,links,nav=''):
    write_csv(folder,rows)
    out=['''<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>'''+esc(title)+'''</title><style>
    *{box-sizing:border-box}body{max-width:1400px;margin:auto;padding:3vw;font:16px/1.55 system-ui;background:#f2f6f3;color:#163b39}
    h1,h2{line-height:1.15}h1{font-size:clamp(26px,4vw,54px)}a{color:#05635e;text-underline-offset:3px}
    section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:18px}
    article{border-radius:10px;overflow:hidden;background:white;max-width:700px}article div{padding:15px}
    video,img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#132c33}
    small{display:block;color:#566b6a}nav{display:flex;gap:10px;flex-wrap:wrap}nav a{background:#dcece6;padding:8px 12px;border-radius:8px}
    </style><main><h1>'''+esc(title)+'</h1>',nav,
    '<p>Chọn ảnh để mở bản đầy đủ. Các đoạn bay được trích không âm thanh. Tư liệu báo chí chỉ để đối chiếu nội bộ. Kiểm tra quyền trước khi đưa vào bản dựng. <a href="Nguon-tu-lieu.csv">Bảng nguồn CSV</a></p>']
    for t in order:
        group=[m for m in rows if m['type']==t]
        if not group: continue
        out.append(f'<h2>{t} · {len(group)}</h2><section>')
        for m in group:
            url=local(m['file'],folder)
            media=f'<video controls preload="none" playsinline poster="{local(m["poster"],folder)}" src="{url}"></video>' if m['kind']=='video' else f'<a href="{url}"><img loading="lazy" alt="{esc(m["caption"])}" src="{url}"></a>'
            span=f" · {m['start']}–{m['end']} s" if 'start' in m else ''
            out.append(f'''<article>{media}<div><b>{names[m['place']]}{span}</b><br>{esc(m['caption'])}
            <small>{esc(m['by'])} · {esc(m['stamp'])}</small><small>{esc(m['rights'])}</small>
            <a href="{url}">{m['width']} × {m['height']}</a> · <a href="{esc(m['page'])}">Nguồn</a></div></article>''')
        out.append('</section>')
    if links:
        out.append('<h2>YouTube · chỉ liên kết</h2><ul>')
        for v in links:
            out.append(f'<li><a href="{esc(v["url"])}">{esc(v["title"])}</a> {esc(v["by"])}</li>')
        out.append('</ul>')
    out.append('</main></html>')
    (folder/'Tu-lieu-Vinh-Thuc.html').write_text('\n'.join(out))

nav=[]
for place,path in places.items():
    group=[r for r in results if r['place']==place]
    links=[v for v in videos if v['place']==place]
    if not group and not links: continue
    dest=root/path
    dest.mkdir(exist_ok=True)
    page(dest,names[place],group,links,'<a href="../Tu-lieu-Vinh-Thuc.html">← Toàn đảo</a>')
    nav.append(f'<a href="{quote(path)}/Tu-lieu-Vinh-Thuc.html">{names[place]} ({len(group)})</a>')
    print(path,{t:sum(r['type']==t for r in group) for t in order})
page(root,'Tư liệu Vĩnh Thực',results,videos,'<nav>'+''.join(nav)+'</nav>')
summary=dict(counts={t:sum(r['type']==t for r in results) for t in order},links=len(videos),failed=failed,skipped=skipped,
             duplicates=len(items)-len(failed)-len(skipped)-len(assets))
(work/'report.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
print(summary['counts'],'Trùng:',summary['duplicates'],'Bỏ qua:',len(skipped),'Chưa tải:',len(failed))
