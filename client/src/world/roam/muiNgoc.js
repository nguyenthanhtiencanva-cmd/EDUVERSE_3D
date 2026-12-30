import {MathUtils} from 'three';
import survey from '../../education/mui-ngoc-profile.json' with {type:'json'};
const {lerp,smoothstep}=MathUtils;

// Local u points north, z inland. The game apron is 4 units behind the origin.
// Keep the camera-derived curve except for the gap for the steps and loading ramp.
const profile=survey.profile.map(([u,z])=>[u,z+4]);
export const rim=[...profile.slice(0,5),[-10.6,10.98],[7.2,4],profile[7],profile[8],
  [35,3.14],[48,4.14],[52,7],[57,16],[64,24],[76,29]];
export function face(u){
  for(let i=1;i<rim.length;i++){
    const [a,b]=rim[i-1],[c,d]=rim[i];
    if(u<=c)return lerp(b,d,Math.max(0,(u-a)/(c-a)));
  }
  return rim.at(-1)[1];
}
export const yardY=1.645;
// Use one cross-section for the concrete slab, footsteps and the terrain cut.
export function slipHeight(u,z){
  return yardY-.012+(z-face(u)-1.45)*2.56/5.3;
}
export function mainlandBed(u,z,h){
  const inland=z-face(u);
  const shoal=smoothstep(-u,6,23)+smoothstep(u,49,64);
  const slope=lerp(5,17,shoal);
  const bank=lerp(-5.85,yardY-.052,smoothstep(inland,-slope,1.18));
  // A pair of exposed sand tongues outside the wall, shorter on the channel side.
  const flat=.57+.09*Math.cos(.63*u+.31*z)+Math.min(0,inland)*.12;
  const beach=lerp(bank,Math.max(bank,flat),shoal);
  let y=lerp(beach,bank,smoothstep(inland,-.7,1.5));
  if(u>34&&u<49){
    const access=smoothstep(Math.min(u-34,49-u),0,2.2);
    y=lerp(y,lerp(-2.85,yardY-.052,smoothstep(inland,-6,1.9)),access);
  }
  if(u>33.5&&u<49.5&&inland<2.6)
    y=Math.min(y,slipHeight(u,z)-.18);
  const steps=Math.max(-11.2-u,u+7.12,z-11.46,1-z);
  if(steps<2)y=Math.min(y,1.48+.31*(z-8)+4*smoothstep(steps,0,2));
  if(z>17){
    // Retain the DEM ridge behind the village and blend away at the edge of the site.
    const skirt=lerp(31,41,smoothstep(u,-12,1))+23*smoothstep(-u,19,32);
    const hill=15*Math.exp(-(((u+6)/24)**2+((z-56)/19)**2));
    const rise=lerp(y,Math.max(y,h,hill),smoothstep(z,skirt,skirt+15));
    y=lerp(y,rise,smoothstep(inland,3,17));
  }
  const fade=Math.max(smoothstep(u,52,77),smoothstep(-u,44,54),smoothstep(z,76,88),smoothstep(-z,7,14));
  return lerp(y,h,fade);
}

// One description for rendering, contact tests and keeping trees outside buildings.
export const buildings=[
  // u, z, width, depth, floors, finish
  [survey.station[0],survey.station[1]+6.08,12.6,5.72,2,'station'],
  [-17.62,23.95,5.01,3.62,1,'shed'],[-13.7,28.08,6.51,4.05,1,'shed'],
  [24.85,10.77,5.4,6.32,1,'shed'],[31.1,11.26,5.7,6.34,1,'shed'],
  ...[ -4,2.7,9.1,16,22.5,29,35.7,42.3,49].map((x,i)=>
    [x,24.55+1.06*Math.sin(i*1.85),5.45+.6*Math.sin(i*4),6.9,1+(i%3===0?1:0),i%3===0?'tile':'tin']),
  ...[1.2,8.8,16.4,24.2,31,38,45.1].map((x,i)=>
    [x,35.75+.62*Math.cos(i),5.9,6.36,2+(i%4===0?1:0),i%3===2?'tin':'tile'])
];
export const loads=[
  [37.42,8.4,2.9,1.22,'baskets'],[41.65,8.48,2.62,1.39,'nets'],
  [46.12,9.24,2.94,1.6,'baskets'],[45.3,13.82,5.82,2.17,'truck'],
  [38,13.67,2.56,1.47,'nets'],[-11.78,16.49,2.08,4.52,'van']
];
export const walls=[];
for(let i=1;i<rim.length;i++){
  const [x,z]=rim[i-1],[a,b]=rim[i];
  if((x>=-10.6&&a<=7.2)||x===35||x>=52)continue;
  const length=Math.hypot(a-x,b-z),angle=Math.atan2(z-b,a-x);
  walls.push({x,z,a,b,length,angle});
}
export function shoreFixtures(add){
  for(const [u,z,w,d] of buildings)add(u,-z,w,d,'houseFront');
  for(const [u,z,w,d] of loads)add(u,-z,w,d,'cargo');
  for(const {x,z,a,b,length,angle} of walls)
    add((x+a)/2,-(z+b)/2-.19,length,.35,'rail').yaw+=angle;
}
