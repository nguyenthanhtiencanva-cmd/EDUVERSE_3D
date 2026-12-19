import {apron} from './henRelief.js';
import {port,beaches,roads,route,dist,metres} from './island.js';

// Lý trình tăng từ bến ra bãi. Tất cả vị trí tương đối dùng cùng tim đường dẫn xe.
export const beach=beaches.find(b=>b.id==='bai-ben-hen');
export const spine=route(port,beach);
const station=[0];
for(let i=1;i<spine.length;i++)station.push(station[i-1]+dist(spine[i-1],spine[i]));
export const end=station.at(-1);
const onLine=(n,kind,index)=>roads.some(l=>l.kind===kind&&l.index===index&&l.includes(n));
export const forks=spine.flatMap((n,i)=>n.links.size>2&&onLine(n,'main',5)&&
  (onLine(n,'main',0)||onLine(n,'lane',62))?[station[i]]:[]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function at(s){
  let i=1;
  while(i<station.length-1&&s>station[i])i++;
  const a=spine[i-1],b=spine[i],t=clamp((s-station[i-1])/(station[i]-station[i-1]),0,1);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export function pose(s,right=0,dir=1){
  const a=at(s),yaw=heading(at(s-2*dir),at(s+2*dir));
  return {x:a.x-right*Math.cos(yaw),z:a.z+right*Math.sin(yaw),yaw};
}
export function along(p){
  let best=Infinity,s=0;
  for(let i=1;i<spine.length;i++){
    const a=spine[i-1],b=spine[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const r=(p.x-a.x-t*dx)**2+(p.z-a.z-t*dz)**2;
    if(r<best){best=r;s=station[i-1]+t*(station[i]-station[i-1]);}
  }
  return {s,d:Math.sqrt(best)};
}
function turnAt(s,dir){
  const a=at(s-9*dir),b=at(s),c=at(s+9*dir);
  return Math.sin(heading(b,c)-heading(a,b))<0?'Phải':'Trái';
}
export function guidance(p){
  if(p.mode!=='bike'||(p.target!==port&&p.target!==beach))return;
  const {s,d}=along(p);
  if(d>7)return;
  const dir=p.target===port?-1:1;
  const node=(dir===1?forks:[...forks].reverse()).find(f=>(f-s)*dir>1);
  const left=dir===1?end-s:s;
  const label=s<30?'Cảng Vạn Gia':s<forks[0]?'Đường từ cảng':s<forks[1]?'Trục xuyên đảo':'Xóm Bến Hèn';
  const delta=node?Math.abs(node-s):left;
  const metresTo=Math.max(5,Math.round(delta*metres/5)*5);
  const text=node?'Rẽ '+turnAt(node,dir).toLowerCase():dir>0?'Điểm xuống xe':'Cảng Vạn Gia';
  return {label,progress:clamp(1-left/end,0,1),text:left<3&&!p.auto&&Math.abs(p.speed)<=2?(dir>0?'F · Xuống xe đi bộ ra bãi':'Đã về bến'):
    text+' · '+(metresTo<1000?metresTo+' m':(metresTo/1000).toFixed(1).replace('.',',')+' km')};
}

export function placeRoadside(land,add){
  land.signs=[];
  // Chừa khoảng trống cho xe rẽ, tránh cửa nhà và mép nước. Biển trong game, chưa đo thực địa.
  function sign(target,dir,name,turn='Thẳng',fork=false){
    for(const offset of [0,-2,2,-4,4,-6,6,-9,9]){
      const s=target+offset*dir;
      const lane=s>forks[1]||s<12;
      const q=pose(s,lane?3.35:4.88,dir);
      if(land.height(q.x,q.z)<.83||land.road(q.x,q.z)<4.18)continue;
      if(land.nearby(q).some(o=>dist(q,o)<o.radius+1.65))continue;
      const o=add('waypost',q.x,q.z,1,q.yaw+Math.PI,.16);
      if(!o)continue;
      const m=Math.round((dir===1?end-s:s)*metres);
      Object.assign(o,{s,dir,name,turn,fork,caption:m<140?'ĐIỂM DỪNG':m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km'});
      land.signs.push(o);return;
    }
  }
  const out='BẾN HÈN',back='VẠN GIA';
  sign(9,1,out);
  for(const f of forks)for(const dir of [1,-1])sign(f-14*dir,dir,dir>0?out:back,turnAt(f,dir),true);
  sign(end-12,1,out);
  sign(end-32,-1,back);
  sign(29,-1,back);
  // Two rows on the approach. Use the routed centreline even through bends.
  land.poles=[];
  for(let i=0;i<6;i++){
    const q=pose(end-16-i*16.5,-3.96);
    const pole=add('utility',q.x,q.z,1,q.yaw,.17);
    if(pole)land.poles.push(pole);
  }
  for(let i=0;i<29;i++)for(const side of [-1,1]){
    const seed=33*i+17*side;
    const q=pose(end-5-3.45*i,side*(5.29+.26*Math.sin(seed)));
    const tree=add('casuarina',q.x,q.z,.91+.14*Math.sin(seed*71),seed,.24);
    if(tree)tree.avenue=true;
  }
  // Keep the gaps for the footpath and stalls. Follow the back of the sand spit.
  const c=Math.cos(beach.yaw),sn=Math.sin(beach.yaw);
  for(let row=0;row<4;row++)for(let i=-39;i<=20;i++){
    const seed=i*41.29+row*22.412,u=i*4.17+row*1.53+.9*Math.sin(seed);
    const v=land.henShore(u)-apron(u)-1.34-row*3.71+1.09*Math.cos(seed);
    if(row===3&&Math.cos(u*.12)<-.22)continue;
    if(Math.abs(u)<5||u<0&&u>-37&&v< -9)continue;
    const x=beach.x+u*c+v*sn,z=beach.z-u*sn+v*c;
    if(land.height(x,z)<.92||land.nearby({x,z}).some(o=>dist(o,{x,z})<(o.radius??1)+2.45))continue;
    add('casuarina',x,z,.78+.29*Math.abs(Math.sin(seed*17)),seed,.24);
  }
}
export function routeStart(p,id){
  if(!['van-gia-ben-hen','nga-re','xom-ben-hen','loi-xuong-bai','ben-hen-van-gia'].includes(id))return false;
  const back=id==='ben-hen-van-gia';
  const target=back?port:beach;
  const s=back?end:id==='nga-re'?forks[0]-31:id==='xom-ben-hen'?forks[1]+32:id==='loi-xuong-bai'?end-28:0;
  const i=station.findIndex(t=>t>=s);
  const {yaw}=pose(station[i],0,back?-1:1);
  const {x,z}=spine[i];
  Object.assign(p.bike,{x,z,yaw});
  Object.assign(p,{x,z,yaw,facing:yaw,target,line:route(p.bike,target),auto:id==='van-gia-ben-hen'||back});
  return true;
}
