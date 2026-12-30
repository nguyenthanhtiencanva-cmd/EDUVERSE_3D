import {MathUtils} from 'three';
import survey from '../../education/mui-ngoc-profile.json' with {type:'json'};
const {lerp,smoothstep}=MathUtils;

// The two supplied 2880 x 1800 views share a 176 px / 20 m scale. Anchor the
// quay edge at (1050,1050), four scene metres inland of the existing ferry origin.
// The island uses compressed distances between sites. Use human scale within this site.
export function fromPlan(x,y){return [(1050-y)/8.8,(x-1015)/8.8];}
const profile=survey.profile.map(([u,z])=>[u,z+4]);
export const rim=[
  [-121,93],[-99,78],...[[1607,1795],[1441,1628],[1310,1500],[1210,1351],[1142,1236]].map(p=>fromPlan(...p)),
  [-10.6,10.98],[-7.2,4],[7.2,4],profile[7],profile[8],[35,3.14],[48,4.14],
  ...[[1056,503],[1082,368],[1114,246]].map(p=>fromPlan(...p)),[108,16],[128,27],
];
// The north-east and south-east arms meet beside the broad tree at the entrance.
export const street=[[2464,1780],[2370,1712],[2070,1501],[1810,1296],[1655,1160],
  [1494,1010],[1456,956],[1455,898],[1495,815],[1620,650],[1776,411],[1910,228],[1933,192]].map(p=>fromPlan(...p));
export function streetAt(u){
  for(let i=1;i<street.length;i++){
    const [a,b]=street[i-1],[c,d]=street[i];
    if(u<=c)return lerp(b,d,Math.max(0,(u-a)/(c-a)));
  }
  return street.at(-1)[1];
}
export function face(u){
  for(let i=1;i<rim.length;i++){
    const [a,b]=rim[i-1],[c,d]=rim[i];
    if(u<=c)return lerp(b,d,Math.max(0,(u-a)/(c-a)));
  }
  return rim.at(-1)[1];
}
export const yardY=1.645;
export const pavingY=yardY-.011;
// Road width is measured perpendicular to the road rather than along the east axis.
export const roadScale=u=>Math.hypot(1,streetAt(u+.5)-streetAt(u-.5));
export function forecourtFloor(u,z){
  if(u<street[0][0]||u>street.at(-1)[0]||z<face(u))return;
  const offset=(z-streetAt(u))/roadScale(u);
  if(Math.abs(offset)<=3.72)return yardY+.016;
  if(Math.abs(offset)<=4.84)return yardY+.002;
  if(u>=-84&&u<=92&&offset<0)return pavingY;
}
// Use one cross-section for the concrete slab, footsteps and the terrain cut.
export function slipHeight(u,z){
  return pavingY-.001+(z-face(u)-1.45)*2.56/5.3;
}
export function mainlandBed(u,z,h){
  const inland=z-face(u);
  const shoal=.34*smoothstep(-u,8,39)+.18*smoothstep(u,55,79);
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
  if(z>23){
    // Keep the whole yard and the two rows of street frontage on the same terrace.
    const uphill=z-streetAt(u);
    const ridge=6+15*Math.exp(-(((u-18)/54)**2+((z-130)/55)**2))+
      2*Math.cos(.084*u+.052*z)+1.3*Math.sin(.132*u-.084*z);
    y=lerp(y,Math.max(y,h,ridge),smoothstep(uphill,24,49));
  }
  const fade=Math.max(smoothstep(u,103,129),smoothstep(-u,86,121),smoothstep(z,202,246),smoothstep(-z,8,16));
  return lerp(y,h,fade);
}

