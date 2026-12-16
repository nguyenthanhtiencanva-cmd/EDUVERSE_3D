import {dist} from './island.js';

export const shoals=[
  {name:'Cá bạc má',count:31,depth:2.45,speed:.36,scale:.84,height:.83,back:'#176886',flank:'#77d7ed',fin:'#f5ce53'},
  {name:'Cá tráp',count:13,depth:3.76,speed:-.235,scale:1.17,height:1.36,back:'#9c4c43',flank:'#ffad73',fin:'#ff6d36'},
  {name:'Cá đục',count:22,depth:null,speed:.28,scale:.82,height:.67,back:'#877856',flank:'#ffe59f',fin:'#ec963a'}
];
// Tâm đàn nằm trong thế giới. Cá đục kiếm ăn sát đáy, hai đàn khác đổi tầng theo ngày và triều.
export function schoolAnchor(p,k){
  const a=p.yaw+(k-1)*.22;
  return {x:p.x+5.2*Math.sin(a),z:p.z+5.2*Math.cos(a)};
}
export function fishPose(p,land,site,k,i){
  const species=shoals[k],t=p.seconds;
  const angle=t*species.speed+i*.084+k*1.86;
  const r=2.45+.81*Math.cos(i*15.3);
  let x=site.x+r*Math.sin(angle)+.47*Math.cos(i*7+t*.48);
  let z=site.z+r*.71*Math.cos(angle)+.57*Math.sin(i*8+t*.38);
  let dx=Math.cos(angle)*species.speed*r,dz=-Math.sin(angle)*species.speed*r*.71;
  const avoid=(o,radius)=>{
    const a=x-o.x,b=z-o.z,d=Math.hypot(a,b);
    if(d>=radius)return;
    const f=(radius-d)/Math.max(.001,d);
    dx+=a*f;dz+=b*f;
    x+=a*f*.85;z+=b*f*.85;
  };
  if(p.immersion>.5)avoid(p,1.76+.24*p.speed);
  for(const boat of p.boats)if(dist(boat,site)<10)avoid(boat,3.52);
  const bottom=land.height(x,z),surface=p.clock.tide;
  if(bottom>surface-1.1)return null;
  const a=t*1.45+i*4.1,h=Math.sin(a)*.17+.41*Math.cos(i*3.62);
  const y=species.depth?surface-species.depth+h+.72*(1-p.clock.day):bottom+.66+h*.39;
  return {x,y:Math.min(surface-.49,Math.max(bottom+.41,y)),z,yaw:Math.atan2(dx,dz),
    pitch:-.12*Math.cos(a),scale:species.scale*(.91+.24*Math.cos(i*8.33))};
}
