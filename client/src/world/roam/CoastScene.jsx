import React,{useLayoutEffect,useMemo,useRef,useState,Suspense} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {CanvasTexture,DoubleSide,SRGBColorSpace} from 'three';
import {stationGeometry,seaWall} from './eastBuildings';
import {keeper,flash} from './eastCoast';
import towerUrl from '../../assets/models/dao_hai_dang.glb?url';
import shortsM from '../../assets/models/swim_male.glb?url';
import shortsF from '../../assets/models/swim_female.glb?url';
import rider from '../../assets/models/island_rider.glb?url';
import {MODEL_URLS} from '../models';
import {strandGeometry} from './strand';
import {Splashes} from './Splashes';
import {createAvatarMotion} from '../../player/avatarMotion';
import {animateWater,shoreGaze} from './beachMotion';
import {actor} from './swimwear';
import {dong,fleet,bather,shores,giveWay} from './coastLife';
import {dist,closest,terrace} from './island';
import {swell} from './surf';
import {weather} from '../vangia/weather';
import {detailBuilder} from '../vangia/detailGeometry';

function masonry(shader,u){
  Object.assign(shader.uniforms,{grain:u.grain,night:u.night,wetness:u.wetness});
  shader.vertexShader='varying vec3 facePos,faceNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    facePos=position;faceNorm=normal;
  `);
  shader.fragmentShader='uniform sampler2D grain;uniform float night,wetness;varying vec3 facePos,faceNorm;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 n=abs(faceNorm);
    vec2 p=n.y>.7?facePos.xz:n.z>n.x?facePos.xy:facePos.zy;
    float h=facePos.y;
    float salt=texture2D(grain,p*.83).a;
    float stain=texture2D(grain,p*vec2(1.6,.37)).b;
    diffuseColor.rgb*=.69+.33*salt+.24*stain-.13*wetness;
    if(n.y>.86&&h<.08){
      vec2 grid=abs(fract(p*2.32)-.5);
      float aa=min(.52,max(fwidth(p.x),fwidth(p.y))*3.);
      float joint=smoothstep(.47-aa,.51+aa,max(grid.x,grid.y));
      diffuseColor.rgb*=1.05-.38*joint*(1.-aa)-.25*smoothstep(.3,.7,stain);
    }else if(h>6.18&&n.y>.86){
      diffuseColor.rgb*=.47+.82*texture2D(grain,p*.29).b+.51*salt;
    }else if(n.y<.12){
      diffuseColor.rgb*=.68+.32*smoothstep(.24,1.46,h+.42*stain);
      diffuseColor.rgb*=1.-.22*smoothstep(3.74,4.58,h+.18*salt)*(1.-step(4.57,h));
    }
    if(vColor.b>vColor.r*1.8&&h>1.&&h<6.)diffuseColor.rgb+=night*vec3(2.,.97,.34);
  `);
}
function Station({u}){
  const geo=useMemo(()=>stationGeometry(terrace),[]);
  const sign=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f5e2bb';ctx.fillRect(0,0,768,128);
    ctx.fillStyle='#912d19';ctx.font='bold 61px sans-serif';ctx.textAlign='center';
    ctx.fillText('HẢI ĐĂNG VĨNH THỰC',384,91);
    const map=new CanvasTexture(canvas);
    map.colorSpace=SRGBColorSpace;
    return map;
  },[]);
  useLayoutEffect(()=>()=>{geo.dispose();sign.dispose();},[geo,sign]);
  return <group name="TramHaiDang" position={[terrace.x,terrace.h,terrace.z]} rotation-y={-Math.PI/2}>
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.83} side={DoubleSide} onBeforeCompile={s=>masonry(s,u)}/>
    </mesh>
    <mesh position={[keeper.centre,3.82,1.69]}>
      <planeGeometry args={[3.08,.52]}/><meshStandardMaterial map={sign}/>
    </mesh>
  </group>;
}
function Revetment({land}){
  const geo=useMemo(()=>seaWall(land.revetment),[land]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <mesh geometry={geo} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={.92} side={DoubleSide}/>
  </mesh>;
}
function Approach(){
  const path=useMemo(()=>{
    const {box,rod,finish}=detailBuilder();
    const {base,width,run,rise,steps}=terrace;
    for(let i=0;i<steps;i++){
      const x=(i+.5)*run,y=base+(i+1)*rise;
      box(x,y-.35,0,run,.7,width,i%2?'#b7ac94':'#c3b8a5');
      box(x-run*.46,y-.025,0,.044,.05,width+.018,'#e0d6b9');
      for(const side of [-1,1]){
        const z=side*(width*.5-.05);
        box(x,y-.17,z,run,.53,.18,'#938977');
        if(i%5===0)box(x,y+.44,z,.175,.9,.2,'#ebd2a1');
        else rod([x,y+.08,z],[x,y+.86,z],.077,'#f0e7cc',.044,7);
        if(i<steps-1)rod([x,y+.86,z],[x+run,y+.86+rise,z],.09,'#eed499',.09,8);
      }
    }
    return finish();
  },[]);
  useLayoutEffect(()=>()=>path.dispose(),[path]);
  return <mesh geometry={path} position={[terrace.x+terrace.start,0,terrace.z+terrace.offset]} castShadow receiveShadow>
    <meshStandardMaterial vertexColors side={DoubleSide}/>
  </mesh>;
}
function Lighthouse({tower:t,p}){
  const {scene}=useGLTF(towerUrl);
  const model=useMemo(()=>{
    const copy=scene.clone(true);
    copy.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
    return copy;
  },[scene]);
  const beam=useRef(),lamp=useRef(),light=useRef();
  useFrame(()=>{
    const night=1-p.clock.day;
    const pulse=night*flash(p.seconds);
    beam.current.rotation.y=p.seconds*Math.PI/5;
    beam.current.visible=pulse>.02;
    beam.current.children[0].material.uniforms.power.value=pulse;
    lamp.current.material.opacity=.08+.9*pulse;
    light.current.intensity=pulse*21;
  });
  const beamUniforms=useMemo(()=>({power:{value:0}}),[]);
  return <group position={[t.x,t.h+.053,t.z]} scale={t.size} name="VinhThucLighthouse">
    <primitive object={model}/>
    <pointLight ref={light} position-y={21.1} color="#fff9ea" distance={7} intensity={0}/>
    <mesh ref={lamp} position-y={21.1}>
      <cylinderGeometry args={[.98,.98,1.32,32]}/><meshBasicMaterial color="#fffbea" transparent toneMapped={false}/>
    </mesh>
    <group ref={beam} position-y={21.1}>
      <mesh position-z={30} rotation-x={-Math.PI/2}>
        <coneGeometry args={[5.2,60,32,1,true]}/>
        <shaderMaterial uniforms={beamUniforms} transparent side={DoubleSide} depthWrite={false}
          vertexShader={`
            varying float fade;
            void main(){
              vec4 eye=modelViewMatrix*vec4(position,1.);
              float facing=abs(dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
              fade=uv.y*uv.y*smoothstep(.0,.68,facing);
              gl_Position=projectionMatrix*eye;
            }
          `}
          fragmentShader={`
            varying float fade;
            uniform float power;
            void main(){
              gl_FragColor=vec4(1.,.97,.89,.26*power*fade);
              #include <colorspace_fragment>
            }
          `}/>
      </mesh>
    </group>
  </group>;
}

export function fishingSkiff(style){
  const [hull,stripe,cabin,roof]=[
    ['#15759a','#ad4027','#227890','#369b92'],
    ['#11705d','#ecb84a','#f6e4b2','#28739b'],
    ['#9c3821','#0e6996','#68aaa1','#ab482c'],
  ][style];
  const {box,quad,rod,finish}=detailBuilder();
  const teak='#95482a',keel='#432f2b',rim='#fbd894',white='#f2ede1';
  const rows=[[-3.7,.92,.12],[-2.84,1.16,0],[-.84,1.28,0],[1.7,1.18,.12],[3.28,.58,.46],[4.06,.044,.69]];
  for(const side of [-1,1]){
    const profile=([z,w,r])=>[[0,-.61+r,z],[w*side*.83,-.11+r,z],[w*side,.44+r,z],
      [w*side,.52+r,z],[w*side,.8+r,z],[w*side*.91,.81+r,z],[w*side*.84,.32+r,z],[0,.32+r,z]];
    for(let i=1;i<rows.length;i++){
      const a=profile(rows[i-1]),b=profile(rows[i]);
      [keel,hull,white,stripe,rim,teak,'#825134'].forEach((c,j)=>quad(a[j],a[j+1],b[j+1],b[j],c));
      rod(a[4],b[4],.052,rim);
    }
    for(let k=0;k<3;k++){
      const z=-2.56+k*1.8;
      for(let i=0;i<10;i++){
        const pt=j=>[1.28*side,.41+Math.sin(j*.62832)*.24,z+.24*Math.cos(j*.62832)];
        rod(pt(i),pt(i+1),.073,'#242b2b',.073,5);
      }
    }
    for(const z of [-2.8,-1.2])rod([.96*side,.31,z],[.96*side,2.44,z],.047,teak);
    for(let j=0;j<4;j++){
      const z=-3.18+j*.61;
      rod([1.03*side,2.49,z],[.79*side,3.79,0],.012,keel,.012,4);
    }
  }
  // Stanchions, bow rails and separate pilothouse windows.
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const z=-2.45+j*.59;
      box(.837*side,1.82,z,.042,.7,.052,white);
      box(.852*side,1.41,z,.05,.045,.49,teak);
    }
    const points=[[1.21,.36],[1.13,1.64],[.8,2.56],[.51,3.31],[.02,4.02]];
    let previous;
    points.forEach(([x,z],i)=>{
      const y=.79+Math.max(0,z-1)*.22;
      const top=[x*side,y+.41,z];
      rod([x*side,y-.11,z],top,.022,white,.018,5);
      if(i)rod(previous,top,.021,'#a19478',.019,5);
      previous=top;
    });
    rod([.81*side,2.52,-2.93],[.74*side,3.47,-2.91],.02,teak);
    rod([.74*side,3.47,-2.91],[0,4.22,.16],.012,'#554439',.01,4);
  }
  box(0,.36,-3.68,1.84,.94,.12,teak);
  box(0,1.01,-1.84,1.62,1.35,1.76,cabin);
  box(0,1.83,-1.84,1.66,.62,1.73,'#233e47');
  for(const x of [-.79,0,.79])box(x,1.87,-.95,.069,.64,.075,white);
  box(0,2.23,-1.84,1.88,.16,2.11,rim);
  box(0,2.48,-2,2.24,.079,2.49,roof);
  if(style===1){
    for(const side of [-1,1]){
      rod([side,.69,1.75],[side,2.24,1.75],.038,teak);
      quad([0,2.54,-.65],[side*1.08,2.43,-.65],[side*1.04,2.23,1.83],[0,2.33,1.83],'#215679');
    }
  }else if(style===2){
    rod([-1.67,3.1,.16],[1.67,3.1,.16],.035,teak);
    for(const sign of [-1,1]){
      rod([0,4.19,.16],[sign*1.63,3.1,.16],.016,keel);
      for(let i=1;i<=4;i++)rod([sign*i*.37,3.1,.16],[sign*i*.37,2.88,.16],.04,rim,.096,6);
    }
  }
  rod([0,.36,.16],[0,4.48,.16],.055,white);
  quad([0,4.47,.16],[.96,4.32,.31],[.89,3.72,.31],[0,3.87,.16],'#d13522');
  for(let i=0;i<6;i++)rod([.6,.31,i*.28+.46],[.6,.74,i*.28+.46],.129,i%2?rim:'#f27326');
  box(-.46,.65,1.15,.84,.69,1.13,'#1b7870');
  return finish();
}
export function hullPaint(shader,u){
  shader.uniforms.grain=u.grain;
  shader.vertexShader='varying vec3 plank;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    plank=position;
  `);
  shader.fragmentShader='varying vec3 plank; uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 coord=vec2(plank.z+plank.x*.55,plank.y);
    float wear=texture2D(grain,coord*vec2(.21,2.3)).b;
    float salt=texture2D(grain,coord*vec2(2.45,.65)).b;
    float seams=abs(fract(7.*plank.y+.09*wear)-.5);
    float board=(1.-smoothstep(.015,.064,seams))*(1.-smoothstep(.66,.86,plank.y));
    diffuseColor.rgb*=.77+.34*wear-.22*board;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.116,.049),smoothstep(.62,.8,.56*wear+.44*salt)*.69);
    diffuseColor.rgb*=mix(vec3(.35,.52,.43),vec3(1.),smoothstep(-.08,.19,plank.y+.17*(salt-.5)));
  `);
}
function Anchorage({p,land,u}){
  const refs=useRef([]);
  const hulls=useMemo(()=>[0,1,2].map(fishingSkiff),[]);
  useLayoutEffect(()=>()=>hulls.forEach(h=>h.dispose()),[hulls]);
  useFrame(()=>{
    fleet.forEach((b,i)=>{
      const o=refs.current[i];
      o.visible=dist(b,p)<230;
      if(!o.visible)return;
      const yaw=b.yaw+.058*Math.sin(p.seconds*.31+i);
      const sn=Math.sin(yaw),c=Math.cos(yaw);
      const wave=(v,u)=>swell(b.x+sn*v+c*u,b.z+c*v-sn*u,p,land);
      const a=wave(-2,0),f=wave(2,0);
      o.position.set(b.x,p.clock.tide+(a+f)*.5,b.z);
      o.rotation.set(Math.atan2(a-f,4),yaw,Math.atan2(wave(0,1)-wave(0,-1),2),'YXZ');
    });
  });
  return <group name="CoastalAnchorage">{fleet.map((o,i)=><mesh key={i} ref={el=>refs.current[i]=el} geometry={hulls[i%3]} castShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} color={['#ffefdb','#aadddd','#ffe1c0'][i%3]} roughness={.59} onBeforeCompile={s=>hullPaint(s,u)}/>
  </mesh>)}</group>;
}