// One description for rendering, contact tests and keeping trees outside buildings.
// Dimensions, heights and rotations below are estimates. The pale green shelter
// and the separate service roof are on the south side of the passenger forecourt.
export const shelter={u:-23.4,z:32.15,yaw:.77};
export const buildings=[
  // North, east, frontage, depth, storeys, roof, yaw (about local Y).
  [51,20.9,12.6,7.8,2,'station',.43],
  [40.7,24.9,8.6,9.6,1,'tin',.53],[36.1,33.8,7.4,8,1,'tin',.53],
  [52.8,34.2,9.3,9,2,'flat',-.6],[46,43.41,8.8,8.8,1,'green',-.6],
  [38,50,8.9,9.8,1,'tin',-.6],[57.3,49,8.1,9.7,2,'tile',-.6],
  [65.7,29.4,11.3,14,1,'tin',.35],[73.8,19.4,8.6,9.6,1,'tin',.21],
  [71.7,44.1,9,12,1,'green',-.53],[66.2,56.54,9.9,8.76,2,'tile',-.58],
  [83.6,32.1,9.1,14,2,'flat',.41],[84,49.3,11,13.4,1,'tin',-.56],
  [82,62.45,11.9,10.2,1,'tin',-.57],[95,71.22,9.6,10.77,2,'green',-.56],
  // Narrow lots parallel to the bent road. The outer row faces the sea.
  ...[15,23,31,39,47,55,63,71,79,87,95].map((u,i)=>
    [u,streetAt(u)+14.3+(i%3)*.89,8.52,11+(i%3),[2,3,2,1][i%4],['tin','flat','green','tile','tile'][i%5],-.56]),
  ...[60,69,78,87,96].map((u,i)=>[u,streetAt(u)-13.1,9.37,9.52,1+i%2,i%2?'tin':'tile',2.55]),
  ...[5,-2,-9,-16,-29,-36,-43,-51,-58,-65,-72].map((u,i)=>
    [u,streetAt(u)+16.82+1.3*Math.sin(i*1.7),7.75+.47*Math.cos(i),10.43+Math.sin(i*4),1+(i%3===0?1:0),['flat','tin','tin','tile','green'][i%5],u< -31?.93:.78]),
  [-34.9,39.47,8.76,10.8,1,'tin',.77],[-43.2,47.2,10,10.7,1,'tin',.77],
  [-49.3,57.5,8.2,10.2,1,'tin',.77],[-56.1,63.65,12.3,5.35,1,'green',-.68],
  [-30.2,67.5,16.8,5.8,1,'tin',-.74],[-36.46,74.3,16.6,5,1,'green',-.74],
];
export const parking=[
  [32.7,12.3,-.52,3],[21.7,14.4,-.69,0],[27.3,25.6,-.42,2],[24.7,29.6,-.48,1],
  [10.4,10.3,0,1],[-5.74,15.9,-.42,0],[-8.52,17.4,-.42,1],[-11.3,18.76,-.42,2],
  [-14.1,20.1,-.42,3],[-18.9,22.44,-.42,0],[-10.65,38.1,-.72,2],[-8.2,55.74,.61,0],
];
// Large shade trees around the yard, at the bend and on the southern sea wall.
export const groves=[
  [57,13,1.16],[66,19,1.6],[58,38.23,1.17],[78.18,24.6,1.05],
  [41.13,15.7,1.39],[35.47,16.56,1.07],[28,35,1.37],[24,38,1.82],[19.81,35.63,1.65],
  [16.88,40.34,1.75],[14.4,35.08,1.38],[12.9,42.02,1.42],[23,42.6,1.26],
  [-10.5,12.94,1.11],[-14.53,15.04,1.16],[-18.65,17.7,1.09],
  [-22.3,96.6,1.44],[-23.8,100.4,1.56],[-26,97.6,1.23],[-49,129.1,1.01],
  [-30.2,82.4,1.69],[-36,83,1.57],[-40,87.5,1.5],[-42,92.2,1.48],
  [-53.87,52.04,1.28],[-61,54.42,1.51],[-68,62,1.47],[-73,71,1.62],[-74,79,1.26],
];
export function overLot(u,z,[x,b,w,d,,,yaw=0],gap=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return Math.abs((u-x)*c-(z-b)*s)<w/2+gap&&Math.abs((u-x)*s+(z-b)*c)<d/2+gap;
}
export const loads=[
  [37.42,8.4,2.9,1.22,'baskets'],[41.65,8.48,2.62,1.39,'nets'],
  [46.12,9.24,2.94,1.6,'baskets'],[45.3,13.82,5.82,2.17,'truck'],
  [38,13.67,2.56,1.47,'nets']
];
export const dividers=[[[5,49],[-11,65]],[[-11,65],[-17,71]],[[-24,78],[-30,84]]];
export const forecourtWalks=[
  [4,11,6,40],[7.6,40.5,6.3,17.5],[-2.5,18.6,-15.6,28.1],[12.5,25.6,30.8,18.2],
];
export const walls=[];
for(let i=1;i<rim.length;i++){
  const [x,z]=rim[i-1],[a,b]=rim[i];
  if((x>=-10.6&&a<=7.2)||x===35||x>=92||a<=-84)continue;
  const length=Math.hypot(a-x,b-z),angle=Math.atan2(z-b,a-x);
  walls.push({x,z,a,b,length,angle});
}
export function shoreFixtures(add){
  for(const [u,z,w,d,,,yaw] of buildings)add(u,-z,w,d,'houseFront').yaw+=yaw;
  add(shelter.u,-shelter.z,10.38,4.23,'waitingRoom').yaw+=shelter.yaw;
  for(const [u,z,yaw] of parking)add(u,-z,1.95,4.61,'parked').yaw+=yaw;
  for(const [u,z,k] of groves)add(u,-z,k*.56,k*.56,'tree');
  for(const [u,z,w,d] of loads)add(u,-z,w,d,'cargo');
  for(const [[a,b],[c,d]] of dividers)
    add((a+c)/2,-(b+d)/2,Math.hypot(c-a,d-b),.25,'rail').yaw+=Math.atan2(b-d,c-a);
  for(const {x,z,a,b,length,angle} of walls)
    add((x+a)/2,-(z+b)/2-.19,length,.35,'rail').yaw+=angle;
}
