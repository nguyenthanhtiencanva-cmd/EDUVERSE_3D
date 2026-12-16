import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {AnimationMixer,MathUtils} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import woman from '../../assets/models/resident_female.glb?url';
import man from '../../assets/models/resident_male.glb?url';
import {addExpression} from '../vangia/expressions';
import {lipMotion} from '../vangia/PortAudio';
import {market,cafe} from './islandLife';
import {dist} from './island';
import {yard,routine,floorAt} from './household';
import {turn} from './journey';

function neighbor(source,index){
  const body=clone(source.scene),mixer=new AnimationMixer(body);
  const clips=Object.fromEntries(source.animations.map(a=>[a.name,mixer.clipAction(a)]));
  const parts=[];
  let expression;
  body.traverse(o=>{
    if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}
    if(o.isSkinnedMesh){
      o.material=o.material.clone();
      o.material.name='MAT_'+o.name;
      // Hai cư dân giữ nguyên lưới đỉnh và UV của người bán hàng và ngư dân ở cảng.
      expression=addExpression(o,o.name==='Body_resident_female'?'Body_vendor':'Body_dock',index===0?'vendor':index===1?'chef':null);
      parts.push(o.skeleton,o.material);
    }
  });
  clips.Idle.play();
  let current=clips.Idle;
  mixer.setTime(index*.51);
  function pose(s,dt,fast,near,chat,time){
    const next=clips[s.clip];
    if(next!==current||!current.isRunning()){
      const blend=fast||next===clips.Rest||current===clips.Rest?0:.26;
      if(blend)current.fadeOut(blend);
      else current.stop();
      next.reset().setEffectiveWeight(1).play();
      if(blend)next.fadeIn(blend);
      current=next;
    }
    current.setEffectiveTimeScale(s.walking?(fast?2.6:1.21):1);
    mixer.update(dt);
    const voice=chat?lipMotion(chat.id):null;
    const age=chat?time-chat.at:0;
    const mood=s.resting?'rest':!chat?'neutral':['poor','unknown','empty'].includes(chat.line)?'thinking':'pleased';
    const detail=voice||{open:chat&&age<3.9?.56*Math.max(0,Math.sin(age*24)+.45*Math.sin(age*37)):0};
    expression?.(dt,time,index*.27,near,-1,{...detail,mood});
    if(chat){
      body.rotation.x=.026*Math.sin(5*age)*Math.exp(-.65*age);
      body.rotation.z=.013*Math.sin(time*2.4);
    }else body.rotation.x=body.rotation.z=0;
  }
  return {body,pose,dispose(){mixer.stopAllAction();parts.forEach(s=>s.dispose());}};
}
export function Residents({land,p,quality}){
  const sources=useGLTF([woman,man]);
  const pool=useMemo(()=>Array.from({length:quality==='low'?6:12},(_,i)=>neighbor(sources[i%2],i)),[sources[0],sources[1],quality]);
  const elapsed=useRef(0);
  const lamp=useRef(),refs=useRef([]);
  useLayoutEffect(()=>()=>pool.forEach(r=>r.dispose()),[pool]);
  useFrame((_,delta)=>{
    const dt=p.paused?0:Math.min(delta,.18);
    elapsed.current+=dt;
    const batch=[[],[]];
    for(const h of land.homes){
      const d=dist(p,h);
      if(d<47)batch[h.family%2].push({h,d});
    }
    batch.forEach(a=>a.sort((a,b)=>a.d-b.d));
    pool.forEach(({pose},i)=>{
      const actor=refs.current[i],shop=[market,cafe][i];
      const h=shop?(dist(p,shop)<68?shop:null):batch[i%2][Math.floor(i/2)-1]?.h;
      actor.visible=!!h;
      if(!h)return;
      const chatting=p.chat&&(p.chat.who===h||p.chat.who.home===h)?p.chat:null;
      const s=chatting?{...chatting.who,clip:'Idle',walking:false}:shop?
        {...h,clip:shop===cafe?'Cook':'Idle'}:routine(h,p.clock.hour);
      const base=shop?land.height(h.x,h.z):floorAt(h,s,land);
      const a=(h.family??i)*.78+elapsed.current;
      pose(s,dt,p.fast,dist(s,p)<4,chatting,elapsed.current);
      if(chatting&&chatting.started!==chatting.id+'-'+chatting.serial){
        chatting.at=elapsed.current;chatting.started=chatting.id+'-'+chatting.serial;
      }
      if(s.resting){
        const q=yard(h,2.55,-.68);
        actor.position.set(q.x,h.h+1.11*h.size,q.z);
        actor.rotation.set(-Math.PI/2,h.yaw,0,'YXZ');
      }else{
        const yaw=chatting?p.chat.angle:s.yaw+(s.walking?0:.119*Math.sin(a*.93));
        actor.position.set(s.x,base+.012,s.z);
        const prev=actor.rotation.y;
        actor.rotation.set(0,!chatting&&actor.userData.home===h?prev+turn(prev,yaw)*(1-Math.exp(-dt*9)):yaw,0,'YXZ');
      }
      actor.userData.home=h;
    });
    const h=p.room?.h;
    lamp.current.intensity=0;
    if(h){
      const q=yard(h,0,-.4);
      lamp.current.position.set(q.x,h.h+2.54*h.size,q.z);
      lamp.current.intensity=(1-MathUtils.smoothstep(dist(p,h),7,11))*(8+12*(1-p.clock.day))*(routine(h,p.clock.hour).resting?.23:1);
    }
  });
  return <group name="IslandHouseholds">
    <pointLight ref={lamp} color="#ffd396" distance={5.6} decay={2}/>
    {pool.map(({body},i)=><group key={i} name={'Resident-'+i} ref={o=>refs.current[i]=o}>
      <primitive object={body}/>
    </group>)}
  </group>;
}
