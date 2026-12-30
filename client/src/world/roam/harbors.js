import {mainlandBed,shoreFixtures,yardY,face,slipHeight} from './muiNgoc.js';
import {MathUtils} from 'three';
import {lonLatToWorld,ROAM_SCALE} from '../geo.js';
import observations from '../../education/harbor-observations.json' with {type:'json'};

const {lerp,smoothstep,clamp}=MathUtils;
const [x,z]=lonLatToWorld(107.96556,21.43522).map(n=>n*ROAM_SCALE);
export const muiNgoc={id:'mui-ngoc',name:'Bến Mũi Ngọc',kind:'pier',x,z,yaw:Math.PI/2};
export const quayY=1.28,plazaY=1.69,floatY=.86;
export const fenders=observations.tyreCentres.map((_,i)=>.8+i*1.69);
export const colors=observations;

// Right-handed local frames. u along shore, w positive toward the water, mesh z = -w.
export function berth(site,u,w){
  return site===muiNgoc?{x:site.x-w,z:site.z-u}:{x:site.x+u,z:site.z-w};
}
export function pierFloor(site,u,w,tide=0){
  if(site===muiNgoc){
    if(u>=35&&u<=48&&-w>=face(u)-3.85-1e-7&&-w<=15.3)
      return Math.min(yardY-.011,slipHeight(u,-w));
    // Concrete steps next to the tiled forecourt.
    if(u>=-10.6&&u< -7.2&&w>=-11&&w<=-1)return plazaY-.18*clamp(Math.floor((w+8)/.58)+1,0,12);
    if(w>=6&&w<=9&&u>=-8&&u<=6)return floatY+tide;
    if(w>=-4&&w<=6&&Math.abs(u)<=1.13)return lerp(plazaY,floatY+tide,(w+4)/10);
    if(w>=-13.4&&w<=-4&&Math.abs(u)<=7.2)return plazaY;
  }else{
    if(u>=-45.8&&u<=-22.2&&w>=-24.35&&w<=-15.55)return 1.435;
    if(u>=-22.3&&u<=-15.89&&w>=-17.2&&w<=-5.7)return 1.43-(17.2+w)*2.73/11.5;
    if(w>=0&&w<=11.6&&u>=1&&u<=4.4)
      return quayY-.136*clamp(Math.floor((w-5.8)/.36)+1,0,3);
    if(u>=-3.5&&u<=14&&w>=-5.9&&w<=0)return quayY;
  }
}
export function harborDeck(port,x,z,tide=0){
  if(Math.abs(x-port.x)<46&&Math.abs(z-port.z)<25)
    return pierFloor(port,x-port.x,port.z-z,tide);
  if(Math.abs(x-muiNgoc.x)<16&&Math.abs(z-muiNgoc.z)<49)
    return pierFloor(muiNgoc,muiNgoc.z-z,muiNgoc.x-x,tide);
}
// Keep the seabed separate from all bridging surfaces for wave shading and boat clearance.
export function harborBed(port,x,z,h){
  if(Math.abs(x-port.x)<24&&Math.abs(z-port.z)<17){
    const u=x-port.x,w=port.z-z;
    const edge=Math.max(-3.5-u,u-14,-5.9-w,w);
    const bank=lerp(1.28,-1.7,smoothstep(w,-1.2,4.8));
    if(w<0&&u<1.3)return h;
    return lerp(h,Math.min(h,bank,quayY-.08),1-smoothstep(edge,.1,4.3));
  }
  if(Math.abs(x-muiNgoc.x)<89&&Math.abs(z-muiNgoc.z)<78)
    return mainlandBed(muiNgoc.z-z,x-muiNgoc.x,h);
  return h;
}

export function portFixtures(port,land){
  const fixtures=[];
  function wall(site,u,w,width,length,type){
    const o={...berth(site,u,w),type,width,length,yaw:site.yaw,radius:Math.hypot(width,length)*.5};
    fixtures.push(o);
    return o;
  }
  for(const side of [-1,1])wall(port,-34+side*5.34,-21.48,8.21,4.04,'cargo');
  shoreFixtures((...args)=>wall(muiNgoc,...args));
  land.quay=wall(port,7.55,-3.22,8.7,4.95,'quay');
  wall(muiNgoc,0,-11.27,10.36,3.81,'waitingRoom');
  for(const sign of [-1,1]){
    wall(port,2.7+sign*1.62,2.86,.11,5.72,'rail');
    wall(port,2.7+sign*1.62,7.13,.11,2.82,'rail');
    wall(muiNgoc,sign*1.07,1,.13,10,'rail');
    wall(muiNgoc,sign*4.28,-4.13,5.98,.11,'rail');
  }
  wall(port,12.76,-1.29,1.77,.75,'cargo');
  wall(port,2.7,11.49,3.24,.12,'rail');
  wall(muiNgoc,-5.7,8.9,4.4,.11,'pontoonEdge');
  wall(muiNgoc,3.02,8.9,5.74,.11,'pontoonEdge');
  wall(muiNgoc,-10.53,-4.52,.12,6.96,'rail');
  wall(muiNgoc,-7.91,7.5,.14,3,'rail');
  wall(muiNgoc,5.91,7.5,.14,3,'rail');
  for(const [site,u,w] of [[port,12.66,-3.66],[muiNgoc,-5.3,-7],[muiNgoc,4.99,-7]]){
    wall(site,u,w,2.24,.66,'bench');
  }
  return fixtures;
}

// Reuse the resident pool. Waiting passengers keep a central path clear on both piers.
export function waitingPassenger(site,i,seconds,tide){
  const mainland=site===muiNgoc,angle=.29*seconds+i;
  if(mainland&&i>=6){
    const t=seconds*.52;
    const [u,z,yaw]=[[37.4,9.56,-Math.PI/2],[41.58,7.29,Math.PI/2],
      [45.94,10.58,-Math.PI/2],[39.9+3.63*Math.sin(t),11.8,Math.cos(t)>0?Math.PI:0]][i-6];
    const walking=i===9&&Math.abs(Math.cos(t))>.21;
    return {...berth(site,u,-z),y:yardY-.011,yaw,walking,
      clip:walking?'Walk':i<9&&Math.sin(angle)>.04?'Tend':'Idle'};
  }
  const stop=mainland?[[-4.9,7.85],[3.8,6.8],[4.92,7.93],[-3.6,-5.8],[3.18,-8.1]]:
    [[1.63,10.42],[3.77,5.6],[1.61,4.27],[6.15,-.44],[9.7,-.48]];
  let [u,w]=stop[i]||[mainland?-.59:1.75,mainland?.93:2.2];
  if(i===stop.length)w+=(mainland?4.1:1.3)*Math.sin(angle);
  const walking=i===stop.length&&Math.abs(Math.cos(angle))>.18;
  const yaw=site.yaw+Math.PI+(i===stop.length?(Math.cos(angle)<0?Math.PI:0):i%2?.52:-.51);
  return {...berth(site,u,w),outfit:[-1,3,0,4,1,2][i],y:pierFloor(site,u,w,tide),yaw,walking,clip:walking?'Walk':'Idle'};
}
