import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BackSide,Color,DoubleSide,Object3D,Vector4} from 'three';
import {atmosphereGLSL,PORT_LIGHT,skyVertex} from '../vangia/atmosphere';
import {islandSky,coastSky} from './coastalLight';
import {tidalMirror} from './reflection';
import {weather} from '../vangia/weather';
import {Weather} from '../vangia/Weather.jsx';
import {Fish} from './Fish';
import {shoreField,surfGLSL} from './surf';
import {finish} from './vanGia';
import {beaches,dist,port} from './island';
import {muiNgoc,colors as harborColors} from './harbors';

const measured=rgb=>new Color(...rgb.map(v=>v/255)).convertSRGBToLinear();
const dawn=measured(harborColors.dawn);
const rgbGLSL=rgb=>measured(rgb).toArray().map(v=>v.toFixed(5)).join(',');
const wake=`
uniform vec4 wakes[24];
// Water coordinates in the moving hull's frame. z and w are velocity, not heading.
uniform vec4 vessel;
uniform float beam;
vec3 bowWave(vec2 uv){
  float speed=length(vessel.zw);
  if(speed<.3)return vec3(0.);
  vec2 local=uv-vessel.xy;
  vec2 dir=vessel.zw/speed;
  float trail=-dot(local,dir);
  float across=abs(dot(local,vec2(dir.y,-dir.x)));
  float bow=trail+beam*2.62;
  if(bow<0.||trail>62.||across>25.)return vec3(0.);
  float power=smoothstep(.3,beam>2.?12.:20.,speed);
  float fade=power*(1.-smoothstep(7.,min(58.,11.+speed*1.7),bow));
  float edge=across-beam*.71-bow*.286;
  float width=.31+.036*bow;
  float ridge=exp(-abs(edge)/width)*smoothstep(.0,1.45,bow);
  float curl=sin(5.*edge-.63*bow+seconds*2.9);
  float stern=trail-2.51*beam;
  float prop=smoothstep(-1.,.6,stern)*(1.-smoothstep(.27,.96,across/(beam+max(0.,stern)*.094)));
  float hollow=exp(-abs(edge+width*1.84)/width);
  return vec3(.19*ridge-.074*hollow+.036*curl*prop,
    ridge*(1.38+.42*curl)+1.41*prop+.32*hollow, .68*curl*(ridge+prop))*fade;
}
vec3 rippleField(vec2 x){
  if(distance(cameraPosition.xz,x)>79.)return vec3(0.);
  vec3 field=bowWave(x);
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
  pos.y+=breaker(pos.xz,depth,seconds);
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
${coastSky}
${surfGLSL}
${wake}
void main(){
  vec2 uv=pos.xz;
  float depth=tide-seaFloor(uv);
  float actual=depth+pos.y-tide;
  float harbor=harborWeight(uv);
  float surf=shoal(uv,depth)*(1.-.88*harbor);
  float benHen=henWeight(uv);
  float dauDong=1.-smoothstep(135.,196.,distance(uv,vec2(${beaches[0].x},${beaches[0].z})));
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
  vec2 shoreDir=slope/max(.02,length(slope));
  float steep=crest(phase+.17)-crest(phase-.17);
  n+=surf*clamp(slope*4.2,vec2(-1.),vec2(1.))*steep*2.8;
  n+=.26*surf*(texture2D(grain,uv*.29+shoreDir*.11*sin(1.2*seconds)).rg-.5);
  // Cross-wind ripples stay visible past the mirror's usable range.
  vec2 capillary=texture2D(grain,uv*vec2(.155,.52)+vec2(.042,-.16)*seconds).rg-.5;
  vec2 chop=texture2D(grain,uv*vec2(.019,.058)-vec2(.006,.022)*seconds).rg-.5;
  n+=.6*capillary+.86*chop;
  n+=.068*vec2(sin(1.36*uv.y+.65*uv.x+seconds*1.74),cos(.85*uv.x-1.4*uv.y+seconds*1.97));
  float high=smoothstep(6.,26.,cameraPosition.y-tide);
  n*=1.-.65*high;
  vec3 norm=normalize(vec3(.6*n.x,1.,.6*n.y));
  vec3 r=reflect(-view,norm);
  float f=pow(1.-clamp(dot(view,norm),0.,1.),4.);
  float glint=pow(max(0.,dot(r,sunDir)),265.);
  float light=(1.-.87*night)*(1.-.57*cloudCover);
  vec3 sea=deep*vec3(.34,.92,1.46)*(.82+.31*chop.x);
  vec3 shallow=mix(vec3(.092,.514,.409),vec3(.004,.228,.235),smoothstep(.1,3.9,depth));
  // Sand in the shore break softens the green water. Keep deep channels blue.
  float suspension=benHen*(1.-smoothstep(3.,6.,depth));
  vec3 mineralTint=mix(vec3(.32,.354,.218),vec3(.051,.20,.173),smoothstep(.12,3.84,depth));
  shallow=mix(shallow,mineralTint*(.94+.21*chop.y),.78*suspension);
  vec3 silt=mix(vec3(.32,.28,.20),vec3(.072,.187,.168),smoothstep(.25,3.62,depth));
  shallow=mix(shallow,silt*(.86+.32*chop.y),.72*dauDong);
  sea=mix(sea,shallow*light,1.-smoothstep(1.85,5.7,depth));
  // Sheltered, suspended sediment near the jetties, leaving Fresnel and hull reflections intact.
  vec3 water=mix(vec3(${rgbGLSL(harborColors.portWater)}),vec3(${rgbGLSL(harborColors.coastWater)}),.55*smoothstep(2.,8.,depth));
  float vanGia=1.-smoothstep(66.,157.,distance(uv,vec2(${port.x},${port.z})));
  water=mix(water,vec3(${new Color(finish.water).toArray().map(n=>n.toFixed(5)).join(',')}),.86*vanGia);
  water=mix(vec3(.179,.156,.108),water*vec3(.83,1.,.85),smoothstep(.03,1.8,depth));
  sea=mix(sea,water*(.78+.42*chop.y)*light,.85*harbor);
  vec3 sky=coastalSky(vec3(r.x,abs(r.y),r.z));
  vec3 c=mix(sea,sky,.038+.32*f);
  if(mirrorWeight>.01&&below<.5){
    vec4 ref=mirrorMatrix*vec4(pos.x,tide,pos.z,1.);
    vec2 coord=ref.xy/max(.001,ref.w)+n*vec2(.069,.14)*(1.+rainfall*.37);
    vec2 edge=min(coord,1.-coord);
    float border=smoothstep(.0,.055,min(edge.x,edge.y));
    vec3 reflected=texture2D(mirrorMap,clamp(coord,.001,.999)).rgb;
    float film=.14+.41*f;
    c=mix(c,reflected,mirrorWeight*border*film*(1.-smoothstep(84.,196.,d)));
  }
  c+=glow*(1.-.62*high*dauDong)*(glint*4.6+.62*pow(max(0.,dot(r,sunDir)),63.))*(1.-cloudCover)*(1.-.92*night);
  vec3 distant=mix(deep*vec3(.72,.96,1.53),horizon,.13+.45*cloudCover+.19*dusk);
  c=mix(c,distant,.81*smoothstep(29.,242.,d)*(1.-.63*harbor));
  c=mix(c,horizon,(.24+.54*cloudCover)*smoothstep(230.,490.,d));
  // Haze and unresolved ripples at aerial viewing distances.
  c=mix(c,vec3(.123,.185,.19)*light+sky*.13,.53*high*(1.-dusk));
  c=mix(c,coastalSky(normalize(vec3(view.x,.001,view.z))),high*smoothstep(116.,335.,d));
  // Slower, greyer water along the west-facing quay at Mũi Ngọc.
  float mainland=1.-smoothstep(123.,206.,distance(uv,vec2(${muiNgoc.x},${muiNgoc.z})));
  float glitter=smoothstep(.42,.61,chop.x*.43+chop.y*.21+.17*n.x+.15);
  vec3 bay=vec3(.086,.145,.131)*(.82+.28*chop.y+.29*glitter)*light;
  c=mix(c,bay,mainland*(.17+.61*high)*(1.-.66*f));
  vec2 flow=uv+shoreDir*(.25*sin(phase)-.15*cos(phase));
  float lace=texture2D(grain,flow*.37+seconds*.036).b;
  float speckle=texture2D(grain,uv*.14-seconds*.077).a;
  float foam=smoothstep(.054,.7,wake.y*(.38+1.75*lace)*speckle)*.84;
  float bubbles=texture2D(grain,flow*.98+seconds*vec2(.08,-.13)).r;
  float curl=phase+1.24*(lace-.5)+.49*(bubbles-.5);
  float broken=smoothstep(.27,.95,crest(curl)+.41*(speckle-.45))*surf;
  float churn=crest(curl-1.14)*surf*smoothstep(.41,.68,lace);
  float fringe=1.-smoothstep(.03,.27,abs(actual+.23*(lace-.5)));
  float filaments=1.-smoothstep(.018,.129,abs(bubbles-.49));
  float streaks=smoothstep(.39,.72,.65*lace+.22*filaments+.29*speckle);
  float froth=texture2D(grain,flow*.67+vec2(.073,-.14)*seconds).b;
  float holes=smoothstep(.34,.63,.57*froth+.43*bubbles);
  foam=max(foam,max(fringe,broken)*(.14+.86*streaks)*(.38+.62*holes)+churn*.47*filaments);
  // A broken line of foam trails each decaying crest, toward deeper water.
  float spent=crest(curl-1.07-.41*speckle)*surf;
  float white=broken*(.64+.53*holes)+spent*streaks*(.23+.82*filaments);
  foam=max(foam,max(benHen,.64*dauDong)*white);
  foam+=.37*(1.-.8*harbor)*fringe*smoothstep(.33,.57,lace);
  c+=vec3(.016,.146,.106)*(1.-.75*benHen)*broken*(1.-night)*(1.-cloudCover);
  float patches=smoothstep(.29,.69,texture2D(grain,uv*.058+seconds*.008).g+.17*(speckle-.5));
  foam*=mix(1.,(.10+.57*patches)*(1.-smoothstep(126.,220.,d)),high);
  vec3 bubblesLit=mix(vec3(.86,.96,.94),vec3(.98,.91,.83),benHen*.63*dusk);
  c=mix(c,bubblesLit*(1.-.86*night-.12*cloudCover),min(foam,1.));
  if(below>.5)c=mix(vec3(.31,.83,.71)*(1.+n.x),vec3(.00972,.09531,.12214),smoothstep(0.,16.,d))*(1.-.68*night);
  // Fade the thin swash over wet sand before the water mesh intersects the beach.
  float edge=smoothstep(.005,.087,actual+.044*(lace-.57)+.028*(bubbles-.48));
  float coverage=mix(.31+.48*f,.994,clamp(max(foam,smoothstep(.08,3.2,actual)),0.,1.));
  coverage=mix(coverage,.98,harbor*.59);
  gl_FragColor=vec4(c,below>.5?1.:coverage*edge*(1.-high*smoothstep(260.,355.,d)));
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
    vessel:{value:new Vector4()},beam:{value:0},
    guestCount:{value:0},guests:{value:Array.from({length:5},()=>new Vector4())},
    wakes:{value:Array.from({length:24},()=>new Vector4(0,0,0,0))}}),[u,mirror,shore]);
  const sun=useRef(),sky=useRef(),water=useRef(),fill=useRef(),rain=useRef();
  const target=useMemo(()=>new Object3D(),[]);
  const haze=useMemo(()=>new Color('#195767'),[]);
  const mist=useMemo(()=>new Color(.374,.426,.48),[]);
  useFrame(({camera,scene})=>{
    shore.update(p);
    const {day,dusk,tide,phase}=p.clock;
    const below=camera.position.y<tide-.06;
    const speed=p.mode==='passenger'?p.speed:0;
    fields.vessel.value.set(p.x,p.z,speed*Math.sin(p.yaw),speed*Math.cos(p.yaw));
    fields.beam.value=p.passage?.kind==='ferry'?2.28:1.15;
    fields.guestCount.value=p.bathers?.length??0;
    p.bathers?.forEach((g,i)=>fields.guests.value[i].set(g.x,g.z,.32+.6*g.speed,g.swim?1.41:.81));
    p.wakes.forEach((w,i)=>fields.wakes.value[i].set(w.x,w.z,w.time,w.strength));
    u.seconds.value=p.seconds;u.night.value=1-day;u.dusk.value=dusk;
    u.below.value=Number(below);u.tide.value=tide;
    u.sunDir.value.set(Math.cos(phase)*(day*2-1),.058+Math.abs(Math.sin(phase)),-.34+.54*dusk).normalize();
    const colors=[u.horizon.value,u.zenith.value,u.deep.value,u.glow.value,fill.current.color,fill.current.groundColor,sun.current.color];
    colors.forEach((v,i)=>v.copy(palettes[i][0]).lerp(palettes[i][1],day).lerp(palettes[i][2],dusk));
    if(p.clock.hour<9){
      const morning=Math.max(0,1-dist(p,muiNgoc)/166)*dusk;
      u.horizon.value.lerp(dawn,.56*morning);
      u.zenith.value.lerp(dawn,.29*morning);
    }
    const islandSun=day*(1-weather.cloud);
    fill.current.intensity=.68+.72*day+.28*day*weather.cloud;
    fill.current.groundColor.lerp(u.glow.value,.19*islandSun);
    u.horizon.value.multiplyScalar(1-.18*islandSun).lerp(mist,day*weather.cloud);
    fill.current.color.lerp(u.glow.value,.32*dusk*day);
    fill.current.intensity+=.19*dusk;
    u.zenith.value.multiplyScalar(1-.12*islandSun);
    // Frame the whole quay in the shadow map while the drone is above Mũi Ngọc.
    // On foot the smaller shadow frustum preserves detail on faces and railings.
    const across=p.aerial&&!p.photoView&&p.flightSite===muiNgoc;
    const shadow=sun.current.shadow.camera,extent=across?106:21;
    if(shadow.right!==extent){
      Object.assign(shadow,{left:-extent,right:extent,bottom:-extent,top:extent,far:across?336:170});
      sun.current.shadow.bias=across?-.00084:-.00014;
      sun.current.shadow.normalBias=across?.055:.018;
      shadow.updateProjectionMatrix();
    }
    if(across)target.position.set(muiNgoc.x+41,2,muiNgoc.z);
    else target.position.set(Math.round(p.x),p.aerial?(p.flightSite?.kind==='lighthouse'?15:1):Math.round(camera.position.y),Math.round(p.z));
    sun.current.position.copy(target.position).addScaledVector(u.sunDir.value,across?164:94);
    sun.current.intensity=(.69+day*2.65)*(1-weather.cloud*.81);
    water.current.position.set(p.x,tide,p.z);
    sky.current.visible=!below;rain.current.visible=!below&&!p.room?.inside&&!p.room?.porch;
    const color=below?haze:u.horizon.value;
    scene.background.copy(color);
    if(below)scene.background.multiplyScalar(.32+.68*day);
    scene.fog.color.copy(scene.background);
    const plan=p.overview==='plan';
    scene.fog.near=below?.9:plan?188:41;
    scene.fog.far=below?18:plan?464:310-weather.cloud*118;
  });
  return <>
    <color attach="background" args={['#accce1']}/><fog attach="fog" args={['#accce1',45,300]}/>
    <group ref={rain}><Weather quality={quality} uniforms={u}/></group>
    <hemisphereLight ref={fill}/>
    <primitive object={target}/>
    <directionalLight ref={sun} target={target} castShadow={quality!=='low'} shadow-mapSize-width={quality==='high'?2048:1024} shadow-mapSize-height={quality==='high'?2048:1024}
      shadow-camera-left={-21} shadow-camera-right={21} shadow-camera-top={21} shadow-camera-bottom={-21}
      shadow-camera-far={170} shadow-normalBias={.018} shadow-bias={-.00014}/>
    <mesh ref={sky} frustumCulled={false} renderOrder={3}>
      <sphereGeometry args={[1,24,16]}/>
      <shaderMaterial uniforms={u} vertexShader={skyVertex} fragmentShader={islandSky} side={BackSide} depthWrite={false}/>
    </mesh>
    <mesh ref={water} onBeforeRender={(gl,scene,camera)=>mirror.draw(gl,scene,camera,water.current,p)} rotation-x={-Math.PI/2} name="TidalSurface">
      <planeGeometry args={quality==='low'?[970,970,212,212]:[970,970,324,324]}/>
      <shaderMaterial uniforms={fields} vertexShader={vertex} fragmentShader={fragment} side={DoubleSide} transparent depthWrite={false} forceSinglePass/>
    </mesh>
    <Fish {...{p,land,quality}}/>
  </>;
}
