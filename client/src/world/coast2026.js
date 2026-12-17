import grid from '../education/island-shore-2026.json' with {type:'json'};
import {lonLatToWorld,METERS_PER_UNIT} from './geo.js';

// Tâm ô 10 m theo trục Đông / Nam, gốc tại GEO_ORIGIN. Giá trị dương ở đất.
const [x0,z0]=lonLatToWorld(grid.west,grid.north).map(n=>n*METERS_PER_UNIT);
function unpack(code,w,h){
  const bytes=atob(code),values=new Uint8Array(w*h);
  let end=0;
  for(let i=0;i<bytes.length;i+=2){
    const next=end+bytes.charCodeAt(i);
    values.fill(bytes.charCodeAt(i+1),end,next);
    end=next;
  }
  if(end!==values.length)throw Error('Lỗi dữ liệu Sentinel-2');
  return values;
}
const {width:w,height:h,step}=grid;
const shore=unpack(grid.distance,w,h),canopy=unpack(grid.cover,w/4,h/4);
function at(values,width,height,u,v){
  // Mép raster nằm ngoài tâm hàng/cột biên nửa ô. Kẹp tới mẫu gần nhất trong dải này.
  if(u<-.5||v<-.5||u>width-.5||v>height-.5)return NaN;
  u=Math.max(0,Math.min(width-1,u));v=Math.max(0,Math.min(height-1,v));
  const i=Math.min(width-2,Math.floor(u)),j=Math.min(height-2,Math.floor(v));
  const k=i+j*width,x=u-i,z=v-j;
  return (1-z)*(values[k]*(1-x)+values[k+1]*x)+z*(values[k+width]*(1-x)+values[k+width+1]*x);
}
export function shoreDistance(x,z){
  return 2*at(shore,w,h,(x-x0)/step-.5,(z-z0)/step-.5)-100;
}
export function coverAt(x,z){
  return at(canopy,w/4,h/4,(x-x0)/(4*step)-.5,(z-z0)/(4*step)-.5)*.1;
}
// Ranh quan sát ngày chụp, không phải cao độ thủy chuẩn. Giữ DEM sâu trong đất liền.
export function coastalHeight(h,d){
  if(!Number.isFinite(d))return h;
  if(d<=0)return 0;
  const t=Math.min(1,d/65);
  const y=Math.min(Math.max(h,.8),d*.42)*t*t*(3-2*t)+Math.min(2,d*.13)*(1-t*t*(3-2*t));
  return d>=65?Math.max(.8,h):y;
}
