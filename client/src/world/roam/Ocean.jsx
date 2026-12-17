import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BackSide,Color,DoubleSide,Object3D,Vector4} from 'three';
import {atmosphereGLSL,PORT_LIGHT,skyFragment,skyVertex} from '../vangia/atmosphere';
import {tidalMirror} from './reflection';
import {weather} from '../vangia/weather';
import {Weather} from '../vangia/Weather.jsx';
import {shoreField,surfGLSL} from './surf';
import {Fish} from './Fish';
const wake=`
uniform vec4 wakes[24];
vec3 rippleField(vec2 x){
  vec3 field=vec3(0.);
  if(distance(cameraPosition.xz,x)>60.)return field;
  for(int i=0;i<24;i++){
    vec4 source=wakes[i];
    float age=seconds-source.z;
    if(age<0.||age>5.2||source.w<=0.)continue;
    float r=length(x-source.xy);
    float a=source.w*exp(-age*.55);
    float delta=r-(.26+age*(1.18+1.8*source.w));
    float ridge=exp(-abs(delta)*1.76)*a;
    field.x+=ridge*.119*cos(delta*3.7);
    field.y=max(field.y,ridge+.56*a*exp(-r*1.38));
    field.z+=ridge*sin(delta*3.7);
  }
  return field;
}
`;
const vertex=`
uniform float seconds,tide;
${surfGLSL}
${wake}
varying vec3 pos;
void main(){
  vec3 v=position;
  v.xy*=.105+.895*pow(abs(v.xy)/485.,vec2(2.1));
  pos=(modelMatrix*vec4(v,1.)).xyz;
  float k=1.-smoothstep(20.,110.,distance(cameraPosition.xz,pos.xz));
  pos.y+=k*(.064*sin(dot(pos.xz,vec2(.38,.62))-seconds*2.67)+.032*sin(dot(pos.xz,vec2(-.92,.38))-seconds*3.12));
  float depth=tide-seaFloor(pos.xz);
  pos.y+=shoal(depth)*(.32*crest(setPhase(pos.xz,depth,seconds))-.084);
  pos.y+=rippleField(pos.xz).x;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const fragment=`
