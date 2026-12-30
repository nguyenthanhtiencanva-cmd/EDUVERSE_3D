import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {detailBuilder} from '../vangia/detailGeometry';
import {handNet} from './shoreProps';
import {AnimationMixer,MathUtils,Vector3} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import woman from '../../assets/models/resident_female.glb?url';
import chef from '../../assets/models/market_hoa.glb?url';
import ngoc from '../../assets/models/market_mai.glb?url';
import man from '../../assets/models/resident_male.glb?url';
import {addExpression} from '../vangia/expressions';
import {lipMotion} from '../vangia/PortAudio';
import {market,cafe,nightMarket,nightOpen} from './islandLife';
import {dist} from './island';
import {terminals} from './harborTrip';
import {forecourtWalks} from './muiNgoc';
import {berth,waitingPassenger,muiNgoc} from './harbors';
import {yard,routine,floorAt} from './household';
import {identityFor,portraits,templeLocks} from './portrait';
import {flotation} from './marine';
import {weather} from '../vangia/weather';
import {shoreWorker} from './coastLife';
import {turn} from './journey';

const skipper=identityFor(500),seller=identityFor(501);
// The female resident still shares the original Meshy rig of the ferry guide.
const landmarks={Body_resident_female:'Body_pha',Body_resident_male:'Body_dock',
  Body_market_hoa:'Body_cano',Body_market_mai:'Body_guest'};
