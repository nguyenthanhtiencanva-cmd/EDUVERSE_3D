import {MathUtils} from 'three';
import observations from '../../education/east-coast-observations.json' with {type:'json'};
import {shoreline} from './shoreline.js';

const {lerp,clamp,smoothstep}=MathUtils;
const widths=observations.relativeWidths;
export function dongApron(u){
  const f=clamp((u+42)/191,0,1)*(widths.length-1);
  const i=Math.min(widths.length-2,Math.floor(f));
  return 14.2*lerp(widths[i],widths[i+1],smoothstep(f-i,0,1));
}
export function wallInset(u){
  return 6.3+1.5*Math.cos((u+76)*.16)+.42*Math.sin(u*.31);
}
export function dongRelief(site,metres){
  const shore=shoreline(site,metres,-127,170,-33,67);
  function level(u,v,d,base){
    if(u<=-127||u>=170||v< -68||v>88)return base;
    const x=shore(u)-v;
    const blend=smoothstep(u,-127,-102)*(1-smoothstep(u,147,170))*
      (1-smoothstep(Math.abs(x),24,39))*(1-smoothstep(Math.abs(x-d),2,7));
    if(!blend)return base;
    // Positive inland. A low swash berm grades into a shallow hollow under the trees.
    const t=Math.max(0,x/dongApron(u));
    const crest=2.19+.11*Math.sin(u*.092);
    const ridge=crest*Math.min(1,t*(.72+.28*smoothstep(t,0,.83)))+
      .34*Math.exp(-(((t-1.12)*5)**2))+.085*Math.sin(x*.78+u*.3)*smoothstep(t,.36,1);
    const shorebreak=Math.max(-6,.315*x+.13*Math.sin(x*.74+u*.14)*smoothstep(-x,1,4));
    const headland=1-smoothstep(u,-55,-41);
    const wall=wallInset(u);
    const rubble=.22*x+.13*Math.sin(u*1.6+.78*x)+.11*Math.cos(x*.73-u);
    const bluff=1.84+(3.84+.73*Math.sin(u*.25))*smoothstep(x-wall,1,9)+.26*Math.sin(u*.56);
    const stones=lerp(rubble,bluff,smoothstep(x-wall,-1.5,1));
    // Shallow tongue of stone at the end of the wall, just below the breakers.
    const toe=1-smoothstep(Math.abs(u+56+.15*x),.7,4.3);
    const bed=lerp(shorebreak,Math.max(shorebreak,x*.067-.04),toe*(1-smoothstep(-x,12,17)));
    return lerp(base,x<0?bed:lerp(ridge,stones,headland),blend);
  }
  return {shore,level};
}

// Local station coordinates: u along the façade toward the keeper's house,
// v out of the front door towards the road. Widths come from relative image spans.
const diameter=9*.84;
const centre=diameter*observations.houseCentre;
const half=diameter*observations.houseSpan/2;
export const courtTrees=[[4.86,.42],[6.42,.36],[10.36,.28],[19.25,.34],[22.34,.44]];
export const keeper={centre,half,left:centre-half,right:centre+half,front:1.65,back:-4.35,
  tile:observations.tileRGB,deck:5.65};
export function stationAt(light){
  const steps=16,base=8.08,rise=.17,run=.265;
  return {x:light.x+7.45,z:light.z-centre-3.65,h:base+steps*rise,
    base,rise,steps,run,start:-keeper.deck-steps*run,width:2.12,offset:centre};
}
export function stationGround(t,dx,dz,y,road,depth){
  const u=dz,v=-dx;
  const rim=Math.min(Math.hypot(u,v)-5.08,
    Math.max(-u,u-keeper.right-.74,v-keeper.deck,-v-5.1));
  // Preserve the motor road. Raise a compact, steep vegetated shoulder below the deck.
  const edge=road?smoothstep(road.d-road.width,.2,1.23):1;
  const hill=lerp(y,t.h,edge*smoothstep(depth,0,1.26)*(1-smoothstep(rim,.32,8.7)));
  const ramp=clamp((dx-t.start)/t.run,0,t.steps)*t.rise+t.base;
  const side=Math.max(Math.abs(dz-t.offset)-t.width*.5,t.start-dx-1.35,dx+keeper.deck);
  const bed=lerp(t.base,ramp-.31,smoothstep(dx-t.start,-.7,.12));
  return lerp(bed,hill,smoothstep(side,0,1.35));
}
export function flash(seconds){
  const phase=((seconds%10)+10)%10;
  return phase<3?1-smoothstep(Math.abs(phase%1-.24),.11,.23):0;
}
