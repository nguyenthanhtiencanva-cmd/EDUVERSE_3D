// Dựng hình tròn hoặc hộp xoay trong mặt phẳng XZ. Pháp tuyến luôn hướng ra ngoài.
import {pierVessels} from './harborTrip.js';
import {fleet} from './coastLife.js';
import {mooring} from './fishery.js';
import {doorPanels} from './islandLife.js';
import {MathUtils} from 'three';
const {clamp}=MathUtils;
export function overlap(x,z,r,o){
  const dx=x-o.x,dz=z-o.z;
  if(!o.width){
    const d=Math.hypot(dx,dz),depth=r+o.radius-d;
    if(depth<=0)return null;
    return {x:d?dx/d:1,z:d?dz/d:0,depth};
  }
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),u=dx*c-dz*s,v=dx*s+dz*c;
  const w=o.width/2,l=o.length/2;
  if(Math.abs(u)>w+r||Math.abs(v)>l+r)return null;
  let a=u-clamp(u,-w,w),b=v-clamp(v,-l,l);
  const d=Math.hypot(a,b);
  if(d>=r)return null;
  let depth=r-d;
  if(d>1e-7){a/=d;b/=d;}
  else if(w-Math.abs(u)<l-Math.abs(v)){a=Math.sign(u)||1;b=0;depth+=w-Math.abs(u);}
  else{a=0;b=Math.sign(v)||1;depth+=l-Math.abs(v);}
  return {x:a*c+b*s,z:-a*s+b*c,depth};
}
export function solveContacts(p,objects){
  const riding=p.mode==='bike';
  const samples=riding?[-.57,0,.57]:[0];
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
  for(let pass=0;pass<3;pass++){
    let touched=false;
    for(const o of objects){
      if(Math.abs(o.x-p.x)>14||Math.abs(o.z-p.z)>14)continue;
      for(const s of samples){
        const hit=overlap(p.x+s*sin,p.z+s*cos,riding?.385:.31,o);
        if(!hit)continue;
        touched=true;
        p.x+=hit.x*(hit.depth+.001);
        p.z+=hit.z*(hit.depth+.001);
        const dir=riding?p.yaw:p.facing;
        const dot=Math.sin(dir)*hit.x+Math.cos(dir)*hit.z;
        const closing=-(p.speed*dot-(o.vx||0)*hit.x-(o.vz||0)*hit.z);
        if(closing>0){
          if(riding){
            p.auto=false;
            p.speed=clamp(p.speed+1.09*dot*closing,-3,18);
            if(Math.abs(p.speed)<.32)p.speed=0;
          }
          if(closing>2&&(!p.impact||p.seconds-p.impact.at>.32))
            p.impact={at:p.seconds,power:Math.min(1,closing/10)};
        }
      }
    }
    if(!touched)break;
  }
}
export function localContacts(p,land){
  const nearby=[];
  for(const o of land.nearby?.(p)??[]){
    if(o.parts&&p.mode!=='bike'){
      nearby.push(...o.parts);
      const d=p.doors?.get(o);
      if(d)nearby.push(...doorPanels(o,d.open));
    }
    else nearby.push(o);
  }
  for(const v of p.traffic)nearby.push(v);
  if(p.mode!=='bike')nearby.push({...p.bike,width:.72,length:1.96});
  if(p.haul&&p.immersion<1.1)nearby.push(mooring);
  if(p.immersion<.85)nearby.push(...fleet,...pierVessels);
  if(p.immersion<.85)for(const boat of p.boats)nearby.push(boat);
  solveContacts(p,nearby);
}

// Quét dọc cần máy quay. Giữ ống kính ở phía người chơi khi đi sát hiên hoặc thân cây.
export function cameraArm(land,x,z,yaw,reach){
  const nearby=land.nearby?.({x,z})??[];
  for(const vessel of pierVessels){
    if(Math.abs(vessel.x-x)<reach+5&&Math.abs(vessel.z-z)<reach+5)nearby.push(vessel);
  }
  if(!nearby.length)return reach;
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  for(let t=.12;t<reach+.12;t+=.18){
    for(const o of nearby)if(!o.low&&overlap(x-t*dx,z-t*dz,.21,o))return Math.max(0,t-.18);
  }
  return reach;
}
