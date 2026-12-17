// Chỉ tải dải phủ đảo từ các GeoTIFF công khai, không cần khóa truy cập.
import {fromUrl} from 'geotiff';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const folder=resolve(process.argv[2]||'../.geo-cache');
await mkdir(folder,{recursive:true});
const sources=[];
for(const tile of ['YJ','ZJ']){
  const id=`S2C_48Q${tile}_20260921_0_L2A`;
  const root=`https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/Q/${tile}/2026/9/${id}/`;
  for(const band of ['B03','B08','B04','B02','SCL']){
    const file=tile+'-'+band+'.bin',path=resolve(folder,file);
    const url=root+band+'.tif';
    const step=band==='SCL'?20:10,ox=tile==='YJ'?699960:799980;
    const x0=tile==='YJ'?791800:804000,y0=2370500;
    const width=(tile==='YJ'?804000:813100)-x0,height=9600;
    const l=(x0-ox)/step,t=(2400000-y0)/step;
    const window=[l,t,l+width/step,t+height/step];
    let bytes=await readFile(path).catch(()=>null);
    if(!bytes){
      const tif=await fromUrl(url,{blockSize:262144,cacheSize:100});
      const img=await tif.getImage();
      const [x,y]=img.getOrigin(),[dx,dy]=img.getResolution();
      if(x!==ox||y!==2400000||dx!==step||dy!==-step||img.getGeoKeys().ProjectedCSTypeGeoKey!==32648)
        throw Error('Sai lưới UTM '+id);
      const [data]=await img.readRasters({window});
      bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
      await writeFile(path,bytes);
    }
    if(bytes.length!==width*height/(step*step)*(step===20?1:2))throw Error('Sai kích thước '+file);
    sources.push({file,url,x0,y0,step,width:width/step,height:height/step,sha256:createHash('sha256').update(bytes).digest('hex')});
    console.log(file,bytes.length);
  }
}
await writeFile(resolve(folder,'bands.json'),JSON.stringify(sources,null,2)+'\n');
