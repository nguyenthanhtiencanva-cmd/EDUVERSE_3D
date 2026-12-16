import React, { useEffect, useMemo, useRef } from 'react';
import { AnimationMixer, Color } from 'three';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useStore } from '../../store/useStore';
import { MODEL_URLS } from '../models';
import { campusGroundAt } from '../campusCollision';
import { PASSENGERS, crowdPositions, movePassenger, seatPassenger } from './passengers';
import { weather } from './weather';
import { addExpression } from './expressions';
import { polishAvatar } from './skin';
import { outfit } from './outfit';
import { lipMotion } from './PortAudio';

const CLOTH=['#1c938d','#ab5941','#d9994f','#397ca5','#825470','#388989','#a8bcb1'];
const BAGS=['#362f33','#3f4b50','#783f38','#31535a'];

function Passenger({index,route,quality}){
  const [model,x,z,yaw]=route;
  const seated=route[6]==='seat';
  const ref=useRef();
  const {scene,animations}=useGLTF(MODEL_URLS[model]);
  const actor=useMemo(()=>{
    const body=clone(scene), mixer=new AnimationMixer(body);
    const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
    const mats=[];
    let face;
    body.traverse(o=>{
      if (!o.isMesh) return;
      if (/^Body_(Feet|Legs)/.test(o.name) || (seated && o.name.startsWith('Bag_'))){o.visible=false;return;}
      const mat=o.material=o.material.clone();
      mats.push(mat);
      if(mat.name==='MAT_Top')mat.color=new Color(CLOTH[index%CLOTH.length]);
      if(mat.name==='MAT_Bag')mat.color=new Color(BAGS[index%BAGS.length]);
      if(mat.name==='MAT_Bottom')mat.color=new Color(index%2?'#424a58':'#7a7060');
      if(mat.name==='MAT_Hair')mat.color=new Color(index%2?'#2f211c':'#48322d');
      if(mat.name==='MAT_Body_guest'){
        const tint=new Color(CLOTH[index%CLOTH.length]);
        mat.onBeforeCompile=shader=>{
          shader.uniforms.shirt={value:tint};
          shader.fragmentShader='uniform vec3 shirt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            if(restFace.y<.53 && restFace.y>-.04 && abs(restFace.x)<.24) diffuseColor.rgb*=.25+shirt;
          `);
        };
      }
      if(mat.name.startsWith('MAT_Body_'))face=addExpression(o,o.name,null,200+index);
      else polishAvatar(mat);
      o.castShadow=quality!=='low';
      o.receiveShadow=true;
    });
    if(index===0)outfit(body,'seller');
    actions.Idle.play();
    mixer.setTime(index*.47);
    return {body,mixer,actions,mats,face,sit:seated?seatPassenger(body):null};
  },[scene,animations,index,quality,seated]);
  const motion=useRef({x,z,yaw,back:false,wait:index%4*.84,pause:2+index%5,speed:.94+index%4*.116,walk:false,interval:0});
  useEffect(()=>{
    crowdPositions[index]={position:[x,0,z]};
    (motion.current.walk ? actor.actions.Walk : actor.actions.Idle).play();
    actor.mixer.setTime(index*.47);
    return ()=>{
      delete crowdPositions[index];
      actor.mixer.stopAllAction();
      actor.mats.forEach(m=>m.dispose());
    };
  },[actor,index,x,z]);
  useFrame(({camera,clock},delta)=>{
    const group=ref.current,s=motion.current;
    const player=useStore.getState().playerPosition;
    const distance=Math.hypot(camera.position.x-s.x,camera.position.z-s.z);
    const outside=camera.position.z<14 && s.z>29 && z>29;
    const near=!outside && distance<(quality==='low'?31:quality==='medium'?45:60);
    group.visible=near;
    const walk=movePassenger(s,route,Math.min(.09,delta),weather.rain,player);
    const position=crowdPositions[index]?.position;
    if (position) {position[0]=s.x;position[2]=s.z;}
    if(!near)return;
    const floor=seated ? .084 : campusGroundAt(s.x,.08,s.z) ?? 0;
    group.position.set(s.x,floor,s.z);
    group.rotation.y=s.yaw+(!walk ? .09*Math.sin(clock.elapsedTime*.81+index*2.5) : 0);
    const selling=index===0 && useStore.getState().activeInteraction?.id==='counter';
    if(index===0){
      if(selling && !s.selling){
        s.talk=clock.elapsedTime;
        actor.actions.Welcome.reset().fadeIn(.25).play();
        actor.actions.Idle.fadeOut(.25);
      }
      if(s.selling && !selling){
        actor.actions.Welcome.fadeOut(.24);
        actor.actions.Idle.reset().fadeIn(.24).play();
      }
      s.selling=selling;
      if(selling)group.rotation.y=Math.PI+.13;
    }
    if (walk!==s.walk){
      const {Walk,Idle}=actor.actions;
      (walk?Idle:Walk).fadeOut(.23);
      (walk?Walk:Idle).reset().fadeIn(.23).play();
      s.walk=walk;
    }
    if(walk)actor.actions.Walk.setEffectiveTimeScale(s.speed*(weather.rain>.25 && z<22?1.33:1)/1.14);
    s.interval+=delta;
    if (distance<16 || s.interval>.09){
      actor.mixer.update(Math.min(.2,s.interval));
      actor.sit?.();
      actor.face?.(s.interval,clock.elapsedTime,index*.45,distance<3,selling?clock.elapsedTime-s.talk:-1,
        selling?lipMotion('counter'):undefined);
      s.interval=0;
    }
  });
  return <group ref={ref} name={'Passenger_'+index} scale={seated?1:.97+.027*(index%5)}>
    <primitive object={actor.body}/>
    <mesh rotation-x={-Math.PI/2} position-y={.017}>
      <circleGeometry args={[.29,12]}/><meshBasicMaterial color="#182422" transparent opacity={.2} depthWrite={false}/>
    </mesh>
  </group>;
}

export function Crowd(){
  const quality=useStore(s=>s.quality);
  const count={low:6,medium:10,high:14}[quality];
  const seated={low:0,medium:2,high:4}[quality];
  return PASSENGERS.map((route,index)=>(index<count || (index>=14 && index<14+seated)) &&
    <Passenger key={index} route={route} index={index} quality={quality}/>);
}
