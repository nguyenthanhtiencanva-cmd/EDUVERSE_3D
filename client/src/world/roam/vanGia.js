import {MathUtils} from 'three';
import profile from '../../education/van-gia-profile.json' with {type:'json'};

const {lerp,smoothstep}=MathUtils;
export const finish=profile.colors;
const markers=profile.markers;
// Looking inland from the north, +image X is west. Compress depth to meet the
// existing walkable pier, while retaining relative separation along the quay.
export function anchor(name){
  const p=markers[name];
  return {u:2.7+(markers.pier.x-p.x)*1.15,z:(p.z-markers.landing.z)*.68};
}
const front=anchor('quay');
export const mast=anchor('telecom'),ridge=anchor('hill');
const east=anchor('saffron'),red=anchor('rust'),side=anchor('balcony'),inn=anchor('cream');
export const hall={u:red.u,z:red.z+3.25,width:10.32,depth:6.35,floors:3,style:'hall'};
export const blocks=[
  hall,
  {u:east.u,z:east.z+3.1,width:14.77,depth:6.35,floors:2,style:'gable'},
  {u:side.u+1.85,z:side.z+4.86,width:5.38,depth:5.45,floors:2,style:'grey'},
  {u:inn.u-5.4,z:inn.z+2.8,width:9.15,depth:6.1,floors:3,style:'inn'},
  {u:-35,z:19.35,width:6.4,depth:5.1,floors:2,style:'grey'},
  {u:-55.4,z:30.6,width:6.24,depth:5.4,floors:3,style:'white'},
  {u:-68.4,z:29.3,width:9.16,depth:4.65,floors:1,style:'grey'},
  {u:36.24,z:11.4,width:7.32,depth:5.6,floors:2,style:'grey'}
];
// The central slip is poorly constrained by the forward flight. Place it at
// the end of the mapped western spur. Apply one local scale to all 3 dimensions.
export const ramp={u:-48.12,z:18.05,scale:.54,width:8*.54,run:24*.54,area:406*.54**2,y:1.37,drop:2.61};
ramp.padWidth=14;
ramp.padDepth=ramp.area/ramp.padWidth;
export const slope=z=>ramp.y+(z-ramp.z)*ramp.drop/ramp.run;
export const west=anchor('yard'),piles=anchor('timber');
export const mooringPosts=[piles.u+3,west.u-1.3].map(u=>({u,z:10}));
export const board={u:ramp.u-4.74,y:ramp.y+2.22,z:ramp.z+1.38};
export const shore=[[-125,32],[-119,25],[piles.u,19.2],[west.u,17.8],[-72,16.4],[-60,16.5],
  [-55,17.2],[-44,17.2],[-40,12.1],[-31,8.76],[-23,6.54],[front.u,front.z],[-3.5,0],[14,0],
  [east.u,.61],[37,2.36],[49,3.46],[60,2.78]];
export function edge(u){
  for(let i=1;i<shore.length;i++){
    const [a,z]=shore[i-1],[b,t]=shore[i];
    if(u<=b)return lerp(z,t,Math.max(0,(u-a)/(b-a)));
  }
  return shore.at(-1)[1];
}
export function ferryFloor(u,z){
  const d=Math.abs(u-ramp.u);
  if(d<=ramp.padWidth/2&&z>=ramp.z&&z<=ramp.z+ramp.padDepth)return ramp.y;
  if(d<=ramp.width/2+1e-7&&z>=ramp.z-ramp.run-1e-7&&z<=ramp.z)return slope(z);
}

export function islandPortBed(u,z,h){
  const inland=z-edge(u);
  const mud=(1-smoothstep(Math.abs(u-ramp.u),10,36));
  const grade=lerp(4.8,13.6,mud);
  const top=lerp(1.32,1.247,smoothstep(u,-46,-26));
  let bed=lerp(-5.95,top,smoothstep(inland,-grade,1.1));
  if(mud>0&&inland<0){
    const flat=.29+.083*inland+.073*Math.cos(u*1.26+z*.85);
    bed=lerp(bed,Math.max(bed,flat),mud*smoothstep(inland,-16,-7));
  }
  const cut=Math.max(Math.abs(u-ramp.u)-ramp.width/2,ramp.z-ramp.run-z);
  if(cut<2.75&&z<ramp.z+2){
    const below=slope(z)-.23+.52*smoothstep(z,ramp.z,ramp.z+1.4);
    bed=lerp(Math.min(bed,below),bed,smoothstep(cut,.91,2.75));
  }
  const back=17.4+5.6*smoothstep(-u,10,20)+11*smoothstep(-u,33,43);
  const hill=Math.exp(-(((u-ridge.u)/32)**2+((z-ridge.z)/22)**2))*18;
  const hollow=smoothstep(Math.abs(u+16),5,15);
  const high=lerp(h,Math.max(h,hill),hollow);
  bed=lerp(bed,high,smoothstep(z,back,back+14));
  const fade=Math.max(smoothstep(-z,6,15),smoothstep(z,57,83),smoothstep(-u,116,132),smoothstep(u,51,72));
  return lerp(bed,h,fade);
}

export const parapets=[];
for(let i=1;i<shore.length;i++){
  const [a,b]=shore[i-1],[c,d]=shore[i];
  if(a< -116||a>=49||a===-55||a===-3.5||a===front.u)continue;
  const distance=Math.hypot(c-a,d-b),angle=Math.atan2(b-d,c-a);
  parapets.push({a,b,c,d,distance,angle});
}
export const planters=[[14.25,4.2],[21.9,4.52],[31.68,6.67],[-19.5,10.85],[-30.23,12.3],[-37.7,14.17],[-60.9,20.34]];
// Positions on the dry apron, in local site coordinates. Leave the walkway
// between the two characters clear for passengers and the station entrance.
export const portCast=[
  {role:'angler',u:7.86,z:.61,yaw:Math.PI-.28,width:1.31,depth:1.04},
  {role:'vendor',u:9.91,z:3.79,yaw:Math.PI+.06,width:.74,depth:.75}
];
export function islandFixtures(add,land){
  for(const o of portCast)add(o.u,-o.z,o.width,o.depth,'person').yaw+=o.yaw;
  for(const b of blocks){
    const box=add(b.u,-b.z,b.width,b.depth,b===hall?'quay':'houseFront');
    if(b===hall)land.quay=box;
  }
  for(const {a,b,c,d,distance,angle} of parapets)
    add((a+c)/2,-(b+d)/2-.14,distance,.21,'rail').yaw+=angle;
  for(const [x,z] of planters)add(x,-z,1.03,1.03,'planter');
  // The shoulder camera looks over the waist-high guard rails at the T-head.
  add(-5.28,10.08,.13,2.9,'rail').low=true;
  add(-2.17,11.49,6.29,.13,'rail').low=true;
  add(-2.17,8.72,6.29,.13,'rail').low=true;
  for(const side of [-1,1]){
    add(board.u+1.22*side,-board.z,.16,.16,'rail');
    add(ramp.u+side*ramp.width/2,-ramp.z-.26,.19,.19,'rail');
  }
  add(-59.25,-22.81,1.97,4.13,'cargo');
  add(mast.u,-mast.z,2.88,2.88,'tower');
}
