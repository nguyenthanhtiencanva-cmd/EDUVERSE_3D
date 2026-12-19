import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {manifest,places,locate,plain} from './extract.mjs';
import {crawl,commons,sources,base,dir} from './fetch.mjs';

const offline=process.argv.includes('--offline');
const python=resolve(dir,'../../.capture/web-venv/bin/python');
if(!existsSync(python))throw Error('Cần cài web-venv theo README của công cụ.');
mkdirSync(base,{recursive:true});

async function links(){
  const path=resolve(base,'videos.json');
  const links=new Map();
  function add(place,url,title,by='',date=''){
    const id=new URL(url).searchParams.get('v');
    if(/^[\w-]{11}$/.test(id)&&!links.has(id))links.set(id,{place,url,title,by,date});
  }
  for(const [id,type,scope,by,date,url] of sources)if(new URL(url).hostname==='www.youtube.com')
    add(({'BH-V1':'hen','VT-F1':'light','VT-F2':'light'})[id]||'island',url,type+' • '+scope,by,date);
  for(const [id,place,title] of [
    ['hHDQK4fkKRs','island','Khám phá đảo Vĩnh Thực • 1312'],
    ['sUJeHRNh_CY','island','Đảo Vĩnh Thực Quảng Ninh • Review'],
    ['QK_nxciCjNw','light','Hành trình lên ngọn hải đăng Vĩnh Thực'],
    ['G81iiuJ_RGk','island','Trải nghiệm biển Vĩnh Thực']
  ])add(place,'https://www.youtube.com/watch?v='+id,title);
  if(existsSync(path))for(const r of JSON.parse(readFileSync(path)))add(r.place,r.url,r.title,r.by,r.date);
  const key=process.env.YOUTUBE_API_KEY;
  if(!offline&&key){
    const {google}=await import('googleapis');
    const yt=google.youtube({version:'v3',auth:key});
    try{
      for(const q of ['"Bến Hèn" Móng Cái flycam','"Vĩnh Thực" flycam Móng Cái']){
        const {data}=await yt.search.list({part:['snippet'],type:['video'],q,maxResults:15,relevanceLanguage:'vi'},{timeout:20000});
        for(const x of data.items||[]){
          const s=x.snippet;
          if(/vinh thuc|ben hen/.test(plain(s.title)))add(locate(s.title),'https://www.youtube.com/watch?v='+x.id.videoId,s.title,s.channelTitle,s.publishedAt);
        }
      }
      const {data}=await yt.videos.list({part:['snippet','contentDetails'],id:[...links.keys()].slice(0,50)},{timeout:20000});
      for(const v of data.items||[])Object.assign(links.get(v.id),{by:v.snippet.channelTitle,date:v.snippet.publishedAt,duration:v.contentDetails.duration});
    }catch(e){console.warn('YouTube API chưa cập nhật',e.response?.status||'lỗi kết nối');}
  }else console.log('YouTube • dùng danh sách liên kết đã tìm, không gọi API.');
  writeFileSync(path,JSON.stringify([...links.values()],null,2));
}

if(!offline)await Promise.all([crawl(),commons()]);
manifest();
await links();
writeFileSync(resolve(base,'places.json'),JSON.stringify(places));
for(const script of ['download.py','publish.py']){
  const result=spawnSync(python,[resolve(dir,script),...(offline?['--offline']:[])],{cwd:dir,stdio:'inherit'});
  if(result.error||result.status!==0)throw result.error||Error(script+' không hoàn tất');
}
