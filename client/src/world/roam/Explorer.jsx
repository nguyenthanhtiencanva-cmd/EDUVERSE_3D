import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {DoubleSide,MathUtils,Object3D,Vector3} from 'three';
import shortsM from '../../assets/models/swim_male.glb?url';
import shortsF from '../../assets/models/swim_female.glb?url';
import model from '../../assets/models/island_rider.glb?url';
import {useStore} from '../../store/useStore';
import {avatarUrl} from '../models';
import {outfit} from '../vangia/outfit';
import {syncMinhStride} from '../../player/minhRun';
import {slingClips} from '../../player/slingMotion';
import {createAvatarMotion} from '../../player/avatarMotion';
import {animateWater,shoreGaze} from './beachMotion';
import {actor} from './swimwear';
import {reachRig} from './armReach';
import {supper,crewView} from './cinema';
import {cameraArm} from './contact';
import {transferPose} from './transfer';
import {doorstep,floorAt} from './household';
import {flotation} from './marine';
import {detailBuilder} from '../vangia/detailGeometry';
import {offset,advance} from './journey';
import {weather} from '../vangia/weather';
import {muiNgoc,plazaY,berth,deckSupport} from './harbors';
import {port} from './island';
import {swell} from './surf';
import {aboardPose} from './cabinMotion';
import {crossings,crossingView,gangwayPose,vesselPose,scanTime} from './harborTrip';
import {seatPassenger} from '../vangia/passengers';
import {dronePose} from './coastLife';

// A single draw call for the gangway. Local Z runs from pier to ship.
function boardingBridge(){
  const {box,finish}=detailBuilder();
  box(0,-.047,.5,.96,.085,1,'#8d9fa4');
  for(let i=0;i<14;i++)box(0,.003,(i+.5)/14,.83,.014,.059,i%2?'#b7c2c4':'#d5d8cd');
  for(const sign of [-1,1]){
    box(.46*sign,.034,.5,.05,.07,1,'#ffb739');
    for(const z of [.06,.5,.94])box(.47*sign,.46,z,.036,.9,.014,'#dbe3db');
    for(const y of [.51,.91])box(.47*sign,y,.5,.036,.036,.91,'#ffb739');
  }
  return finish();
}

