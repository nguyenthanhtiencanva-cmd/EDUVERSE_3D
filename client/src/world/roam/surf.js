import {DataTexture,LinearFilter,RedFormat,MathUtils,Vector2} from 'three';
import {seaHeight} from '../vangia/atmosphere.js';

// A moving 1-unit sample window of the actual game floor. No second shoreline spline.
export function shoreField(land){
  const n=192,bytes=new Uint8Array(n*n);
  const texture=new DataTexture(bytes,n,n,RedFormat);
  texture.magFilter=texture.minFilter=LinearFilter;
  const origin=new Vector2(Infinity,Infinity);
  function update(p){
    if(Math.abs(p.x-origin.x-96)<40&&Math.abs(p.z-origin.y-96)<40)return;
    origin.set(Math.floor(p.x)-96,Math.floor(p.z)-96);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      bytes[i+j*n]=MathUtils.clamp(Math.round((land.node(origin.x+i,origin.y+j)+6)*25),0,255);
    }
    texture.needsUpdate=true;
  }
  return {uniforms:{bottomMap:{value:texture},bottomOrigin:{value:origin}},update,dispose:()=>texture.dispose()};
}
export const surfGLSL=`
uniform sampler2D bottomMap;
uniform vec2 bottomOrigin;
float seaFloor(vec2 world){
  vec2 t=(world-bottomOrigin+.5)/192.;
  vec2 edge=min(t,1.-t);
  float inside=smoothstep(.0,.1,min(edge.x,edge.y));
  return -6.+texture2D(bottomMap,t).r*10.2*inside;
}
float setPhase(vec2 pt,float depth,float time){
  return 1.86*depth+time*1.51+.56*sin(dot(pt,vec2(.151,.073))+time*.37)+.24*sin(pt.y*.45-time*.54);
}
float shoal(float depth){
  return smoothstep(-.27,.36,depth)*(1.-smoothstep(2.4,4.85,depth));
}
float crest(float phase){
  float w=.5+.5*cos(phase);
  return w*w*w;
}
`;
export function swell(x,z,p,land){
  const t=p.seconds,base=seaHeight(x,z,t);
  if(!land)return base;
  const depth=p.clock.tide-land.height(x,z);
  const phase=1.86*depth+t*1.51+.56*Math.sin(x*.151+z*.073+t*.37)+.24*Math.sin(z*.45-t*.54);
  const shoal=MathUtils.smoothstep(depth,-.27,.36)*(1-MathUtils.smoothstep(depth,2.4,4.85));
  return base+shoal*(.32*(.5+.5*Math.cos(phase))**3-.084);
}
