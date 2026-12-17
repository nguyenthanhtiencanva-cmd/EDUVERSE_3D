import {MathUtils} from 'three';
import {beaches,closest,dist} from './island.js';

// u ngang hiên, v dương hướng ra sân. Dùng chung cho kiến trúc, bước chân và lịch sinh hoạt.
export function yard(h,u,v){
  const c=Math.cos(h.yaw)*h.size,s=Math.sin(h.yaw)*h.size;
  return {x:h.x+c*u+s*v,z:h.z-s*u+c*v};
}
export function local(h,q){
  const c=Math.cos(h.yaw),s=Math.sin(h.yaw),x=q.x-h.x,z=q.z-h.z;
  return {u:(c*x-s*z)/h.size,v:(s*x+c*z)/h.size};
}
export const furniture=[
  [-2.03,.06,1.11,1.41],[-2.99,.06,.58,2.06],[-1.09,.06,.51,1.29],
  [2.54,-1.54,1.49,2.07],[2.97,1.09,.68,1.57],[0,-2.26,3.14,.75],
];
export function fitHome(h,land,index){
  if(h.size<.91)return false;
  for(let i=-4;i<=4;i++)for(let j=-3;j<=4;j++){
    const q=yard(h,i,j);
    if(Math.abs(land.height(q.x,q.z)-h.h)>.32*h.size)return false;
  }
  const walls=[[0,-2.73,7.02,.19],...furniture];
  for(const d of [-1,1])walls.push([3.41*d,-.31,.2,4.88],[2.22*d,2.11,2.58,.17],
    [2.2*d,3.2,2.47,.23],[2.16*d,3.74,.54,.54],[3.57*d,2.86,.24,1.17]);
  h.parts=walls.map(([u,v,w,l])=>({...yard(h,u,v),yaw:h.yaw,width:w*h.size,length:l*h.size}));
  h.family=index;
  return true;
}
export function doorstep(p,land){
  const h=closest(p,land.homes);
  if(!h||dist(p,h)>11)return null;
  const {u,v}=local(h,p);
  const inside=Math.abs(u)<3.51&&v> -2.82&&v<2.19;
  const porch=Math.abs(u)<3.7&&v>=2.19&&v<=3.49;
  return {h,u,v,inside,porch};
}
export function floorAt(h,q,land){
  const {u,v}=local(h,q);
  const level=h.h+.366*h.size;
  if(Math.abs(u)<=3.77&&v>=-3.44&&v<=3.44)return level;
  const ground=land.height(q.x,q.z);
  if(Math.abs(u)>1.05||v<=3.44||v>=4.47)return ground;
  return MathUtils.lerp(level,ground,MathUtils.smoothstep(v,3.44,4.47));
}
export function visitVillage(p,land,inside){
  // Chọn sân có chỗ lùi máy quay và đủ lối bước vào nhà sau mỗi lần dựng xóm.
  const open=land.homes.filter(h=>{
    const start=yard(h,0,7.27);
    return land.nearby(start).every(o=>{
      if(o===h)return true;
      const {u,v}=local(h,o),radius=(o.radius+.4)/h.size;
      return Math.abs(u)>radius||v<3-radius||v>7.27+3.7/h.size+radius;
    });
  });
  const h=closest(beaches[1].stop,open.length?open:land.homes);
  if(!h)return;
  const yaw=h.yaw+Math.PI;
  Object.assign(p.bike,yard(h,-2.96,5.38),{yaw:h.yaw+Math.PI/2});
  Object.assign(p,yard(h,0,inside?1.43:7.27),{mode:'foot',yaw,facing:yaw,pitch:inside?.17:.06});
}
// Tốc độ 1,31 m/s ở đồng hồ thường. Mỗi nhà lệch giờ một chút.
const entry=[0,3.1],hall=[0,.92],kitchen=[.62,-1.495],tea=[-1.82,1.09],bed=[1.26,-1.6],
  steps=[0,4.72],flowers=[1.87,4.46],gate=[-1.53,4.82];
const day=[
  [0,bed,'Nghỉ đêm',1.57],[5.25,kitchen,'Chuẩn bị bữa sáng',Math.PI],
  [6.5,flowers,'Chăm cây',2.65],[7.65,gate,'Hóng gió ngoài sân',0],
  [8.45,flowers,'Chăm cây',2.65],[9.32,gate,'Ngắm đường làng',-.7],
  [10.6,kitchen,'Chuẩn bị bữa trưa',Math.PI],[11.85,tea,'Dọn bàn trà',-2.88],
  [13,bed,'Nghỉ trưa',1.57],[14.6,gate,'Trông nhà',-.38],
  [16,flowers,'Chăm cây',2.65],[17.35,kitchen,'Chuẩn bị bữa tối',Math.PI],
  [19,tea,'Dọn bàn trà',-2.88],[20.4,gate,'Hóng gió ngoài sân',0],[21.45,bed,'Nghỉ đêm',1.57],
];
function pathBetween(a,b){
  const outside=q=>q[1]>4;
  if(outside(a)&&outside(b))return [a,b];
  if(outside(a))return [a,steps,entry,hall,b];
  if(outside(b))return [a,hall,entry,steps,b];
  return [a,hall,b];
}
export function routine(h,hour){
  const t=(hour+24-(h.family%7-3)*.126)%24;
  const i=day.findLastIndex(s=>s[0]<=t);
  const [start,to,label,angle]=day[i];
  const result=(q,name,dir,walking=false)=>({...yard(h,...q),yaw:h.yaw+dir,
    label:name,walking,home:h,resting:!walking&&to===bed,
    clip:walking?'Walk':to===kitchen?'Cook':to===flowers?'Tend':to===tea?'Tea':to===bed?'Rest':'Idle'});
  if(i===0||t-start>.6)return result(to,label,angle);
  const path=pathBetween(day[i-1][1],to);
  let distance=(t-start)*20*1.31/h.size;
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[x,z]=path[j],length=Math.hypot(x-a,z-b);
    if(distance<length)return result([a+(x-a)*distance/length,b+(z-b)*distance/length],
      'Đi lại',Math.atan2(x-a,z-b),true);
    distance-=length;
  }
  return result(to,label,angle);
}