function frame(){
  const {rod,box,finish}=detailBuilder();
  const red='#b52c21',metal='#b6c8cb',dark='#172932',leather='#482f29';
  box(0,.32,-.035,.4,.122,.83,dark);
  rod([0,.4,.195],[0,.88,.48],.168,red,.09,12);
  rod([0,.4,-.23],[0,.68,-.18],.226,red,.18,14);
  box(0,.663,-.249,.397,.153,.66,red);
  box(0,.77,-.228,.373,.102,.65,leather);
  box(0,.702,-.609,.34,.087,.059,'#fb4427');
  box(0,.583,-.64,.24,.124,.017,'#f9f4e5');
  rod([0,.84,.48],[0,1.08,.384],.069,dark);
  rod([-.37,1.079,.38],[.37,1.079,.38],.021,metal);
  rod([0,1.078,.346],[0,1.078,.526],.112,red,.11,16);
  for(const side of [-1,1]){
    const x=side*.115;
    rod([x,.31,.635],[x,.909,.44],.032,metal);
    rod([x,.31,-.613],[x,.43,-.13],.042,dark);
    rod([x,.31,-.604],[x,.617,-.42],.032,metal);
    rod([side*.22,1.079,.38],[side*.377,1.079,.38],.029,dark);
    rod([side*.213,1.079,.38],[side*.34,1.276,.437],.01,dark);
    box(side*.34,1.277,.437,.136,.083,.039,dark);
    box(side*.34,1.277,.416,.119,.069,.008,metal);
    box(side*.218,.31,.055,.145,.055,.18,dark);
    box(x*1.57,.64,-.29,.02,.035,.36,'#ffc56a');
  }
  rod([.19,.31,-.72],[.19,.309,-.32],.061,metal,.075,12);
  return finish();
}
function Tyre({bike,front}){
  const axle=useRef(),wheel=useRef();
  useFrame(()=>{
    wheel.current.rotation.x=bike.roll;
    if(front)axle.current.rotation.y=bike.steer*.32;
  });
  return <group ref={axle} position={[0,.306,front?.635:-.61]}>
    <group ref={wheel}>
      <mesh rotation-y={Math.PI/2} castShadow><torusGeometry args={[.24,.066,10,32]}/><meshStandardMaterial color="#192029"/></mesh>
      <mesh rotation-y={Math.PI/2}><torusGeometry args={[.19,.024,6,24]}/><meshStandardMaterial color="#909fa4"/></mesh>
      {Array.from({length:5},(_,i)=><mesh key={i} rotation-x={i*Math.PI/5}>
        <boxGeometry args={[.049,.382,.019]}/><meshStandardMaterial color="#4a5256"/>
      </mesh>)}
      <mesh rotation-z={Math.PI/2}><cylinderGeometry args={[.084,.084,.199,14]}/><meshStandardMaterial color="#adb4ad"/></mesh>
    </group>
  </group>;
}
function grade(land,pos,yaw){
  const a=offset(pos,yaw,.62),b=offset(pos,yaw,-.62);
  return Math.atan2(land.height(b.x,b.z)-land.height(a.x,a.z),1.24);
}
export function Explorer({p,land,keys}){
  const avatar=useStore(s=>s.avatarId);
  const female=avatar==='female',minh=avatar==='minh';
  // Minh already wears a quick-dry outfit and has his own motion clips.
  const url=avatarUrl(avatar);
  const [visitor,rig=visitor,garment]=useGLTF(minh?[url]:[url,model,female?shortsF:shortsM]);
  const bike=useRef(),human=useRef(),light=useRef(),pose=useRef(),helmet=useRef();
  const aim=useMemo(()=>new Vector3(),[]),target=useMemo(()=>new Object3D(),[]);
  const geo=useMemo(frame,[]);
  const bridge=useRef(),bridgeGeo=useMemo(boardingBridge,[]);
  useLayoutEffect(()=>()=>bridgeGeo.dispose(),[bridgeGeo]);
  const dry=useMemo(()=>{
    const carried=minh?{...rig,animations:slingClips(rig.animations,rig.scene)}:rig;
    return actor(female?visitor:carried,carried,null,female);
  },[rig,visitor,female,minh]);
  const wet=useMemo(()=>{
    if(!minh)return actor(visitor,rig,garment,female);
    const unladen={...rig,animations:slingClips(rig.animations,rig.scene,false)};
    return actor(unladen,unladen,garment,female);
  },[rig,visitor,garment,female,minh]);
  useLayoutEffect(()=>{
    if(minh)return outfit(dry.body,'pack');
  },[dry,minh]);
  const sit=useMemo(()=>dry.actions.Sit?null:seatPassenger(dry.body),[dry]);
  const cruiseGaze=useMemo(()=>shoreGaze(dry.body),[dry]);
  const ticket=useRef(),gear=useRef(),bags=useRef([]);
  useLayoutEffect(()=>{
    const remove=outfit(dry.body,'vest');
    gear.current=dry.body.getObjectByName('VanGia_vest');
    bags.current=[];
    dry.body.traverse(o=>{
      if(o.visible&&/^(Bag_|VanGia_pack)/.test(o.name))bags.current.push(o);
    });
    return remove;
  },[dry]);
  const gaze=useMemo(()=>shoreGaze(wet.body),[wet]);
  const wetFeet=useMemo(()=>createAvatarMotion(wet.body),[wet]);
  const dryFeet=useMemo(()=>minh?createAvatarMotion(dry.body):null,[dry,minh]);
  const diningRig=useMemo(()=>reachRig(dry.body),[dry]);
  const workRig=useMemo(()=>reachRig(wet.body),[wet]);
  useLayoutEffect(()=>()=>{dry.dispose();wet.dispose();},[dry,wet]);
  const spoon=useRef(),ropes=useRef([]);
  const vest=useRef(),knee=useRef();
  useLayoutEffect(()=>{
    const remove=outfit(wet.body,'vest');
    vest.current=wet.body.getObjectByName('VanGia_vest');
    return remove;
  },[wet]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  useFrame(({camera},elapsed)=>{
    const delta=p.paused||p.revealPort?0:Math.min(.18,elapsed);
    for(let t=delta;t>0;t-=1/60)advance(p,land,keys,Math.min(1/60,t),weather.wet);
    const motion=transferPose(p);
    const {x,z,yaw,facing}=motion||p;
    const {bike:b,mode,clock,seconds,speed}=p;
    const room=p.room=mode==='foot'&&!motion?doorstep(p,land):null;
    const passenger=mode==='passenger',boardingWalk=p.passage?.gangway;
    const trip=p.passage,inside=trip?.inside;
    const launch=passenger&&trip.kind==='cano';
    const tide=clock.tide+swell(x,z,p,land);
    const hull=passenger&&vesselPose(trip.kind,seconds,clock.tide+.64*(tide-clock.tide),speed);
    const aboard=passenger&&!boardingWalk?aboardPose(trip,hull,p):null;
    const link=(boardingWalk||inside)&&gangwayPose(p,hull,boardingWalk||{site:inside.route.site,boarding:inside.route.boarding,fraction:1});
    let view=passenger||p.view||room?.inside||room?.porch||!!p.cast||!!p.chat;
    const mounted=mode==='bike',swim=mode==='swim',depth=p.immersion;
    const boat=mode==='boat',seated=boat||mounted;
    const bob=boat?flotation(p.craft,p):null;
    const ride=motion?.ride??+seated;
    const suited=!!p.trip||(!p.meal&&(motion?.boat||((p.suit||boat||swim)&&!mounted)));
    dry.body.visible=!suited;wet.body.visible=suited;
    const {actions,mixer}=suited?wet:dry;
    const pitchBike=grade(land,b,b.yaw);
    bike.current.position.set(b.x,land.height(b.x,b.z)+.016,b.z);
    bike.current.rotation.set(pitchBike,b.yaw,b.lean,'YXZ');
    Object.assign(bike.current.userData,{impact:p.impact,speed:p.paused?0:p.trip?.speed??(seated||passenger?Math.abs(speed):0),
      crossing:passenger?trip.kind:null,steps:!!boardingWalk||!!aboard?.pace,paused:p.paused,
      night:clock.day<.3,shore:Math.max(0,(land.height(x,z)-clock.tide)*8),mode:p.trip?'boat':mode,submerged:p.immersion>.6});
    light.current.intensity=mounted?(1-clock.day)*135:0;
    const floor=room?floorAt(room.h,p,land):land.walkingHeight(x,z,clock.tide);
    const f=motion?.afloat??MathUtils.damp(p.blend??(swim?1:0),swim?1:0,8,delta);
    p.blend=f;
    human.current.position.set(x,boat?bob.y+.038:MathUtils.lerp(floor+.018,tide-depth-.307,f),z);
    human.current.rotation.set(boat?bob.pitch:mounted?pitchBike:0,facing,boat?bob.roll:mounted?b.lean:0,'YXZ');
    if(motion){
      const base=q=>q.craft?flotation(q.craft,p).y+.038:q.mode==='swim'?clock.tide+swell(q.x,q.z,p,land)-.307:land.height(q.x,q.z)+.018;
      human.current.position.y=MathUtils.lerp(base(motion.from),base(motion.to),motion.f)+motion.lift;
      human.current.rotation.set(.13*motion.arc,facing,-motion.side*motion.arc*.124,'YXZ');
    }
    human.current.userData.swimming=swim;
    helmet.current.visible=ride>.48&&!motion?.boat&&!boat;
    if(gear.current)gear.current.visible=launch;
    for(const bag of bags.current)bag.visible=!launch;
    if(vest.current)vest.current.visible=!!p.trip||(boat||!!motion?.boat)&&ride>.36;
    const wading=mode==='foot'&&!motion&&!room?MathUtils.smoothstep(tide-floor,.06,.87):0;
    animateWater(wet,pose.current,f,Math.abs(speed),boat?-1:tide-floor,depth,seconds,delta,tide,ride);
    p.swimmer=suited&&!motion&&!seated&&!view&&(swim||wading>0)&&depth<.4?wet:null;
    const pace=boardingWalk?link.length/crossings[trip.kind].walk:aboard?.pace??0;
    const moving=passenger?MathUtils.smoothstep(pace,0,.74):motion?.walking??MathUtils.smoothstep(speed,.01,1.4);
    const running=passenger?0:MathUtils.smoothstep(speed,2.63,4.64)*(1-wading);
    const age=p.meal?.age??0;
    const eat=MathUtils.smoothstep(age,0,.97)*(1-MathUtils.smoothstep(age,6.28,7.3));
    actions.Eat.paused=true;
    actions.Eat.time=actions.Eat.getClip().duration*(age/2.64%1);
    actions.Eat.setEffectiveWeight(eat);
    const seatedWeight=actions.Sit?(aboard?.sit??0):0;
    actions.Sit?.setEffectiveWeight(seatedWeight);
    const walk=Math.max(0,1-ride-f-eat-seatedWeight);
    actions.Ride.setEffectiveWeight(ride);
    actions.Idle.setEffectiveWeight(walk*(1-moving));
    actions.Walk.setEffectiveWeight(walk*moving*(1-running)).setEffectiveTimeScale(passenger?MathUtils.clamp(pace/1.46,.74,1.63):1.27-.26*wading);
    if(aboard?.stairs){
      const clip=actions.Walk;
      clip.time=(aboard.step*.5%1)*clip.getClip().duration;
      clip.setEffectiveTimeScale(0);
    }
    actions.Run.setEffectiveWeight(walk*running);
    if(minh&&mode==='foot'&&!motion){
      syncMinhStride(actions.Walk,actions.Run,speed,running);
      // The run already includes clearance for the soles.
      human.current.position.y-=.018*walk*running;
    }
    if(knee.current){
      const {thigh,shin,arc}=knee.current;
      thigh.rotateX(arc*.65);shin.rotateX(-arc*.82);knee.current=null;
    }
    diningRig.restore();workRig.restore();
    gaze.restore();cruiseGaze.restore();
    const feet=suited?wetFeet:dryFeet;
    (suited?dryFeet:wetFeet)?.reset();
    feet?.restore();
    mixer.update(delta);
    if(launch)sit?.(aboard?.sit??0);
    if(passenger||trip?.check!=null||p.boarding)
      cruiseGaze.look(seconds,delta,1-moving*.68,boardingWalk?-.24:passenger?.93*Math.sin(.48*seconds):-.49);
    const grounded=mode==='foot'&&!room&&!motion&&!p.meal&&!p.trip&&f<.015&&floor<2.3;
    const deck=grounded&&deckSupport(port,x,z,clock.tide);
    const onSand=grounded&&suited&&!deck;
    if(onSand||deck){
      feet?.update({dt:delta,groundAt:deck||land.height,moving:speed>.12,runWeight:running,planted:speed<.12});
    }else feet?.reset();
    p.bareFeet=onSand?feet?.legs:null;
    if((suited&&grounded)||swim)gaze.look(seconds,delta,swim?1-wet.crawl:1-moving);
    const hand=dry.body.getObjectByName('RightHand');
    if(p.meal){
      hand.scale.set(1,.49,.86);
      hand.userData.grip=true;
    }else if(hand.userData.grip){hand.scale.setScalar(1);hand.userData.grip=false;}
    if(motion){
      // Co gối qua yên hoặc mạn tàu trước khi đặt chân.
      const {side,arc}=motion;
      const limb=side>0?'Right':'Left';
      const body=suited?wet.body:dry.body;
      const thigh=body.getObjectByName(limb+'UpLeg'),shin=body.getObjectByName(limb+'Leg');
      thigh.rotateX(-arc*.65);shin.rotateX(arc*.82);
      knee.current={thigh,shin,arc};
    }
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const pitch=motion?.boat ? .198 : boat?(view?.17:.208):mounted?.155:p.pitch;
    const near=motion?(motion.boat?4.86+3.5*ride:3.7+.75*ride):
      boat?8.36+Math.abs(speed)*.076:mounted?4.45+.068*Math.abs(speed):swim?3.35:3.7;
    let reach=view?0:near*Math.max(1,.74/camera.aspect);
    if(!view&&!boat&&!swim&&!motion?.boat){
      const safe=cameraArm(land,x,z,yaw,reach);
      reach=Math.min(safe,MathUtils.damp(p.cameraArm??safe,safe,7,delta));
      if(reach<(mounted?1.53:1.07))view=true;
    }
    if(!p.chat&&!p.cast)p.cameraArm=reach;
    if(view)reach=0;
    human.current.visible=!view;
    const ex=x-reach*sin,ez=z-reach*cos;
    let ey=human.current.position.y+(swim?(view?.65:.96):view?1.52:1.29)+reach*(Math.tan(pitch)+.086);
    if(swim&&depth>.59)ey=Math.min(ey,clock.tide-depth+.37);
    else ey=Math.max(ey,clock.tide+.33);
    ey=Math.max(ey,land.height(ex,ez)+.43);
    if(motion?.boat)ey=clock.tide+3.88;
    else if(boat&&!view)ey+=.76;
    if(!boat&&!motion&&!view&&depth<.55)for(const o of p.boats){
      if(Math.hypot(o.x-x,o.z-z)>reach+3)continue;
      const t=MathUtils.clamp((x-o.x)*sin+(z-o.z)*cos,0,reach);
      if(Math.hypot(x-t*sin-o.x,z-t*cos-o.z)<2.64)ey=Math.max(ey,clock.tide+3.88);
    }
    const shake=p.impact?Math.max(0,1-5*(seconds-p.impact.at))*p.impact.power:0;
    camera.position.set(ex+shake*.089*Math.sin(seconds*98),ey+shake*.109*Math.cos(seconds*65),ez);
    aim.set(x+sin*2.3,human.current.position.y+(swim?.35:view?1.5:1.17)-2.3*Math.tan(pitch),z+cos*2.3);
    if(p.chat){
      const {who,angle}=p.chat;
      const base=who.home?floorAt(who.home,who,land):land.height(who.x,who.z);
      const face=base+(who.role==='chef'?1.50:who.role==='night'?1.435:who.voice==='NF'?1.407:1.382);
      const wide=camera.aspect>1.84;
      const radius=wide?.87:camera.aspect<.86?.984:.83;
      camera.position.set(who.x+radius*Math.sin(angle),face+.017,who.z+radius*Math.cos(angle));
      const offset=wide?camera.aspect*.185:0;
      aim.set(who.x+offset*Math.cos(angle),face-(wide?.045:camera.aspect<.86?.181:who.voice==='NF'?.12:.074),who.z-offset*Math.sin(angle));
    }else if(p.cast){
      const h=land.height(x,z)+1.52;
      camera.position.set(x,h,z);aim.set(x+sin*13,h-3.74,z+cos*13);
    }
    spoon.current.visible=false;
    for(const rope of ropes.current)rope.visible=false;
    if(p.meal)supper(p,land,human.current,dry.body,spoon.current,camera,aim,diningRig);
    if(p.trip)crewView(p,human.current,camera,aim,workRig,ropes.current);
    ticket.current.visible=trip?.check!=null;
    if(ticket.current.visible){
      const t=(seconds-trip.check)/scanTime;
      const offer=Math.sin(t*Math.PI);
      const target=ticket.current.position;
      const {right,ahead}=trip.reader;
      target.set(-.23-(right-.325)*offer,.93+offer*.235,.146+(ahead-.154)*offer);
      human.current.localToWorld(target);
      diningRig.reach(1,target);
      ticket.current.rotation.set(-1.36*offer,facing,.14,'YXZ');
      ticket.current.translateX(-.089);
      // A short over-the-shoulder cut shows the paper touching the reader.
      camera.position.set(x-1.31*cos-1.32*sin,floor+1.88,z+1.31*sin-1.32*cos);
      aim.set(x-.24*cos+.27*sin,floor+1.21,z+.24*sin+.27*cos);
    }
    bridge.current.visible=!!link;
    if(link){
      bridge.current.position.copy(link.shore);
      bridge.current.rotation.set(link.slope,link.heading,0,'YXZ');
      bridge.current.scale.z=link.length;
    }
    if(passenger){
      human.current.visible=true;
      human.current.position.copy(boardingWalk?link.feet:aboard.feet);
      if(boardingWalk)human.current.rotation.set(0,link.yaw,0,'YXZ');
      else{
        const balance=1-.52*MathUtils.smoothstep(speed,1,11);
        human.current.rotation.set(hull.pitch*balance,yaw,hull.roll*balance,'YXZ');
        human.current.rotateY(aboard.yaw);
      }
      pose.current.position.set(0,moving*(minh?.018:female?.092:.124),0);
      if(aboard?.sit&&!minh)for(let j=0;j<2;j++){
        const wrist=dry.body.getObjectByName((j?'Right':'Left')+'Hand');
        const rest=human.current.localToWorld(new Vector3(j?-.138:.138,female?.713:.664,.29));
        const hand=wrist.getWorldPosition(new Vector3()).lerp(rest,aboard.sit);
        diningRig.reach(j,hand);
      }
      if(aboard?.stairs){
        const f=aboard.step%1;
        const arc=(female?-.71:.71)*Math.sin(Math.PI*f);
        const limb=Math.floor(aboard.step)%2?'Right':'Left';
        const thigh=dry.body.getObjectByName(limb+'UpLeg'),shin=dry.body.getObjectByName(limb+'Leg');
        thigh.rotateX(-arc*.65);shin.rotateX(arc*.82);
        knee.current={thigh,shin,arc};
        pose.current.rotation.x=inside.route.boarding?.12:.038;
      }
      if(boardingWalk||aboard?.stairs){
        const point=new Vector3(-.45,.97,.22);
        human.current.localToWorld(point);
        diningRig.reach(1,point);
      }
    }else if(trip&&moving&&!minh)pose.current.position.y+=moving*(female?.092:.124);
    if(passenger||(p.scenic&&p.aerial)){
      const {eye,goal}=passenger?crossingView(p,camera.aspect):dronePose(p,seconds,camera.aspect);
      camera.position.set(eye.x,eye.y,eye.z);
      aim.set(goal.x,goal.y,goal.z);
    }
    if(p.boarding&&(p.ticket||p.selection)&&Math.hypot(x-muiNgoc.x,z-muiNgoc.z)<9){
      const narrow=camera.aspect<.85;
      const eye=berth(muiNgoc,narrow?-1.46:-.74,narrow?-9.03:-7.99);
      const goal=berth(muiNgoc,-2.66,-5.07);
      camera.position.set(eye.x,plazaY+1.64,eye.z);
      aim.set(goal.x,plazaY+(narrow?1.11:1.15),goal.z);
      human.current.visible=false;
    }else if(p.boarding)aim.y-=camera.aspect>1?.97:.65;
    // Near-vertical views need enough depth precision to separate road paint,
    // concrete and the terrain a few centimetres underneath it.
    const clip=p.overview==='plan'?5:.08;
    if(camera.near!==clip){
      camera.near=clip;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(aim);
  },-1);
  return <>
    {[0,1].map(i=><group key={i} ref={el=>ropes.current[i]=el}>
      <mesh position-z={.5}><boxGeometry args={[.023,.023,1]}/><meshStandardMaterial color="#e4a74d"/></mesh>
    </group>)}
    <group ref={ticket} visible={false}>
      <mesh><boxGeometry args={[.193,.092,.006]}/><meshStandardMaterial color="#fff1cf"/></mesh>
      <mesh position-x={.061}><boxGeometry args={[.041,.094,.008]}/><meshStandardMaterial color="#05807d"/></mesh>
      {[-.019,.016].map(y=><mesh key={y} position={[-.027,y,0]}>
        <boxGeometry args={[.096,.012,.009]}/><meshStandardMaterial color="#265669"/>
      </mesh>)}
    </group>
    <group ref={spoon} visible={false}>
      <mesh position-z={.54}><boxGeometry args={[.014,.009,.86]}/><meshStandardMaterial color="#bd925a"/></mesh>
      <mesh position-z={1} scale={[.031,.014,.098]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#ebe5ca"/></mesh>
    </group>
    <group name="IslandMotorbike" ref={bike}>
      <mesh geometry={geo} castShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.37}/></mesh>
      <Tyre bike={p.bike} front/><Tyre bike={p.bike}/>
      <mesh position={[0,1.078,.532]} rotation-x={Math.PI/2}><circleGeometry args={[.093,18]}/><meshBasicMaterial color="#fff2c9"/></mesh>
      <primitive object={target} position={[0,0,10]}/>
      <spotLight ref={light} target={target} position={[0,1.08,.56]} angle={.59} penumbra={.56} distance={22} color="#ffefcf"/>
      <mesh rotation-x={-Math.PI/2} position-y={.02} scale={[.45,1,1]}>
        <circleGeometry args={[1,24]}/><meshBasicMaterial transparent opacity={.26} color="#121918" depthWrite={false}/>
      </mesh>
    </group>
    <mesh name="CauDanHanhKhach" ref={bridge} geometry={bridgeGeo} visible={false} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.57}/>
    </mesh>
    <group ref={human} name="BeachVisitor">
      <group ref={pose}>
        <primitive object={dry.body}/><primitive object={wet.body}/>
        <group ref={helmet} position={[0,1.598,.065]}>
          <mesh scale={[1,1,1.12]}><sphereGeometry args={[.169,24,16,0,Math.PI*2,0,1.83]}/><meshStandardMaterial color="#193848" roughness={.28}/></mesh>
          <mesh rotation-x={Math.PI/2}><torusGeometry args={[.171,.009,6,28]}/><meshStandardMaterial color="#ffab4a"/></mesh>
        </group>
      </group>
    </group>
  </>;
}
