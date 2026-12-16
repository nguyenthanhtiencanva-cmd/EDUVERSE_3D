import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,MathUtils} from 'three';
import {van,wheels} from '../vangia/IslandTraffic';
import {weather} from '../vangia/weather';
import {dist,roads} from './island';
import {bearing,offset} from './journey';

function traffic(){
  const fleet=[];
  for(const path of roads.slice(0,10)){
    const cumulative=[0];
    for(let j=1;j<path.length;j++)cumulative.push(cumulative[j-1]+dist(path[j],path[j-1]));
    const length=cumulative.at(-1);
    if(length<130)continue;
    const count=Math.ceil(length/195);
    for(let i=0;i<count;i++){
      fleet.push({path,cumulative,length,along:(i+.27)*length/count,sign:i%2?-1:1,speed:7});
    }
  }
  return fleet;
}
function position(car,s){
  const {path,cumulative}=car;
  let j=1;
  while(j<path.length-1&&cumulative[j]<s)j++;
  const a=path[j-1],b=path[j];
  const t=MathUtils.clamp((s-cumulative[j-1])/(cumulative[j]-cumulative[j-1]||1),0,1);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
export function RoadLife({land,p}){
  const refs=useRef([]);
  const cars=useMemo(traffic,[]);
  const [wheel,...vans]=useMemo(()=>[wheels(),van('#147776',true),van('#ce6a3e',false),van('#e9d4aa',true)],[]);
  useLayoutEffect(()=>()=>{wheel.dispose();vans.forEach(v=>v.dispose());},[wheel]);
  useFrame((_,dt)=>{
    const step=p.paused?0:Math.min(.15,dt);
    p.traffic.length=0;
    cars.forEach((car,i)=>{
      const o=refs.current[i];
      const point=position(car,car.along);
      o.visible=dist(point,p)<184;
      if(o.visible){
        const dir=bearing(position(car,car.along-3*car.sign),position(car,car.along+3*car.sign));
        const q=offset(point,dir-Math.PI/2,1.84);
        const a=offset(q,dir,-1.43),b=offset(q,dir,1.43);
        const rear=land.height(a.x,a.z),front=land.height(b.x,b.z);
        const near=offset(q,dir,4.2);
        const stop=[p,p.bike].some(v=>dist(v,near)<2.2||dist(v,b)<1.45);
        car.speed=MathUtils.damp(car.speed,stop?0:8.1-2*weather.wet,stop?9:1.5,step);
        const vx=car.speed*Math.sin(dir),vz=car.speed*Math.cos(dir);
        p.traffic.push({...q,yaw:dir,width:1.86,length:4.6,vx,vz});
        o.position.set(q.x,(rear+front)*.5,q.z);
        o.rotation.set(Math.atan2(rear-front,2.86),dir,0,'YXZ');
        o.userData.speed=p.paused?0:car.speed;
        for(const part of o.children.slice(1,3))part.rotation.x+=car.speed*step/.326;
        o.children[3].visible=stop;
      }else car.speed=8.1;
      car.along+=car.sign*car.speed*step;
      if(car.along<0||car.along>car.length){
        car.along=MathUtils.clamp(car.along,0,car.length);
        car.sign*=-1;
      }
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
