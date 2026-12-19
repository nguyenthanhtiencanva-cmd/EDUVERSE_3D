import {getCACertificates} from 'node:tls';
import {load} from 'cheerio';
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pages,cache,base,docs,sources} from './fetch.mjs';

export const places={hen:'Anh Ben Hen',dong:'Anh Dau Dong',port:'Anh Cang Van Gia',light:'Anh Hai Dang Vinh Thuc',dam:'Anh Vung Dam',island:'Anh Dao Vinh Thuc',route:'Anh Tuyen Mui Ngoc',school:'Anh Truong Vinh Thuc',branch:'Anh Phan hieu Vinh Trung'};
export const plain=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').replace(/[_-]+/g,' ');
export function locate(s){
  const t=plain(s);
  const matches=Object.entries({hen:/\bben hen\b/,dong:/\bdau dong\b(?! bac)/,port:/\bvan gia\b/,light:/\bhai dang\b|\bden bien\b/,dam:/\bvung dam\b/,route:/\bmui ngoc\b/,branch:/phan hieu.*vinh trung/,school:/truong (?:tieu hoc|thcs|thpt|ptcs).*vinh thuc/}).filter(([,r])=>r.test(t));
  return matches.length===1?matches[0][0]:'island';
}
const hosts=new Set(['upload.wikimedia.org','cdn-i2.congthuong.vn','daknong.1cdn.vn','dbnd.1cdn.vn','assets.baoquangninh.vn','mongcai.gov.vn','static-images.vnncdn.net','vansudia.net','congdankhuyenhoc.qltns.mediacdn.vn','storage.vrtour.vn','cdn.nhandan.vn','thanhnien.mediacdn.vn']);
export function asset(raw,page){
  try{
    const u=new URL(raw,page);
    if(u.protocol!=='https:'||u.username||u.password||u.port||!hosts.has(u.hostname))return null;
    if(!/\.(?:jpeg|jpg|avif|webp|png|mp4|webm|mov)$/i.test(u.pathname)||/\.gif\.mp4|\/\.v-thumb\//i.test(u.pathname))return null;
    return u.href;
  }catch{return null;}
}
const short=s=>(s||'').replace(/\s+/g,' ').trim().slice(0,160);
export function extract(html,page){
  const $=load(html),out=[];
  const root=$('article.entry,.article__body,.news-content,.detail-content,.article-prose,.article__avatar,.maincontent,.td-post-content,.edittor-content');
  const title=short($('title').text());
  if(!/vinh thuc|ben hen|dao o mien bac/.test(plain(title)))return [];
  const author=short($('.detail-author,.author-name,.author').first().text());
  const stamp=$('meta[property="article:published_time"]').attr('content')||sources.find(r=>r[5]===page)?.[4]||author.match(/\d{2}\/\d{2}\/\d{4}/)?.[0]||'';
  const by=sources.find(r=>r[5]===page)?.[3]||(page.includes('congdankhuyenhoc.vn')?author.split(/ [0-9]+:/)[0]:'')||short($('meta[name=author]').attr('content'))||new URL(page).hostname;
  function add(raw,caption,kind){
    const url=asset(raw,page);
    if(!url||out.some(r=>r.url===url))return;
    if((kind==='video')!==/\.(mp4|mov|webm)$/i.test(new URL(url).pathname))return;
    const t=plain(caption);
    if(/kham suc khoe|kham benh|quan doi|le tong ket|tap the can bo|cac giao vien|doan cong tac|cong tac chinh trang/.test(t))return;
    out.push({url,page,title,by:kind==='video'&&page.includes('vansudia.net')?'Đại biểu Nhân dân • đăng lại tại Văn Sử Địa':by,stamp,caption:caption||title,place:page.includes('/hai-dang-vinh-thuc-mat-than-')?'light':kind==='video'?'island':locate(caption),kind,rights:'Tham khảo nội bộ • chưa xác minh quyền tái sử dụng'});
  }
  root.find('img').each((i,el)=>{
    const m=$(el),fig=m.closest('figure,table');
    const cap=short(fig.find('figcaption,.caption,.PhotoCMS_Caption,.note').first().text())||short(m.attr('alt'))||short(m.parent().next('p:has(>em)').text());
    add(m.attr('data-original')||m.attr('data-src')||m.attr('src'),cap,'image');
  });
  $('video[src],video source[src],[type="VideoStream"][data-vid]').each((_,el)=>{
    const v=$(el),raw=v.attr('src')||v.attr('data-vid');
    add(raw.startsWith('congdankhuyenhoc.')?'https://'+raw:raw,short(v.find('.VideoCMS_Caption').text())||title,'video');
  });
  return out;
}
export function rows(){
  const rows=[];
  const data=resolve(base,'commons.json');
  const wiki=existsSync(data)?JSON.parse(readFileSync(data)):[];
  for(const [,kind,caption,by,stamp,page,rights,file,sha] of sources){
    if(!sha)continue;
    const v=wiki.find(p=>p.imageinfo[0].sha1===sha)?.imageinfo[0];
    rows.push({page,caption,by,stamp,rights,sha,local:resolve(docs,file),place:locate(caption),kind:'image',url:v?.url||'',licensed:true});
  }
  for(const p of wiki){
    const v=p.imageinfo[0],m=v.extmetadata||{};
    if(rows.some(r=>r.sha===v.sha1)||!/^(File:VinhThuc|File:MuiNgocBen|File:Vinh Thuc in Quang Ninh)/.test(p.title))continue;
    const url=asset(v.url,v.descriptionurl);
    if(!url)continue;
    const txt=k=>short(load(m[k]?.value||'').text());
    const caption=txt('ImageDescription')||p.title,rights=txt('LicenseShortName');
    rows.push({url,page:v.descriptionurl,by:txt('Artist'),stamp:txt('DateTimeOriginal'),caption,sha:v.sha1,place:locate(caption),kind:v.mime.startsWith('video/')?'video':'image',rights:rights+' '+txt('LicenseUrl'),licensed:/^CC (BY(-SA)? 4\.0|0)$/.test(rights)&&!!txt('Artist'),map:/sodo|\.png$/i.test(p.title)});
  }
  for(const page of pages)if(existsSync(cache(page)))rows.push(...extract(readFileSync(cache(page),'utf8'),page));
  return rows.sort((a,b)=>(b.kind==='video')-(a.kind==='video')||(b.place==='hen')-(a.place==='hen'));
}
export function manifest(){
  mkdirSync(base,{recursive:true});
  const items=rows();
  writeFileSync(resolve(base,'trust.pem'),[...new Set([...getCACertificates(),...getCACertificates('system')])].join('\n'));
  writeFileSync(resolve(base,'items.json'),JSON.stringify(items,null,2));
  console.log(items.length,'mục,',items.filter(r=>r.kind==='video').length,'phim trực tiếp');
}
if(process.argv[1]===fileURLToPath(import.meta.url))manifest();