function neighbor(source,index){
  const body=clone(source.scene),mixer=new AnimationMixer(body);
  const clips=Object.fromEntries(source.animations.map(a=>[a.name,mixer.clipAction(a)]));
  const parts=[];
  let expression,skin;
  body.traverse(o=>{
    if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}
    if(o.isSkinnedMesh){
      skin=o;
      o.material=o.material.clone();
      o.material.name='MAT_'+o.name;
      // Mỗi bản xuất giữ lưới và UV của khuôn mặt Meshy nguồn.
      expression=addExpression(o,landmarks[o.name],index===0?'vendor':index===1?'chef':null);
      parts.push(o.skeleton,o.material);
    }
  });
  const locks=index===1||index===2?null:templeLocks(skin,index%2===0);
  if(locks)parts.push(locks);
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
    current.setEffectiveTimeScale(s.walking?(fast?2.6:s.pace??1.21):1);
    mixer.update(dt);
    const voice=chat?lipMotion(chat.id):null;
    const age=chat?time-chat.at:0;
    const identity=s.skipper?skipper:index===2?seller:s.home?(portraits[s.home.family+2]??identityFor(s.home.family)):portraits[index];
    locks?.update(near,identity.tone);
    const mood=chat?.request?'thinking':s.resting?'rest':!chat?'neutral':['poor','unknown','empty'].includes(chat.line)?'thinking':'pleased';
    const detail=voice||{open:chat&&!chat.request&&age<3.9?.56*Math.max(0,Math.sin(age*24)+.45*Math.sin(age*37)):0};
    expression?.(dt,time,index*.27,near,-1,{...detail,mood,identity,outfit:s.outfit});
    if(chat){
      body.rotation.x=.026*Math.sin(5*age)*Math.exp(-.65*age);
      body.rotation.z=.013*Math.sin(time*2.4);
    }else body.rotation.x=body.rotation.z=0;
  }
  return {body,pose,dispose(){mixer.stopAllAction();parts.forEach(s=>s.dispose());}};
}
export function Residents({land,p,quality}){
  const sources=useGLTF([woman,chef,ngoc,man]);
  const pool=useMemo(()=>Array.from({length:quality==='low'?10:18},(_,i)=>neighbor(sources[i<4?i:i%2?3:0],i)),[sources[0],sources[1],sources[2],sources[3],quality]);
  const elapsed=useRef(0);
  const net=useRef();
  const gear=useMemo(()=>{
    const builder=detailBuilder();
    handNet(builder);
    const body=pool[pool.length-2].body;
    return {mesh:builder.finish(),open:0,left:body.getObjectByName('LeftHand'),right:body.getObjectByName('RightHand'),
      a:new Vector3(),b:new Vector3()};
  },[pool]);
  useLayoutEffect(()=>()=>gear.mesh.dispose(),[gear]);
  const lamp=useRef(),refs=useRef([]);
  useLayoutEffect(()=>()=>pool.forEach(r=>r.dispose()),[pool]);
  useFrame((_,delta)=>{
    const dt=p.paused?0:Math.min(delta,.18);
    elapsed.current+=dt;
    net.current.visible=false;
    const dock=terminals.find(s=>dist(s,p)<92);
    const batch=[[],[]];
    for(const h of land.homes){
      const d=dist(p,h);
      if(d<47)batch[h.family%2].push({h,d});
    }
    batch.forEach(a=>a.sort((a,b)=>a.d-b.d));
    pool.forEach(({pose},i)=>{
      const actor=refs.current[i],shop=[market,cafe,nightMarket][i];
      const h=shop?(dist(p,shop)<68&&(shop!==nightMarket||nightOpen(p))?shop:null):batch[i%2][Math.floor(i/2)-2]?.h;
      const sorting=dock===muiNgoc&&p.clock.hour>=4.5&&p.clock.hour<18.5&&weather.rain<.74;
      if(dock===muiNgoc&&i<forecourtWalks.length){
        const [u,z,v,b]=forecourtWalks[i];
        const phase=p.seconds*(.091+i*.007)+2.24*i;
        const f=.5-.5*Math.cos(phase);
        const q=berth(dock,u+(v-u)*f,-z-(b-z)*f);
        const walking=Math.abs(Math.sin(phase))>.18;
        const yaw=Math.atan2(b-z,u-v)+(Math.sin(phase)<0?Math.PI:0);
        actor.visible=dist(p,q)>.78;
        actor.position.set(q.x,land.walkingHeight(q.x,q.z,p.clock.tide)+.019,q.z);
        actor.rotation.set(0,actor.rotation.y+turn(actor.rotation.y,yaw)*(1-Math.exp(-dt*5)),0);
        pose({clip:walking?'Walk':'Idle',walking,pace:.67+.33*Math.abs(Math.sin(phase))},dt,false,dist(p,q)<5,null,elapsed.current);
        return;
      }
      if(dock&&i>=4&&i<(sorting?14:10)){
        const id=sorting&&pool.length===10&&i<7?i+2:i-4;
        const guest=waitingPassenger(dock,id,p.seconds,p.clock.tide);
        actor.visible=dist(guest,p)>.72||dock===muiNgoc&&id===4;
        actor.position.set(guest.x,guest.y+.02,guest.z);
        actor.rotation.set(0,actor.rotation.y+turn(actor.rotation.y,guest.yaw)*(1-Math.exp(-dt*5)),0);
        pose(guest,dt,false,dist(guest,p)<4,null,elapsed.current);
        return;
      }
      if(p.trip&&i===3){
        const b=p.trip.vessel,deck=yard(b,-.32,2.34),wave=flotation(b,p);
        actor.visible=true;
        actor.position.set(deck.x,wave.y+.79-1.08*wave.pitch,deck.z);
        actor.rotation.set(wave.pitch*.47,b.yaw+.38,wave.roll*.44,'YXZ');
        pose({clip:'Idle',skipper:true},dt,false,false,null,elapsed.current);
        return;
      }
      const worker=i>=pool.length-2&&weather.rain<.62?shoreWorker(land,p,pool.length-i-1):null;
      if(worker){
        actor.visible=true;
        actor.position.set(worker.x,land.height(worker.x,worker.z)+.01,worker.z);
        actor.rotation.set(0,actor.rotation.y+turn(actor.rotation.y,worker.yaw)*(1-Math.exp(-dt*6)),0);
        pose(worker,dt,false,dist(p,worker)<5,null,elapsed.current);
        if(worker.net!==undefined&&gear.left&&gear.right){
          const {left,right,a,b}=gear;
          left.getWorldPosition(a);right.getWorldPosition(b);
          const mesh=net.current;
          mesh.visible=true;
          // A folded net hangs from the right hand on the walk back.
          gear.open+=((worker.net?1:0)-gear.open)*(1-Math.exp(-dt*6));
          const f=gear.open;
          mesh.position.lerpVectors(a,b,1-.5*f);
          const width=Math.hypot(a.x-b.x,a.z-b.z);
          mesh.rotation.set(0,Math.atan2(a.z-b.z,b.x-a.x),f*Math.atan2(b.y-a.y,width),'YXZ');
          mesh.scale.set(.13+(a.distanceTo(b)-.13)*f,.72+.28*f,.78);
        }
        return;
      }
      if(i>=pool.length-4&&nightOpen(p)&&dist(p,nightMarket)<52&&!p.room){
        const j=pool.length-i,side=j%2?1:-1;
        const a=elapsed.current*.247+j*1.12;
        const walk=j>2,progress=Math.sin(a);
        const moving=walk&&Math.abs(progress)<.945;
        const q=yard(nightMarket,walk?5.64*progress:side*4.98,walk?3.1+side*.62:0);
        actor.visible=true;
        actor.position.set(q.x,land.height(q.x,q.z),q.z);
        const yaw=nightMarket.yaw+(moving?Math.sign(Math.cos(a))*Math.PI/2:walk?Math.PI:.15*Math.sin(a*4));
        actor.rotation.set(0,actor.rotation.y+turn(actor.rotation.y,yaw)*(1-Math.exp(-dt*6)),0);
        pose({clip:moving?'Walk':walk?'Idle':'Cook',walking:moving},dt,false,dist(q,p)<4,null,elapsed.current);
        return;
      }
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
    <mesh ref={net} geometry={gear.mesh} castShadow>
      <meshStandardMaterial vertexColors roughness={.86}/>
    </mesh>
    <pointLight ref={lamp} color="#ffd396" distance={5.6} decay={2}/>
    {pool.map(({body},i)=><group key={i} name={'Resident-'+i} ref={o=>refs.current[i]=o}>
      <primitive object={body}/>
    </group>)}
  </group>;
}
