import {DataTexture,LinearFilter,RedFormat,MathUtils,Vector2} from 'three';
import {beaches,port} from './island.js';
import {muiNgoc} from './harbors.js';
import {seaHeight} from '../vangia/atmosphere.js';

// A moving 1-unit sample window of the actual game floor. No second shoreline spline.
export function shoreField(land){
  const n=192,bytes=new Uint8Array(n*n);
  const texture=new DataTexture(bytes,n,n,RedFormat);
  texture.magFilter=texture.minFilter=LinearFilter;
  const origin=new Vector2(Infinity,Infinity);
  const spacing={value:1};
  function update(p){
    // Cover the entire flight on the same texture. Only Bến Hèn looks far west.
    const step=p.aerial?2:1;
    const center=p.aerial?p.flightSite??p:p;
    const x=center.x-(p.aerial&&center.id===hen.id?35:0),z=center.z;
    if(spacing.value===step&&Math.abs(x-origin.x-96*step)<40&&Math.abs(z-origin.y-96*step)<40)return;
    spacing.value=step;
    origin.set(Math.floor(x)-96*step,Math.floor(z)-96*step);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      bytes[i+j*n]=MathUtils.clamp(Math.round((land.node(origin.x+i*step,origin.y+j*step)+6)*25),0,255);
    }
    texture.needsUpdate=true;
  }
  return {uniforms:{bottomMap:{value:texture},bottomOrigin:{value:origin},bottomSpacing:spacing},update,dispose:()=>texture.dispose()};
}
// More closely spaced lines of breaking water on the shallow Bến Hèn bank.
// Keep wavelength and fade in lockstep for the shader, bathers and hulls.
const hen=beaches.find(s=>s.id==='bai-ben-hen');
const frequency=4.86;
export function henWeight(x,z){
  return 1-MathUtils.smoothstep(Math.hypot(x-hen.x,z-hen.z),66,103);
}
export function harborWeight(x,z){
  const d=Math.min(Math.hypot(x-port.x,z-port.z),Math.hypot(x-muiNgoc.x,z-muiNgoc.z));
  return 1-MathUtils.smoothstep(d,56,173);
}
// The run-up and the receding wet line use the same phase on sand and water.
export const breakGLSL=`
float harborWeight(vec2 pt){
  return 1.-smoothstep(56.,173.,min(distance(pt,vec2(${port.x},${port.z})),
    distance(pt,vec2(${muiNgoc.x},${muiNgoc.z}))));
}
float henWeight(vec2 pt){
  return 1.-smoothstep(66.,103.,distance(pt,vec2(${hen.x},${hen.z})));
}
float setPhase(vec2 pt,float depth,float time){
  float b=henWeight(pt);
  float bend=.74*sin(dot(pt,vec2(.151,.073))+time*.37)+.35*sin(pt.y*.45-time*.54);
  return mix(2.34,${frequency},b)*depth+time*1.49+bend*(1.-.39*b);
}
float crest(float phase){
  float w=.5+.5*cos(phase-.35*(1.-cos(phase)));
  return w*w*w;
}
float runUp(vec2 pt,float time){
  float a=setPhase(pt,0.,time)-.38;
  return (.29*pow(.5+.5*cos(a),2.)-.074+.044*sin(a*1.83+pt.x*.31))*(1.-.81*harborWeight(pt));
}
float amplitude(vec2 pt,float time){
  return .36+.085*sin(time*.42+pt.x*.063-pt.y*.076);
}
`;
export const surfGLSL=`
${breakGLSL}
uniform sampler2D bottomMap;
uniform vec2 bottomOrigin;
uniform float bottomSpacing;
float seaFloor(vec2 world){
  vec2 t=((world-bottomOrigin)/bottomSpacing+.5)/192.;
  vec2 edge=min(t,1.-t);
  float inside=smoothstep(.0,.1,min(edge.x,edge.y));
  return -6.+texture2D(bottomMap,t).r*10.2*inside;
}
float shoal(vec2 pt,float depth){
  float b=henWeight(pt);
  return smoothstep(-.27,.36,depth)*(1.-smoothstep(2.4+1.4*b,4.85+.91*b,depth));
}
float breaker(vec2 pt,float depth,float time){
  float phase=setPhase(pt,depth,time);
  float rise=shoal(pt,depth)*amplitude(pt,time)*(crest(phase)-.22)*(1.-.81*harborWeight(pt));
  return mix(runUp(pt,time),rise,smoothstep(.04,.52,depth));
}
`;
export function swell(x,z,p,land){
  const t=p.seconds,base=seaHeight(x,z,t);
  if(!land)return base;
  const depth=p.clock.tide-land.height(x,z);
  return base+breaker(x,z,depth,t);
}
export function breaker(x,z,depth,t){
  const b=henWeight(x,z);
  const a=t*1.49+(.74*Math.sin(x*.151+z*.073+t*.37)+.35*Math.sin(z*.45-t*.54))*(1-.39*b);
  const phase=MathUtils.lerp(2.34,frequency,b)*depth+a;
  const crest=(.5+.5*Math.cos(phase-.35*(1-Math.cos(phase))))**3;
  const amp=.36+.085*Math.sin(t*.42+x*.063-z*.076);
  const shoal=MathUtils.smoothstep(depth,-.27,.36)*(1-MathUtils.smoothstep(depth,2.4+1.4*b,4.85+.91*b));
  const run=.29*(.5+.5*Math.cos(a-.38))**2-.074+.044*Math.sin((a-.38)*1.83+x*.31);
  return MathUtils.lerp(run,shoal*amp*(crest-.22),MathUtils.smoothstep(depth,.04,.52))*(1-.81*harborWeight(x,z));
}
