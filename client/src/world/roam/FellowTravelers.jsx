import React,{useLayoutEffect,useMemo} from 'react';
import {useGLTF} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {AnimationMixer,Vector3} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import woman from '../../assets/models/resident_female.glb?url';
import man from '../../assets/models/resident_male.glb?url';
import {shoreGaze} from './beachMotion';
import {seatPassenger} from '../vangia/passengers';
import {outfit} from '../vangia/outfit';
import {reachRig} from './armReach';

// Position and animate relative to the same moving parent as the vessel.
function Guest({p,pilot=false,ferry,position,yaw=0}){
  const source=useGLTF(pilot?man:woman);
  const actor=useMemo(()=>{
    const body=clone(source.scene),mixer=new AnimationMixer(body);
    body.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});
    mixer.clipAction(source.animations.find(c=>c.name==='Idle')).play();
    const gaze=shoreGaze(body),seat=seatPassenger(body),arms=reachRig(body);
    const hand=new Vector3();
    return {body,mixer,gaze,seat,arms,hand};
  },[source]);
  useLayoutEffect(()=>{
    const remove=!ferry&&outfit(actor.body,'vest');
    return ()=>{
      if(remove)remove();
      actor.body.traverse(o=>o.skeleton?.dispose());
    };
  },[actor,ferry]);
  useFrame((_,dt)=>{
    const {body,gaze,seat,mixer,arms,hand}=actor;
    if(!body.parent?.visible||p.paused)return;
    const time=p.seconds+(pilot?0:2);
    gaze.restore();arms.restore();
    mixer.update(Math.min(dt,.15));
    if(!ferry||!pilot)seat();
    gaze.look(time,dt,pilot?.58:1,pilot?.29*Math.sin(time*.42):Math.sin(time*.55));
    if(!ferry||!pilot)for(const side of [0,1]){
      if(pilot)hand.set(side?-.148:.148,.891,.382+.021*Math.sin(time));
      else hand.set(side?-.129:.129,.653,.268+.011*Math.sin(time));
      body.localToWorld(hand);
      arms.reach(side,hand);
    }
  });
  return <primitive object={actor.body} position={position} rotation-y={yaw} dispose={null}/>;
}
export function FellowTravelers({p,ferry}){
  return <>
    <Guest p={p} pilot ferry={ferry} position={ferry?[1.25,3.27,.31]:[.585,.334,.31]} yaw={ferry?1.91:0}/>
    <Guest p={p} ferry={ferry} position={ferry?[1.48,3.237,-1.44]:[-.585,.34,-1.33]} yaw={ferry?-Math.PI/2:0}/>
  </>;
}
