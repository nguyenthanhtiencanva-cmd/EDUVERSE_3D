import { syncMinhStride } from '../../player/minhRun';
import { slingClips } from '../../player/slingMotion';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { AnimationMixer, MathUtils, Vector3 } from 'three';
import { clonePlayer } from '../../player/clonePlayer.js';
import { useStore } from '../../store/useStore';
import { avatarUrl } from '../models';
import { controls, useRide } from './ride';
import { beachPoint, roadZ, sandHeight, ORIGIN, nearestBeach } from './islandTerrain';
import { newWalker, walkStep } from './mobility';
import { polishAvatar } from './skin';
import { outfit } from './outfit';
import { weather } from './weather';
import { BeachLife } from './BeachLife';

export function BeachWalk({car}){
  const url=useStore(s=>avatarUrl(s.avatarId));
  const {scene,animations}=useGLTF(url);
  const canvas=useThree(s=>s.gl.domElement);
  const visitor=useMemo(()=>newWalker(car.s),[car]);
  const site=nearestBeach(car.s);
  const group=useRef(), time=useRef(0);
  const eye=useMemo(()=>new Vector3(),[]), aim=useMemo(()=>new Vector3(),[]);
  const actor=useMemo(()=>{
    const body=clonePlayer(scene);
    body.traverse(o=>{
      if(!o.isMesh)return;
      if(/^Body_(Feet|Legs)/.test(o.name))o.visible=false;
      o.castShadow=o.receiveShadow=true;
    });
    const mixer=new AnimationMixer(body);
    const minh=!!body.getObjectByName('Minh');
    const clips=minh?slingClips(animations,scene):animations;
    const actions=Object.fromEntries(clips.filter(clip=>['Idle','Walk','Run'].includes(clip.name)).map(clip=>[clip.name,mixer.clipAction(clip).play()]));
    return {body,mixer,actions,minh};
  },[scene,animations]);
  useLayoutEffect(()=>{
    const mats=[];
    actor.body.traverse(o=>{
      if(!o.isMesh || !['MAT_Skin','MAT_Hair'].includes(o.material.name))return;
      mats.push([o,o.material]);
      o.material=o.material.clone();
      polishAvatar(o.material);
    });
    const remove=outfit(actor.body,'pack');
    return ()=>{
      remove?.();
      mats.forEach(([o,m])=>{o.material.dispose();o.material=m;});
    };
  },[actor]);
  useLayoutEffect(()=>{
    let touch;
    const start=e=>{
      if(touch || useRide.getState().paused)return;
      canvas.setPointerCapture(e.pointerId);
      touch={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    const turn=e=>{
      if(touch?.id!==e.pointerId || useRide.getState().paused)return;
      visitor.yaw-=(e.clientX-touch.x)*.006;
      visitor.pitch=MathUtils.clamp(visitor.pitch+(e.clientY-touch.y)*.004,-.18,.68);
      touch.x=e.clientX;
      touch.y=e.clientY;
    };
    const stop=e=>{if(e.pointerId===touch?.id)touch=null;};
    const events={pointerdown:start,pointermove:turn,pointerup:stop,pointercancel:stop,lostpointercapture:stop};
    const old=canvas.style.touchAction;
    canvas.style.touchAction='none';
    for(const [key,fn] of Object.entries(events))canvas.addEventListener(key,fn);
    return ()=>{
      canvas.style.touchAction=old;
      for(const [key,fn] of Object.entries(events))canvas.removeEventListener(key,fn);
    };
  },[canvas,visitor]);

  useFrame(({camera},delta)=>{
    const {paused,onboard}=useRide.getState();
    const dt=paused?0:Math.min(.15,delta);
    for(let t=dt;t>0;t-=1/60)walkStep(visitor,site,controls,Math.min(1/60,t),weather.wet);
    const {s,w,yaw,pitch,facing,speed}=visitor;
    group.current.position.fromArray(beachPoint(s,w));
    group.current.rotation.y=facing;
    group.current.visible=!onboard;
    const running=MathUtils.smoothstep(speed,2.45,4.1);
    const moving=MathUtils.smoothstep(speed,.04,1.53);
    const {Idle,Walk,Run}=actor.actions;
    Idle.setEffectiveWeight(1-moving);
    Walk.setEffectiveWeight(moving*(1-running)).setEffectiveTimeScale(Math.min(1.48,speed/1.52));
    Run.setEffectiveWeight(running);
    if(actor.minh)syncMinhStride(Walk,Run,speed,running);
    else Run.setEffectiveTimeScale(speed/4.1);
    actor.mixer.update(dt);
    aim.copy(group.current.position);
    aim.y+=onboard?1.58:1.28;
    const reach=onboard?0:Math.max(3.97,2.64/camera.aspect);
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    eye.copy(aim);
    eye.x-=sin*reach;
    eye.z-=cos*reach;
    eye.y+=reach*Math.tan(pitch)+reach*.074;
    // Tránh để máy quay xuyên xe hoặc chìm vào dốc cát khi xoay.
    const parkedZ=roadZ(car.s)+car.offset;
    if(!onboard && cos>0 && eye.z<parkedZ+1.28){
      const distance=(group.current.position.z-parkedZ-1.28)/cos;
      if(Math.abs(s-car.s-sin*distance)<2.7){
        eye.x=group.current.position.x-sin*Math.max(.4,distance);
        eye.z=group.current.position.z-cos*Math.max(.4,distance);
      }
    }
    const ground=sandHeight(eye.x-ORIGIN,eye.z-roadZ(eye.x-ORIGIN));
    eye.y=Math.max(eye.y,ground+.58);
    if(!onboard && Math.hypot(eye.x-(ORIGIN+car.s),eye.z-roadZ(car.s)-car.offset)<2.65){
      eye.y=Math.max(eye.y,ground+2.94);
    }
    aim.x+=sin*2.2;
    aim.z+=cos*2.2;
    aim.y-=2.2*Math.tan(pitch);
    camera.position.copy(eye);
    camera.lookAt(aim);
    time.current+=dt;
    if(time.current>.09){
      time.current=0;
      useRide.setState({speed,carDistance:Math.hypot(s-car.s,roadZ(s)+w-roadZ(car.s)-car.offset)});
    }
  });
  return <>
    <group ref={group} name="BeachVisitor">
      <primitive object={actor.body}/>
      <mesh position-y={.042} rotation-x={-Math.PI/2}>
        <circleGeometry args={[.304,18]}/><meshBasicMaterial color="#352620" transparent opacity={.29} depthWrite={false}/>
      </mesh>
    </group>
    <BeachLife visitor={visitor} site={site}/>
  </>;
}
