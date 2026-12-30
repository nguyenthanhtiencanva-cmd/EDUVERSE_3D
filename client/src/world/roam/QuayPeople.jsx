import React,{useLayoutEffect,useMemo} from 'react';
import {useGLTF} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {AnimationMixer,LoopOnce,MathUtils} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import angler from '../../assets/models/port_life_angler.glb?url';
import vendor from '../../assets/models/port_life_vendor.glb?url';
import {port,dist} from './island';
import {portCast} from './vanGia';
import {quayY} from './harbors';
import {swell} from './surf';
import {createPortPose} from '../vangia/behavior';
import {addExpression} from '../vangia/expressions';

// The original fishing animation was authored on a 3.5 m high platform.
// Keep the bite and line tension while moving its float to the island tide.
function actor(asset,spot,p,land){
  const fishing=spot.role==='angler';
  const root=clone(asset.scene);
  const height=quayY+.018;
  root.position.set(port.x+spot.u,height,port.z+spot.z);
  root.rotation.y=spot.yaw;
  const pose=createPortPose(root,spot.u,(x,z)=>3.5-height+p.clock.tide+swell(x,z,p,land));
  const body=root.getObjectByName('Body_'+spot.role);
  body.material=body.material.clone();
  const face=addExpression(body);
  const skeletons=new Set();
  root.traverse(o=>{
    if(o.skeleton)skeletons.add(o.skeleton);
    if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}
  });
  const mixer=new AnimationMixer(root);
  const clips=Object.fromEntries(asset.animations.map(c=>[c.name,mixer.clipAction(c)]));
  const idle=clips.Idle.play();
  let action=idle,near=false,nextPull=p.seconds+5;
  function play(next){
    next.reset();
    if(next!==idle){next.setLoop(LoopOnce,1);next.clampWhenFinished=true;}
    next.play().crossFadeFrom(action,.24);
    action=next;
  }
  function update(delta,camera){
    const distance=dist(root.position,p);
    root.visible=distance<103;
    if(!root.visible||p.paused)return;
    const dt=Math.min(delta,.11);
    // When the scenic camera is over water, don't turn to the hidden player.
    const viewer=p.aerial?camera.position:p;
    const dx=viewer.x-root.position.x,dz=viewer.z-root.position.z;
    const rel=Math.atan2(dx,dz)-spot.yaw;
    const turn=Math.atan2(Math.sin(rel),Math.cos(rel));
    const greet=p.mode==='foot'&&!p.passage&&!p.aerial&&distance<(near?4.7:3.45)&&Math.abs(turn)<(fishing?2.1:1.57);
    pose.restore();
    if(action!==idle&&action.time>=action.getClip().duration-.26)play(idle);
    else if(action===idle&&greet&&!near)play(fishing?clips.Listen:clips.Offer);
    else if(fishing&&action===idle&&p.seconds>=nextPull){
      play(clips.Jig);
      nextPull=p.seconds+16+3*Math.sin(p.seconds);
    }
    near=greet;
    mixer.update(dt);
    if(!fishing)root.rotation.y=MathUtils.damp(root.rotation.y,
      spot.yaw+(near?MathUtils.clamp(turn,-.65,.65):0),6,dt);
    pose.apply(p.seconds,dt,action.getClip().name,turn-(root.rotation.y-spot.yaw),near,0);
    face(dt,p.seconds,spot.u,near,-1);
  }
  function dispose(){
    body.material.dispose();
    skeletons.forEach(s=>s.dispose());
  }
  return {root,update,dispose};
}

export function QuayPeople({p,land}){
  const man=useGLTF(angler),woman=useGLTF(vendor);
  const people=useMemo(()=>portCast.map(spot=>actor(spot.role==='angler'?man:woman,spot,p,land)),[man,woman,p,land]);
  useLayoutEffect(()=>()=>people.forEach(a=>a.dispose()),[people]);
  useFrame(({camera},delta)=>people.forEach(a=>a.update(delta,camera)));
  return people.map(({root})=><primitive key={root.uuid} object={root} dispose={null}/>);
}