function Guests({p,land,quality}){
  const [man,woman,model,m,f]=useGLTF([MODEL_URLS.tourist,MODEL_URLS.touristFemale,rider,shortsM,shortsF]);
  const visitors=useMemo(()=>Array.from({length:quality==='low'?3:5},(_,i)=>{
    const female=i===0||i===4;
    const guest=actor(female?woman:man,model,female?f:m,female,i+1);
    guest.gaze=shoreGaze(guest.body);
    if(i>=3)guest.feet=createAvatarMotion(guest.body);
    guest.mixer.setTime(i*.38);
    return guest;
  }),[man,woman,model,m,f,quality]);
  const people=useRef([]);
  useLayoutEffect(()=>()=>{
    visitors.forEach(g=>g.dispose());
    p.bathers=null;
  },[visitors,p]);
  useFrame((_,dt)=>{
    const s=closest(p,shores);
    const open=p.clock.hour>6.1&&p.clock.hour<18.28&&weather.rain<.53&&weather.wet<.75&&dist(s,p)<83;
    p.bathers=open?(p.bathers??[]):null;
    const step=p.paused?0:Math.min(.18,dt);
    visitors.forEach((guest,i)=>{
      const {body,mixer,actions}=guest;
      const root=people.current[i];
      root.visible=open;
      if(!root.visible)return;
      const q=bather(land,s,i,p.seconds,p.clock.tide);
      guest.avoid=giveWay(q,s,land,p,guest.avoid??0,step);
      p.bathers[i]=q;
      q.avatar=guest;
      const wave=swell(q.x,q.z,p,land);
      const blend=q.swim?1:0;
      root.position.set(q.x,q.swim?p.clock.tide+wave-.307:land.height(q.x,q.z),q.z);
      root.rotation.y=q.yaw;
      const level=p.clock.tide+wave;
      animateWater(guest,body,blend,q.speed*.77,level-land.height(q.x,q.z),0,p.seconds+i,step,level);
      const moving=Math.min(1,q.speed*2.1);
      actions.Walk.setEffectiveWeight((1-blend)*moving).setEffectiveTimeScale(.26+.28*q.speed);
      actions.Idle.setEffectiveWeight((1-blend)*(1-moving));
      guest.gaze.restore();
      guest.feet?.restore();
      mixer.update(step);
      guest.feet?.update({dt:step,groundAt:land.height,moving:moving>.15,planted:moving<.15});
      const glance=dist(q,p)<6?Math.atan2(p.x-q.x,p.z-q.z)-q.yaw:0;
      guest.gaze.look(p.seconds+i*3.71,step,blend?1-guest.crawl:1-.45*moving,glance);
    });
  },-.5);
  return <group name="SeaBathers">{visitors.map(({body},i)=><group key={i} ref={o=>people.current[i]=o} scale={.954+.025*(i%3)}>
    <primitive object={body}/>
  </group>)}</group>;
}

function Strand({land,site,quality}){
  const mesh=useMemo(()=>strandGeometry(land,site,quality==='low'),[land,site,quality]);
  useLayoutEffect(()=>()=>mesh.dispose(),[mesh]);
  return <mesh geometry={mesh} receiveShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.69}/>
  </mesh>;
}
export function CoastScene({p,land,quality,u}){
  const [zone,setZone]=useState(0);
  useFrame(()=>{
    const next=dist(p,land.tower)<270?2:dist(p,dong)<172?3:dist(p,closest(p,shores))<110?1:0;
    if(next!==zone)setZone(next);
  });
  return <>
    <Anchorage p={p} land={land} u={u}/>
    {zone===3&&<Revetment land={land}/>}
    {(zone===1||zone===3)&&<Strand land={land} site={closest(p,shores)} quality={quality}/>}
    <Splashes p={p} land={land} quality={quality}/>
    <Suspense fallback={null}>
      {zone===2&&<><Approach/><Station u={u}/><Lighthouse tower={land.tower} p={p}/></>}
      {(zone===1||zone===3)&&<Guests p={p} land={land} quality={quality}/>}
    </Suspense>
  </>;
}
