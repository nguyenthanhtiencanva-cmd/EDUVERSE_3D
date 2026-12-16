import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { detailBuilder } from './detailGeometry';
import { road, roadHeading, ROAD_END } from './islandTerrain';
import { useRide } from './ride';

export function van(color,shuttle){
  const {box,rod,quad,finish}=detailBuilder();
  const ink='#172532', glass='#214053', rubber='#202731', chrome='#bcc6c3',cream='#ede4cc';
  box(0,.44,0,1.66,.34,4.36,rubber);
  box(0,.86,0,1.78,.71,4.38,color);
  box(0,1.03,0,1.805,.087,4.396,cream);
  const top=shuttle?2.23:1.98;
  const rear=shuttle?-2.09:-.6;
  box(0,(1.2+top)/2,rear*.5+.66,1.687,top-1.2,1.33-rear,glass);
  box(0,top,(rear+1.43)*.5,1.79,.113,1.64-rear,cream);
  for(const side of [-1,1]){
    const x=side*.841;
    for(let j=0;j<=(shuttle?3:2);j++)box(x,1.55,rear+(1.33-rear)*j/(shuttle?3:2),.077,top-1, .085,color);
    box(.9*side,1.014,.42,.035,.052,.24,chrome);
    box(.974*side,1.484,1.285,.223,.166,.124,ink);
    rod([x,top,1.35],[x,1.208,1.873],.053,color);
    box(side*.57,.872,2.207,.428,.164,.049,'#fff4ce');
    box(side*.743,.88,-2.213,.206,.36,.05,'#982b1e');
    box(side*.743,.974,-2.244,.157,.084,.015,'#ffc158');
    if(!shuttle)box(side*.825,1.27,-1.41,.121,.249,1.56,color);
  }
  quad([-.84,1.2,1.88],[.84,1.2,1.88],[.84,top,1.35],[-.84,top,1.35],glass);
  box(0,.77,2.206,.61,.3,.04,ink);
  for(let j=0;j<3;j++)box(0,.692+.075*j,2.232,.57,.021,.01,chrome);
  for(const i of [-1,1]){
    box(0,.498,i*2.221,1.78,.144,.149,ink);
    box(0,.521,i*2.31,.45,.123,.01,cream);
  }
  if(!shuttle){
    box(0,1.27,-2.11,1.69,.24,.126,color);
    box(0,1.36,-1.43,1.48,.26,1.18,'#4a755c');
  }else{
    box(0,top+.124,-.46,1.28,.16,1.68,chrome);
    for(let i=0;i<3;i++)box(0,top+.214,-.83+i*.38,1.08,.012,.28,ink);
  }
  return finish();
}
export function wheels(){
  const {rod,box,finish}=detailBuilder();
  for(const i of [-1,1]){
    const pos=x=>[i*x,0,0];
    rod(pos(.669),pos(.941),.326,'#182023',.326,18);
    rod(pos(.936),pos(.949),.327,'#171d21',.179,18);
    rod(pos(.945),pos(.957),.184,'#d2d6cb',.059,14);
    box(i*.958,0,0,.014,.334,.043,'#a7b2b2');
    box(i*.958,0,0,.014,.043,.334,'#a7b2b2');
  }
  return finish();
}

export function IslandTraffic({fleet}){
  const refs=useRef([]);
  const bodies=useMemo(()=>['#e0c187','#29837e','#bb5b3e','#d4e2da'].map((c,i)=>van(c,i%3!==2)),[]);
  const wheel=useMemo(wheels,[]);
  useFrame(({camera})=>{
    fleet.forEach(({dir,roll,s,brake,speed},i)=>{
      const group=refs.current[i];
      const w=dir*1.77;
      const xyz=road(s,w);
      group.visible=s>-22 && s<ROAD_END+23 && Math.abs(xyz[0]-camera.position.x)<170;
      if(!group.visible)return;
      group.userData.speed=useRide.getState().paused?0:speed;
      group.position.fromArray(xyz);
      const grade=(road(s+1.45)[1]-road(s-1.45)[1])/2.9;
      group.rotation.set(-dir*Math.atan(grade),dir*Math.PI/2-roadHeading(s),0,'YXZ');
      group.children[1].rotation.x=group.children[2].rotation.x=roll;
      group.children[3].visible=brake;
    });
  });
  return <group name="IslandTraffic">
    {fleet.map((v,i)=><group ref={el=>refs.current[i]=el} key={i}>
      <mesh castShadow receiveShadow geometry={bodies[i%4]}>
        <meshStandardMaterial side={DoubleSide} vertexColors roughness={.38} metalness={.14}/>
      </mesh>
      {[-1.43,1.43].map(z=><mesh key={z} geometry={wheel} position={[0,.317,z]}>
        <meshStandardMaterial vertexColors side={DoubleSide}/>
      </mesh>)}
      <mesh position={[0,1.15,-2.218]}><boxGeometry args={[1.27,.061,.036]}/><meshBasicMaterial color="#ff3023"/></mesh>
      <mesh position={[0,.036,0]} rotation-x={-Math.PI/2}><planeGeometry args={[1.893,4.567]}/>
        <meshBasicMaterial color="#101620" opacity={.32} depthWrite={false} transparent side={DoubleSide}/>
      </mesh>
    </group>)}
  </group>;
}
