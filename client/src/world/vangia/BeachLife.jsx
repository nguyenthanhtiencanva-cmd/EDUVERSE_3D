import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { AnimationMixer, Color, MathUtils, Object3D, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MODEL_URLS } from '../models';
import { beachPoint, ORIGIN, roadZ, sandHeight, shoreAt } from './islandTerrain';
import { useRide } from './ride';
import { polishAvatar } from './skin';
import { addExpression } from './expressions';

const floor=(s,z)=>sandHeight(s,z-roadZ(s));
const up=new Vector3(0,1,0);
const count=40;
// Vết chân theo quãng đường thực đi được, không phát sinh khi bị ghế chặn.
export function SandTracks({visitor}){
  const mesh=useRef();
  const previous=useRef({s:visitor.s,z:roadZ(visitor.s)+visitor.w,index:0});
  const print=useMemo(()=>new Object3D(),[]);
  const normal=useMemo(()=>new Vector3(),[]);
  useLayoutEffect(()=>{mesh.current.count=0;},[]);
  useFrame(()=>{
    const last=previous.current;
    const {s,w,speed}=visitor;
    const z=roadZ(s)+w;
    const step=Math.hypot(s-last.s,z-last.z);
    if(step<(speed>3?1.01:.714))return;
    const yaw=Math.atan2(s-last.s,z-last.z);
    last.s=s;
    last.z=z;
    if(w<10.18)return;
    const side=last.index%2===0?1:-1;
    const x=s+side*.099*Math.cos(yaw), depth=z-side*.099*Math.sin(yaw);
    const y=floor(x,depth);
    normal.set(floor(x-.1,depth)-floor(x+.1,depth),.2,floor(x,depth-.1)-floor(x,depth+.1)).normalize();
    print.position.set(ORIGIN+x,y+.019,depth);
    print.quaternion.setFromUnitVectors(up,normal);
    print.rotateY(yaw+side*.11);
    print.rotateX(-Math.PI/2);
    print.scale.set(.059,.142,1);
    print.updateMatrix();
    mesh.current.setMatrixAt(last.index%count,print.matrix);
    last.index++;
    mesh.current.count=Math.min(count,last.index);
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh name="SandTracks" args={[undefined,undefined,count]} ref={mesh} frustumCulled={false}>
    <circleGeometry args={[1,12]}/>
    <meshBasicMaterial color="#644532" opacity={.26} transparent depthWrite={false}/>
  </instancedMesh>;
}

// Du khách đi dọc mép nước, chậm lại trước khi quay đầu.
function Stroller({site,index,visitor}){
  const photographer=index===2;
  const key=photographer?'portKhachDuLich':index?'touristFemale':'tourist';
  const {scene,animations}=useGLTF(MODEL_URLS[key]);
  const ref=useRef(), seconds=useRef(0);
  const actor=useMemo(()=>{
    const body=clone(scene),mixer=new AnimationMixer(body);
    const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
    actions.Idle.play();
    (photographer?actions.Photo:actions.Walk).play();
    return {body,mixer,actions};
  },[scene,animations,photographer]);
  const face=useRef();
  useLayoutEffect(()=>{
    const mats=[];
    actor.body.traverse(o=>{
      if(!o.isMesh)return;
      if(/^(Bag_|Body_Feet|Body_Legs)/.test(o.name))o.visible=false;
      const old=o.material;
      const m=o.material=old.clone();
      mats.push([o,old]);
      if(m.name==='MAT_Top')m.color=new Color(index?'#448877':'#b64e29');
      if(o.name==='Body_guest')face.current=addExpression(o,o.name,null,300+index);
      else polishAvatar(m);
      o.castShadow=o.receiveShadow=true;
    });
    return ()=>mats.forEach(([o,m])=>{o.material.dispose();o.material=m;});
  },[actor,index]);
  useFrame((_,delta)=>{
    const dt=useRide.getState().paused?0:Math.min(.15,delta);
    const t=seconds.current+=dt;
    const phase=t*.027+(site.key==='ben-hen'?-.41:.39);
    const s=site.station+(photographer?8:43*Math.sin(phase)+index*1.08);
    const w=shoreAt(s)-(photographer?10.2:4.25+index*1.63);
    const path=beachPoint(s,w);
    const overlap=Math.hypot(s-visitor.s,path[2]-roadZ(visitor.s)-visitor.w);
    path[2]-=1.15*(1-MathUtils.smoothstep(overlap,.1,2.7));
    path[1]=floor(s,path[2]);
    const group=ref.current;
    group.position.fromArray(path);
    const derivative=(roadZ(s+.75)+shoreAt(s+.75)-roadZ(s-.75)-shoreAt(s-.75))/1.5;
    const direction=Math.sign(Math.cos(phase));
    const target=photographer ? .48*Math.sin(t*.4) : Math.atan2(direction,direction*derivative);
    const change=target-group.rotation.y;
    group.rotation.y+=Math.atan2(Math.sin(change),Math.cos(change))*(1-Math.exp(-dt*6));
    const {Idle,Walk,Photo}=actor.actions;
    const pace=Math.abs(Math.cos(phase))*Math.hypot(1,derivative);
    const weight=photographer?MathUtils.smoothstep(Math.sin(t*.67),-.38,.26):MathUtils.smoothstep(pace,.03,.47);
    Idle.setEffectiveWeight(1-weight);
    (photographer?Photo:Walk).setEffectiveWeight(weight).setEffectiveTimeScale(photographer?1:Math.min(1.42,pace));
    actor.mixer.update(dt);
    face.current?.(dt,t,.77,overlap<4,-1);
  });
  return <group ref={ref} name={'BeachGuest_'+index}>
    <primitive object={actor.body}/>
    <mesh rotation-x={-Math.PI/2} position-y={.03}>
      <circleGeometry args={[.24,16]}/><meshBasicMaterial color="#5c4532" opacity={.24} transparent depthWrite={false}/>
    </mesh>
  </group>;
}
export function BeachLife({visitor,site}){
  return <>
    <SandTracks visitor={visitor}/>
    {[0,1,2].map(index=><Stroller key={index} visitor={visitor} site={site} index={index}/>)}
  </>;
}
