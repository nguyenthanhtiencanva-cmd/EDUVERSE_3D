import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { AnimationMixer, MathUtils, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useStore } from '../../store/useStore';
import { avatarUrl } from '../models';
import { seatPassenger } from './passengers';
import { outfit } from './outfit';
import { polishAvatar } from './skin';
import { voyageAt, CROSSING, VOYAGE, useRide } from './ride';

export function Rider({boat=false, elapsed, guest=false, ...props}){
  const url=useStore(s=>avatarUrl(guest?(s.avatarGender==='female'?'male':'female'):s.avatarId));
  const {scene,animations}=useGLTF(url);
  const actor=useMemo(()=>{
    const body=clone(scene);
    body.traverse(o=>{
      if(!o.isMesh)return;
      if(/^(Bag_|Body_Feet|Body_Legs)/.test(o.name))o.visible=false;
      o.castShadow=o.receiveShadow=true;
    });
    const mixer=new AnimationMixer(body);
    const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
    actions.Idle.play();
    if(boat)actions.Walk.play();
    actions.Sit?.play();
    return {body,actions,mixer,sit:actions.Sit?null:seatPassenger(body)};
  },[scene,animations,boat]);
  useLayoutEffect(()=>{
    const mats=[];
    actor.body.traverse(o=>{
      if(!o.isMesh||!['MAT_Skin','MAT_Hair','MAT_Top'].includes(o.material.name))return;
      const old=o.material;
      o.material=old.clone();
      mats.push([o,old]);
      if(guest && old.name==='MAT_Top')o.material.color.set('#a44334');
      polishAvatar(o.material);
    });
    const remove=boat && outfit(actor.body,'vest');
    return ()=>{
      if(remove)remove();
      mats.forEach(([o,m])=>{o.material.dispose();o.material=m;});
    };
  },[actor,boat,guest]);
  useFrame((_,dt)=>{
    const {paused,onboard}=useRide.getState();
    const t=elapsed?.current??10;
    const weight=boat?1-MathUtils.smoothstep(t,1.8,2.34):0;
    const seated=(1-weight)*MathUtils.smoothstep(t,2.23,2.94);
    if(boat)actor.actions.Walk.setEffectiveWeight(weight);
    actor.actions.Sit?.setEffectiveWeight(seated);
    actor.actions.Idle.setEffectiveWeight(1-weight-(actor.actions.Sit?seated:0));
    actor.body.visible=!onboard || guest;
    actor.mixer.update(paused?0:Math.min(dt,.12));
    actor.sit?.(seated);
  });
  return <primitive object={actor.body} {...props}/>;
}

// Boong trước của tàu 08. Cầu dẫn thu lại khi hành khách đã qua.
export function Cruise({ship}){
  const elapsed=useRef(0), seat=useRef(), bridge=useRef();
  const {pivot,base}=ship;
  const eye=useMemo(()=>new Vector3(),[]), target=useMemo(()=>new Vector3(),[]);
  useLayoutEffect(()=>()=>{
    pivot.position.copy(base);
    pivot.rotation.y=0;
    pivot.userData.speed=0;
  },[pivot,base]);
  useFrame(({camera},delta)=>{
    const {paused,onboard}=useRide.getState();
    if(!paused)elapsed.current+=Math.min(.2,delta);
    const t=elapsed.current;
    if(t>=VOYAGE){useStore.getState().travel('return');return;}
    const {x,z,yaw,speed}=voyageAt(t);
    pivot.position.x=base.x+x;
    pivot.position.z=base.z+z;
    pivot.rotation.y=yaw;
    pivot.userData.speed=paused?0:speed;
    pivot.userData.course=yaw-Math.PI/2;
    const turn=MathUtils.smoothstep(t,1.7,2.38);
    bridge.current.visible=t<2.32;
    const across=MathUtils.smoothstep(t,.1,1.54);
    const stepUp=.085*Math.sin(Math.PI*across);
    seat.current.position.set(-3.94,-.145-.32*(1-across)+stepUp,3.37*Math.max(0,1-t/2.15));
    seat.current.rotation.y=Math.PI+Math.PI/2*turn;
    if(onboard){
      eye.set(-4.34,1.12,0);
      target.set(-23,.96,0);
    }else{
      const zoom=MathUtils.smoothstep(t,3.25,7.25);
      const wide=Math.max(1,Math.sqrt(1.23/camera.aspect));
      target.set(-3.94+zoom*2.68,.68+zoom*.41,1.78*(1-turn));
      eye.set(-3.14+zoom*14,1.53+zoom*4.7,3.94+zoom*8.34).multiplyScalar(wide).add(target);
    }
    pivot.localToWorld(eye);
    pivot.localToWorld(target);
    camera.position.copy(eye);
    camera.lookAt(target);
    if(t-useRide.getState().distance>.09)useRide.setState({distance:t,speed});
  });
  return <>
    <mesh ref={bridge} position={[-3.94,-.36,1.98]} rotation-x={.163}>
      <boxGeometry args={[.86,.083,2.35]}/><meshStandardMaterial color="#98a9a9" metalness={.45}/>
    </mesh>
    <mesh position={[-3.91,.071,0]}><boxGeometry args={[.48,.444,1.17]}/><meshStandardMaterial color="#264455"/></mesh>
    <mesh position={[-3.65,.46,0]}><boxGeometry args={[.11,.58,1.17]}/><meshStandardMaterial color="#d0c196"/></mesh>
    <group ref={seat}><Rider boat elapsed={elapsed}/></group>
  </>;
}
