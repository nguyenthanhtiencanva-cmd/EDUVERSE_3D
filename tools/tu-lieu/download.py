"""Local-only download cache. Never feed third-party media directly into the game."""
from pathlib import Path
import json, hashlib, os, sys, subprocess, re, warnings
import scrapy
from scrapy.crawler import CrawlerProcess
from PIL import Image
import imageio_ffmpeg

base = Path(__file__).resolve().parents[2]/'.capture'/'web'
if (base/'trust.pem').exists():
    os.environ.setdefault('SSL_CERT_FILE',str(base/'trust.pem'))
store = base/'files'
store.mkdir(exist_ok=True)
items = json.loads((base/'items.json').read_text())
errors=base/'failures.json'
results = json.loads(errors.read_text()) if '--offline' in sys.argv and errors.exists() else {}
warnings.simplefilter('error', Image.DecompressionBombWarning)
def probe(f, item):
    if item['kind']=='image':
        with Image.open(f) as im:
            ext = {'JPEG':'jpg','PNG':'png','AVIF':'avif','WEBP':'webp'}[im.format]
            w,h = im.size
            if min(w,h)<180 or max(w,h)<440:
                raise ValueError('Ảnh quá nhỏ')
            im.load()
        return dict(ext=ext,width=w,height=h)
    with f.open('rb') as stream:
        header=stream.read(12)
    if header[4:8]!=b'ftyp' and header[:4]!=b'\x1aE\xdf\xa3':
        raise ValueError('Sai định dạng phim')
    p=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-protocol_whitelist','file','-i',str(f),'-map','0:v:0','-frames:v','1','-f','null','-'],capture_output=True,timeout=60)
    info=p.stderr.decode(errors='replace')
    dur=re.search(r'Duration: (\d+):(\d+):([\d.]+)',info)
    size=re.search(r'Video: .*? (\d{3,5})x(\d{3,5})',info)
    if p.returncode or not dur or not size:
        raise ValueError('Không đọc được video')
    secs=int(dur[1])*3600+int(dur[2])*60+float(dur[3])
    return dict(ext='mp4' if header[4:8]==b'ftyp' else 'webm',width=int(size[1]),height=int(size[2]),seconds=secs)

def record(f,item,origin):
    key=item['page'] if item.get('local') else item['url']
    with f.open('rb') as data:
        digest=hashlib.file_digest(data,'sha256').hexdigest()
    if item.get('sha'):
        with f.open('rb') as data:
            if hashlib.file_digest(data,'sha1').hexdigest()!=item['sha']:
                raise ValueError('Sai SHA-1 nguồn')
    results[key]=dict(path=str(f),origin=origin,sha256=digest,size=f.stat().st_size,**probe(f,item))

class Media(scrapy.Spider):
    name='vt'
    async def start(self):
        for i,m in enumerate(items):
            url=m['url']
            local=Path(m['local']) if m.get('local') else None
            f=store/hashlib.sha256(url.encode()).hexdigest()
            if local and local.is_file():
                try:
                    record(local,m,'local')
                    continue
                except Exception as e:
                    results[m['page']]={'error':str(e)}
            if f.exists():
                try:
                    record(f,m,'cache')
                    continue
                except Exception:
                    pass
            if url and '--offline' not in sys.argv:
                yield scrapy.Request(url,priority=len(items)-i,cb_kwargs={'item':m,'path':f},callback=self.save,errback=self.failed,
                    meta={'download_maxsize':(550 if m['kind']=='video' else 22)*1024**2,'dont_redirect':True})
    def failed(self,failure):
        r=failure.request
        item=r.cb_kwargs['item']
        results[item.get('local') and item['page'] or item['url']]={'error':str(failure.value)[:180]}
    def save(self,response,item,path):
        tmp=path.with_suffix('.part')
        try:
            tmp.write_bytes(response.body)
            record(tmp,item,'web')
            tmp.replace(path)
            results[item['page'] if item.get('local') else item['url']]['path']=str(path)
        except Exception as e:
            results[item.get('local') and item['page'] or item['url']]={'error':str(e)[:180]}
        finally:
            tmp.unlink(missing_ok=True)
    def closed(self,reason):
        if '--offline' not in sys.argv:
            errors.write_text(json.dumps({k:v for k,v in results.items() if 'error' in v},ensure_ascii=False))
        (base/'verified.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
        print('Tệp hợp lệ',sum(1 for r in results.values() if 'path' in r),'/',len(results),reason)

runner=CrawlerProcess({'LOG_LEVEL':'ERROR','ROBOTSTXT_OBEY':True,'USER_AGENT':'VinhThucMedia/1.0 (local reference catalogue for Vinh Thuc, Vietnam)',
                        'CONCURRENT_REQUESTS':5,'CONCURRENT_REQUESTS_PER_DOMAIN':1,'DOWNLOAD_DELAY':1.2,
                        'DOWNLOAD_TIMEOUT':240,'RETRY_TIMES':1,'COOKIES_ENABLED':False,'TELNETCONSOLE_ENABLED':False,'REMOTE_CONTROL_ENABLED':False,
                        'MEMUSAGE_LIMIT_MB':2400,'MEMUSAGE_WARNING_MB':1900,'DOWNLOAD_VERIFY_CERTIFICATES':True})
runner.crawl(Media)
runner.start()
if not (base/'verified.json').exists() or not any('path' in r for r in results.values()):
    sys.exit('Không có dữ liệu')
