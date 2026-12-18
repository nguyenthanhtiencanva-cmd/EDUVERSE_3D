import {RepeatWrapping,SRGBColorSpace,TextureLoader} from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {atmosphereGLSL} from '../vangia/atmosphere.js';
import highSky from '../../assets/coast/day.hdr?url';
import smallSky from '../../assets/coast/day-low.hdr?url';
import sand from '../../assets/coast/sand-diff.jpg';
import relief from '../../assets/coast/sand-nor_gl.jpg';
import arm from '../../assets/coast/sand-arm.jpg';
import shore from '../../assets/coast/shore.jpg';

// The procedural beach remains usable while the optional maps stream in.
export function coastUniforms(){
  return Object.fromEntries(['skyAtlas','sandColor','sandSlope','sandArm','coarseSand','skyReady','sandReady','gravelReady']
    .map(k=>[k,{value:k.endsWith('Ready')?0:null}]));
}
export function loadCoast(u,quality){
  const loader=new TextureLoader();
  let live=true,remaining=3;
  const loaded=[];
  function receive(key,texture){
    if(!live){texture.dispose();return;}
    texture.wrapS=RepeatWrapping;
    if(key==='skyAtlas')u.skyReady.value=1;
    else {
      texture.wrapT=RepeatWrapping;
      texture.anisotropy=quality==='low'?1:4;
      if(key==='sandColor'||key==='coarseSand')texture.colorSpace=SRGBColorSpace;
      if(key==='coarseSand')u.gravelReady.value=1;
      else if(--remaining===0)u.sandReady.value=1;
    }
    loaded.push(key);
    u[key].value=texture;
  }
  for(const [key,url] of Object.entries({sandColor:sand,sandSlope:relief,sandArm:arm,coarseSand:shore})){
    if(quality==='low'&&key==='coarseSand')continue;
    loader.load(url,t=>receive(key,t));
  }
  new RGBELoader().load(quality==='high'?highSky:smallSky,t=>receive('skyAtlas',t));
  return ()=>{
    live=false;
    for(const key of loaded){u[key].value.dispose();u[key].value=null;}
    u.skyReady.value=u.sandReady.value=u.gravelReady.value=0;
  };
}

// The reflected sky and the visible sky use identical exposure and cloud directions.
// Limit the recorded sun to the brightness of a cloud. The moving sun is drawn once.
export const coastSky=`
uniform sampler2D skyAtlas;
uniform float skyReady;
vec3 coastalSky(vec3 v){
  float y=clamp(v.y,0.,1.);
  float facing=max(dot(v,sunDir),0.);
  vec3 base=skyLight(v);
  vec2 uv=vec2(.145+atan(v.z,v.x)*.15915494+seconds*.00024,.5+asin(y)*.31830989);
  vec3 hdr=texture2D(skyAtlas,uv).rgb;
  hdr*=min(1.,1.68/max(.001,hdr.g));
  float haze=1.-smoothstep(0.,.061,y);
  float clouds=smoothstep(.35,.93,hdr.r/max(hdr.b,.003));
  vec3 dayColor=hdr*vec3(1.09,1.45,1.77);
  dayColor=mix(dayColor,hdr*vec3(1.83,1.75,1.60),clouds);
  dayColor+=glow*(.14*pow(facing,5.)+.65*pow(facing,108.));
  vec3 afterglow=mix(vec3(.175,.22,.39),vec3(1.43,.57,.19),exp(-7.7*y));
  vec3 sunset=mix(afterglow,vec3(1.4,.68,.49)*(.19+hdr.g),.86*clouds);
  sunset+=glow*(.71+1.34*clouds)*pow(facing,8.);
  vec3 color=mix(dayColor,sunset,dusk);
  color=mix(color,base+hdr.g*vec3(.011,.017,.036),night);
  color=mix(color,horizon,haze*.82);
  color=mix(color,base*(.73+.45*hdr.g),cloudCover*.95);
  return mix(base,color,skyReady);
}
`;
export const islandSky=`
varying vec3 ray;
${atmosphereGLSL}
${coastSky}
void main(){
  vec3 v=normalize(ray);
  vec3 sky=coastalSky(v);
  float sun=max(0.,dot(sunDir,v));
  if(cloudCover>.01||skyReady<.5){
    vec2 p=v.xz/(max(v.y,0.)+.06)*vec2(.081,.12);
    p.x+=seconds*.002;
    float f=.72*texture2D(grain,p).b+.28*texture2D(grain,p*3.7).b;
    vec3 mist=mix(vec3(1.1,1.04,.99),vec3(.26,.31,.38),cloudCover)*(1.-.92*night);
    float density=smoothstep(.44-.21*cloudCover,.72-.16*cloudCover,f)*smoothstep(.0,.17,v.y);
    sky=mix(sky,mist*(.44+f),density*max(1.-skyReady,cloudCover));
  }
  sky+=glow*(1.-cloudCover)*(1.-night)*(9.*smoothstep(.99990,.99996,sun)+1.7*pow(sun,790.));
  if(night>.5){
    vec2 p=v.xz/(max(v.y,0.)+1.)*350.;
    float star=texture2D(grain,(floor(p)+.5)/256.).a;
    sky+=smoothstep(.99,1.,star)*(1.-smoothstep(0.,.32,length(fract(p)-.5)))*smoothstep(.02,.3,v.y)*(1.-cloudCover)*.7;
  }
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
