import {Vector3,Vector4} from 'three';
import {swell} from './surf.js';

const capacity=16;
export function sandTrail(){
  const marks=Array.from({length:capacity},()=>new Vector4());
  const contact=[new Vector4(),new Vector4()];
  const heights=new Float32Array(capacity);
  const at=new Vector3(),last=[new Vector3(),new Vector3()];
  let cursor=0,previous=-1;
  function update(p,land){
    const dt=Math.max(0,Math.min(.2,p.seconds-previous));
    previous=p.seconds;
    if(dt===0)return;
    marks.forEach((m,i)=>{
      if(!m.w)return;
      const covered=p.clock.tide+swell(m.x,m.y,p,land)>heights[i];
      const remaining=Math.max(0,Math.abs(m.w)-dt*(covered?2.7:.05));
      m.w=Math.sign(m.w)*remaining;
    });
    contact.forEach(c=>c.w=0);
    if(!p.bareFeet)return;
    p.bareFeet.forEach(({foot},i)=>{
      foot.getWorldPosition(at);
      const h=land.height(at.x,at.z);
      contact[i].set(at.x,at.z,p.facing,Math.max(0,1-Math.max(0,at.y-h-.07)*4.2));
      if(p.speed<.18||at.y-h>.116||h>1.52||h<p.clock.tide-.14||at.distanceTo(last[i])<.54)return;
      last[i].copy(at);
      marks[cursor].set(at.x,at.z,p.facing,i?-1:1);
      heights[cursor]=h;
      cursor=(cursor+1)%capacity;
    });
  }
  return {prints:{value:marks},soles:{value:contact},update};
}

export const sandGLSL=`
uniform vec4 prints[${capacity}],soles[2];
float footMark(vec2 world){
  float imprint=0.;
  for(int j=0;j<2;j++){
    vec4 sole=soles[j];
    vec2 offset=world-sole.xy;
    float s=sin(sole.z),c=cos(sole.z);
    vec2 delta=vec2(c*offset.x-s*offset.y,s*offset.x+c*offset.y-.034);
    imprint+=sole.w*exp(-dot(delta*vec2(87.,32.),delta));
  }
  float aa=clamp(length(fwidth(world))*7.,.08,.45);
  for(int i=0;i<${capacity};i++){
    vec4 stamp=prints[i];
    vec2 d=world-stamp.xy;
    if(stamp.w==0.||dot(d,d)>.054)continue;
    float s=sin(stamp.z),c=cos(stamp.z);
    vec2 foot=vec2((d.x*c-d.y*s)*sign(stamp.w),d.x*s+d.y*c);
    float heel=length((foot+vec2(0.,.027))/vec2(.045,.064));
    float ball=length((foot-vec2(.002,.077))/vec2(.057,.067));
    float arch=length((foot-vec2(.016,.019))/vec2(.026,.06));
    float toes=length((foot-vec2(-.027,.153))/vec2(.019,.023));
    float edge=min(min(heel,ball),min(arch,toes));
    imprint+=abs(stamp.w)*((1.-smoothstep(.75-aa,1.+aa,edge))-.27*(1.-smoothstep(0.,.26,abs(edge-1.2))));
  }
  return clamp(imprint,-.26,1.58);
}
`;
