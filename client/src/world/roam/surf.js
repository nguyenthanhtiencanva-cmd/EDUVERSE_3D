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
// The run-up and the receding wet line use the same phase on sand and water.
export const breakGLSL=`
float setPhase(vec2 pt,float depth,float time){
  return 2.34*depth+time*1.49+.74*sin(dot(pt,vec2(.151,.073))+time*.37)+.35*sin(pt.y*.45-time*.54);
}
float crest(float phase){
  float w=.5+.5*cos(phase-.35*(1.-cos(phase)));
  return w*w*w;
}
float runUp(vec2 pt,float time){
  float a=setPhase(pt,0.,time)-.38;
  return .29*pow(.5+.5*cos(a),2.)-.074+.044*sin(a*1.83+pt.x*.31);
}
float amplitude(vec2 pt,float time){
  return .36+.085*sin(time*.42+pt.x*.063-pt.y*.076);
}
`;
export const surfGLSL=`
${breakGLSL}
uniform sampler2D bottomMap;
uniform vec2 bottomOrigin;
float seaFloor(vec2 world){
  vec2 t=(world-bottomOrigin+.5)/192.;
  vec2 edge=min(t,1.-t);
  float inside=smoothstep(.0,.1,min(edge.x,edge.y));
  return -6.+texture2D(bottomMap,t).r*10.2*inside;
}
float shoal(float depth){
  return smoothstep(-.27,.36,depth)*(1.-smoothstep(2.4,4.85,depth));
}
float breaker(vec2 pt,float depth,float time){
  float phase=setPhase(pt,depth,time);
  float rise=shoal(depth)*amplitude(pt,time)*(crest(phase)-.22);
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
  const a=t*1.49+.74*Math.sin(x*.151+z*.073+t*.37)+.35*Math.sin(z*.45-t*.54);
  const phase=2.34*depth+a;
  const crest=(.5+.5*Math.cos(phase-.35*(1-Math.cos(phase))))**3;
  const amp=.36+.085*Math.sin(t*.42+x*.063-z*.076);
  const shoal=MathUtils.smoothstep(depth,-.27,.36)*(1-MathUtils.smoothstep(depth,2.4,4.85));
  const run=.29*(.5+.5*Math.cos(a-.38))**2-.074+.044*Math.sin((a-.38)*1.83+x*.31);
  return MathUtils.lerp(run,shoal*amp*(crest-.22),MathUtils.smoothstep(depth,.04,.52));
}
