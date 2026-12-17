import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide} from 'three';
import {van,wheels} from '../vangia/IslandTraffic';
import {weather} from '../vangia/weather';
import {traffic,stepFleet} from './traffic';

export function RoadLife({land,p}){
  const refs=useRef([]);
  const cars=useMemo(traffic,[]);
  const [wheel,...vans]=useMemo(()=>[wheels(),van('#147776',true),van('#ce6a3e',false),van('#e9d4aa',true)],[]);
  useLayoutEffect(()=>()=>{wheel.dispose();vans.forEach(v=>v.dispose());},[wheel]);
  useFrame((_,dt)=>{
    const step=p.paused?0:Math.min(.15,dt);
    stepFleet(cars,p,step,weather.wet);
    cars.forEach((car,i)=>{
      const o=refs.current[i];
      o.visible=car.visible;
      if(!o.visible)return;
      const {x,z,yaw,front,rear}=car.body;
      const a=land.height(rear.x,rear.z),b=land.height(front.x,front.z);
      o.position.set(x,(a+b)*.5,z);
      o.rotation.set(Math.atan2(a-b,2.86),yaw,0,'YXZ');
      for(const part of o.children.slice(1,3))part.rotation.x+=car.speed*step/.326;
      o.children[3].visible=car.braking;
      o.userData.speed=p.paused?0:car.speed;
    });
  },-2);
  return <group name="IslandTraffic">{cars.map((car,i)=>
    <group key={i} ref={el=>refs.current[i]=el}>
      <mesh geometry={vans[i%3]} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide}/></mesh>
      {[-1.43,1.43].map(z=><mesh key={z} geometry={wheel} position={[0,.317,z]}>
        <meshStandardMaterial vertexColors side={DoubleSide}/>
      </mesh>)}
      <mesh position={[0,.86,-2.22]}><boxGeometry args={[1.45,.06,.04]}/><meshBasicMaterial color="#ff3824"/></mesh>
    </group>
  )}</group>;
}
