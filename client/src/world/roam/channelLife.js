import {muiNgoc} from './harbors.js';
import {ferryPosition} from './harborTrip.js';

// Scenic traffic stays in open water, to either side of both playable routes.
// Independent world-space loops keep boats off the player's wake and reverse route.
const lanes=[
  [.254,-33,21,6,.07], [.327,64,31,8,.09],
  [.436,-29,36,9,.078], [.525,38,34,11,.084],
  [.58,-57,29,12,.12], [.671,-36,28,6,.09], [.752,-43,19,6,.095],
];
export const passingFleet=lanes.map(([t,offset,length,width,rate],i)=>{
  const {x,z,yaw}=ferryPosition(muiNgoc,t,'ferry');
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  return {x:x+offset*cos,z:z-offset*sin,length,width,rate,sin,cos,phase:i*2.37,large:i===1||i===4};
});
export function vesselAt(lane,time){
  const {x,z,length,width,sin,cos,rate,phase}=lane;
  const t=phase+time*rate;
  const f=length*Math.sin(t),s=width*Math.cos(t);
  const a=length*Math.cos(t),b=-width*Math.sin(t);
  return {x:x+f*sin+s*cos,z:z+f*cos-s*sin,yaw:Math.atan2(a*sin+b*cos,a*cos-b*sin)};
}
