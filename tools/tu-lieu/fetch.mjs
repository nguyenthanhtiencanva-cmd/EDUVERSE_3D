import {CheerioCrawler,Configuration,log} from '@crawlee/cheerio';
import {Mwn} from 'mwn';
import {parse} from 'csv-parse/sync';
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
export const dir=fileURLToPath(new URL('.',import.meta.url));
export const base=resolve(dir,'../../.capture/web'),docs=resolve(dir,'../../docs/development-plan/vinh-thuc-2026/tu-lieu');
export const sources=parse(readFileSync(resolve(docs,'nguon.csv')),{bom:true,from_line:2});
export const pages=[...new Set([...sources.filter(r=>/^BH-[A-D]$/.test(r[0])).map(r=>r[5]),...JSON.parse(readFileSync(resolve(dir,'pages.json')))])];
export const cache=url=>resolve(base,createHash('sha256').update(url).digest('hex')+'.html');
const agent='VinhThucMedia/1.0 (local reference catalogue for Vinh Thuc, Vietnam)';
export async function crawl(){
  mkdirSync(base,{recursive:true});
  const report={};
  const config=new Configuration({persistStorage:false,purgeOnStart:false});
  log.setLevel(log.LEVELS.ERROR);
  const spider=new CheerioCrawler({
    maxConcurrency:3,maxRequestRetries:1,maxRequestsPerCrawl:pages.length,
    sameDomainDelaySecs:2,respectRobotsTxtFile:{userAgent:agent},useSessionPool:false,
    navigationTimeoutSecs:22,
    preNavigationHooks:[(_,opts)=>{opts.headers={...opts.headers,'user-agent':agent};}],
    async requestHandler({request,$,response}){
      const url=request.url;
      const title=$('title').text().trim().slice(0,95);
      if(!title||!$('body').length)throw Error('Thiếu nội dung');
      writeFileSync(cache(url),$.html());
      report[url]={title,status:response.statusCode,at:new Date().toISOString(),url:request.loadedUrl};
      console.log(pages.indexOf(url),title);
    },
    failedRequestHandler({request},error){report[request.url]={error:error.message.slice(0,170)};}
  },config);
  const pending=pages.filter(url=>!existsSync(cache(url))||Date.now()-statSync(cache(url)).mtimeMs>86400000||process.argv.includes('--refresh'));
  for(const url of pages)if(!pending.includes(url))report[url]={cached:true};
  if(pending.length)await spider.run(pending);
  for(const url of pages)report[url]??={error:'Bỏ qua, xem robots.txt hoặc kết nối'};
  writeFileSync(resolve(base,'crawl.json'),JSON.stringify(report,null,2));
}
export async function commons(){
  mkdirSync(base,{recursive:true});
  const bot=new Mwn({apiUrl:'https://commons.wikimedia.org/w/api.php',userAgent:agent,silent:true,retryPause:1000,maxRetries:1});
  const params={action:'query',prop:'imageinfo',iiprop:'url|size|sha1|mime|extmetadata',iiextmetadatafilter:'LicenseShortName|LicenseUrl|Artist|ImageDescription|DateTimeOriginal',formatversion:2};
  const known=sources.filter(r=>r[8]).map(r=>decodeURIComponent(new URL(r[5]).pathname.split('/').at(-1)));
  const results=[];
  for(const query of [{titles:known.join('|')},...['"Vĩnh Thực"','"Bến Hèn"','"VinhThuc"'].map(gsrsearch=>({generator:'search',gsrnamespace:6,gsrlimit:35,gsrsearch}))]){
    try{
      const data=await bot.request({...params,...query},{timeout:18000});
      const rows=Object.values(data.query?.pages||{});
      console.log('Commons',query.gsrsearch||'danh mục',rows.length);
      results.push(...rows);
    }catch(e){console.log('Commons',e.message.slice(0,100));}
    await new Promise(r=>setTimeout(r,1200));
  }
  const file=resolve(base,'commons.json');
  const old=existsSync(file)?JSON.parse(readFileSync(file)):[];
  const all=[...new Map([...old,...results].filter(p=>p.imageinfo).map(p=>[p.title,p])).values()];
  writeFileSync(file,JSON.stringify(all,null,2));
}
if(process.argv[1]===fileURLToPath(import.meta.url))await Promise.all([crawl(),commons()]);