varying vec3 pos;
uniform float tide,below,mirrorWeight;
uniform vec4 guests[5];
uniform int guestCount;
uniform sampler2D mirrorMap;
uniform mat4 mirrorMatrix;
${atmosphereGLSL}
${surfGLSL}
${wake}
void main(){
  vec2 uv=pos.xz;
  float depth=tide-seaFloor(uv);
  float actual=depth+pos.y-tide;
  float surf=shoal(depth);
  float phase=setPhase(uv,depth,seconds);
  vec3 view=normalize(cameraPosition-pos);
  float d=distance(pos,cameraPosition);
  vec2 n=texture2D(grain,uv*.061+seconds*vec2(.014,-.022)).rg-.5;
  n+=.53*(texture2D(grain,uv.yx*.153+seconds*.033).gr-.5);
  vec3 wake=rippleField(uv);
  if(d<42.&&guestCount>0){
    for(int i=0;i<5;i++){
      if(i>=guestCount)break;
      vec4 g=guests[i];
      vec2 offset=uv-g.xy;
      float rad=length(offset);
      float strength=(1.-smoothstep(.16,g.w,rad))*g.z;
      float ring=sin(15.*rad-6.4*seconds+float(i));
      n+=strength*ring*offset;
      wake.y+=strength*(.66+.45*ring);
    }
  }
  n+=wake.z*vec2(.27,-.32);
  vec2 slope=vec2(seaFloor(uv+vec2(.64,0.)),seaFloor(uv+vec2(0.,.64)))-seaFloor(uv);
  n+=surf*clamp(slope*3.8,vec2(-1.),vec2(1.))*sin(phase)*.65;
  vec3 norm=normalize(vec3(.49*n.x,1.,.49*n.y));
  vec3 r=reflect(-view,norm);
  float f=pow(1.-clamp(dot(view,norm),0.,1.),4.);
  float glint=pow(max(0.,dot(r,sunDir)),265.);
  vec3 c=mix(deep*vec3(.62,1.68,1.48),skyLight(r),.075+.69*f);
  vec3 shallow=mix(vec3(.12,.53,.46),vec3(.018,.298,.33),smoothstep(.15,3.6,depth));
  c=mix(c,shallow*(1.-.87*night)*(1.-.49*cloudCover),.73*(1.-smoothstep(2.,5.6,depth))*(1.-f));
  if(mirrorWeight>.01&&below<.5){
    vec4 ref=mirrorMatrix*vec4(pos.x,tide,pos.z,1.);
    vec2 coord=ref.xy/max(.001,ref.w)+n*vec2(.069,.14)*(1.+rainfall*.37);
    vec2 edge=min(coord,1.-coord);
    float border=smoothstep(.0,.055,min(edge.x,edge.y));
    vec3 reflected=texture2D(mirrorMap,clamp(coord,.001,.999)).rgb;
    float film=.24+.52*f;
    c=mix(c,reflected,mirrorWeight*border*film*(1.-smoothstep(84.,196.,d)));
  }
  c+=glow*glint*(1.-cloudCover)*(3.1-night*2.);
  c=mix(c,horizon,smoothstep(65.,319.,d));
  float lace=texture2D(grain,uv*.38+seconds*.034).b;
  float speckle=texture2D(grain,uv*.14-seconds*.077).a;
  float foam=smoothstep(.054,.7,wake.y*(.38+1.75*lace)*speckle)*.84;
  float bubbles=texture2D(grain,uv*.89+seconds*vec2(.08,-.13)).r;
  float broken=smoothstep(.35,.93,crest(phase+.72*(lace-.5))+.49*(speckle-.45))*surf;
  float fringe=1.-smoothstep(.035,.34,abs(actual+.19*(lace-.5)));
  float streaks=smoothstep(.31,.77,.6*lace+.39*bubbles+.21*speckle);
  foam=max(foam,max(fringe,broken)*(.22+.75*streaks));
  c=mix(c,vec3(.83,1.,.98)*(1.-.68*night),foam);
  if(below>.5)c=mix(vec3(.31,.83,.71)*(1.+n.x),vec3(.00972,.09531,.12214),smoothstep(0.,16.,d))*(1.-.68*night);
  gl_FragColor=vec4(c,below>.5?1.:mix(.22+.45*f,.99,max(foam,smoothstep(.1,3.7,actual))));
  if(below<.5){
    #include <tonemapping_fragment>
  }
  #include <colorspace_fragment>
}`;
const palettes=['horizon','zenith','sea','glow','fill','bounce','key'].map(k=>
  ['night','day','sunset'].map(t=>new Color(PORT_LIGHT[t][k])));
export function Ocean({p,u,quality,land}){
  const mirror=useMemo(()=>tidalMirror(quality),[quality]);
  useLayoutEffect(()=>()=>mirror.dispose(),[mirror]);
  const shore=useMemo(()=>shoreField(land),[land]);
  useLayoutEffect(()=>()=>shore.dispose(),[shore]);
  const fields=useMemo(()=>({ ...u,...shore.uniforms,...mirror.uniforms,
    guestCount:{value:0},guests:{value:Array.from({length:5},()=>new Vector4())},
    wakes:{value:Array.from({length:24},()=>new Vector4(0,0,0,0))}}),[u,mirror,shore]);
  const sun=useRef(),sky=useRef(),water=useRef(),fill=useRef(),rain=useRef();
  const target=useMemo(()=>new Object3D(),[]);
  const haze=useMemo(()=>new Color('#195767'),[]);
  useFrame(({camera,scene})=>{
    shore.update(p);
    const {day,dusk,tide,phase}=p.clock;
    const below=camera.position.y<tide-.06;
    fields.guestCount.value=p.bathers?.length??0;
    p.bathers?.forEach((g,i)=>fields.guests.value[i].set(g.x,g.z,.32+.6*g.speed,g.swim?1.41:.81));
    p.wakes.forEach((w,i)=>fields.wakes.value[i].set(w.x,w.z,w.time,w.strength));
    u.seconds.value=p.seconds;u.night.value=1-day;u.dusk.value=dusk;
    u.below.value=Number(below);u.tide.value=tide;
    u.sunDir.value.set(Math.cos(phase)*(day*2-1),.058+Math.abs(Math.sin(phase)),-.34).normalize();
    const colors=[u.horizon.value,u.zenith.value,u.deep.value,u.glow.value,fill.current.color,fill.current.groundColor,sun.current.color];
    colors.forEach((v,i)=>v.copy(palettes[i][0]).lerp(palettes[i][1],day).lerp(palettes[i][2],dusk));
    fill.current.intensity=.7+.8*day;
    target.position.set(Math.round(p.x),Math.round(camera.position.y),Math.round(p.z));
    sun.current.position.copy(target.position).addScaledVector(u.sunDir.value,94);
    sun.current.intensity=(.69+day*2.65)*(1-weather.cloud*.81);
    water.current.position.set(p.x,tide,p.z);
    sky.current.visible=!below;rain.current.visible=!below&&!p.room?.inside&&!p.room?.porch;
    const color=below?haze:u.horizon.value;
    scene.background.copy(color);
    if(below)scene.background.multiplyScalar(.32+.68*day);
    scene.fog.color.copy(scene.background);
    scene.fog.near=below?.9:41;
    scene.fog.far=below?18:314-weather.cloud*173;
  });
  return <>
    <color attach="background" args={['#accce1']}/><fog attach="fog" args={['#accce1',45,300]}/>
    <group ref={rain}><Weather quality={quality} uniforms={u}/></group>
    <hemisphereLight ref={fill}/>
    <primitive object={target}/>
    <directionalLight ref={sun} target={target} castShadow={quality!=='low'} shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-camera-left={-21} shadow-camera-right={21} shadow-camera-top={21} shadow-camera-bottom={-21}
      shadow-camera-far={170} shadow-normalBias={.033} shadow-bias={-.00014}/>
    <mesh ref={sky} frustumCulled={false} renderOrder={3}>
      <sphereGeometry args={[1,24,16]}/>
      <shaderMaterial uniforms={u} vertexShader={skyVertex} fragmentShader={skyFragment} side={BackSide} depthWrite={false}/>
    </mesh>
    <mesh ref={water} onBeforeRender={(gl,scene,camera)=>mirror.draw(gl,scene,camera,water.current,p)} rotation-x={-Math.PI/2} name="TidalSurface">
      <planeGeometry args={[970,970,260,260]}/>
      <shaderMaterial uniforms={fields} vertexShader={vertex} fragmentShader={fragment} side={DoubleSide} transparent depthWrite={false} forceSinglePass/>
    </mesh>
    <Fish {...{p,land,quality}}/>
  </>;
}
