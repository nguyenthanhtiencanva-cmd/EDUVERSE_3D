import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferGeometry,Float32BufferAttribute,MathUtils,Vector3} from 'three';
import {bobber} from './islandLife';
import {seaHeight} from '../vangia/atmosphere';
import {detailBuilder} from '../vangia/detailGeometry';

function tackle(){
  const {rod,finish}=detailBuilder();
  rod([0,0,-.46],[0,0,.24],.031,'#a57b4c',.027,10);
  rod([0,0,.23],[0,0,1.61],.023,'#174648',.011,10);
  rod([0,0,1.61],[0,0,2.83],.012,'#303743',.0045,8);
  for(const z of [.19,.23,.27,1.6,1.66,2.78,2.81]){
    const size=z>2?.008:z>1?.015:.032;
    rod([0,0,z],[0,0,z+.03],size,'#f5b445',size,10);
  }
  rod([0,0,.13],[0,-.108,.13],.014,'#262c37');
  rod([0,-.089,.06],[0,-.089,.194],.061,'#42838d',.061,14);
  return finish();
}
export function Angling({p,land}){
  const root=useRef(),rod=useRef(),float=useRef(),fish=useRef();
  const pole=useMemo(tackle,[]);
  const tip=useMemo(()=>new Vector3(),[]);
  const line=useMemo(()=>{
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(new Float32Array(3*21),3));
    return g;
  },[]);
  useLayoutEffect(()=>()=>{line.dispose();pole.dispose();},[line,pole]);
  useFrame(()=>{
    const c=p.cast;
    root.current.visible=!!c;
    if(!c)return;
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),t=p.seconds;
    const pulling=c.phase==='reel',dip=c.phase==='bite';
    const tug=pulling?Math.exp(-6*(c.age-c.last)):0;
    const fly=MathUtils.smoothstep(c.age,0,.81);
    const {x,z}=bobber(p);
    const water=p.clock.tide+seaHeight(x,z,t);
    const y=water+(1-fly)*(2+Math.sin(fly*Math.PI)*4)+.046+(dip?-.15+.076*Math.sin(t*24):.16*tug);
    rod.current.position.set(p.x-.36*cos+.51*sin,land.height(p.x,p.z)+1.161,p.z+.36*sin+.51*cos);
    rod.current.rotation.set(.06-.94*(1-fly)-.28*tug+.015*Math.sin(2*t),p.yaw+.079,0,'YXZ');
    tip.set(0,0,2.83).applyQuaternion(rod.current.quaternion).add(rod.current.position);
    float.current.position.set(x,y,z);
    float.current.rotation.z=.16*Math.sin(3*t)+(dip?.56:0);
    fish.current.visible=pulling;
    fish.current.position.set(x,water-.13+.18*tug,z);
    fish.current.rotation.y=p.yaw+Math.sin(t*8)*.57;
    const a=line.attributes.position;
    for(let i=0;i<a.count;i++){
      const k=i/(a.count-1);
      a.setXYZ(i,tip.x+(x-tip.x)*k,tip.y+(y-tip.y)*k-.33*Math.sin(Math.PI*k)*(pulling?.19:1),tip.z+(z-tip.z)*k);
    }
    a.needsUpdate=true;
  });
  return <group name="ShoreFishing" ref={root}>
    <mesh ref={rod} geometry={pole}>
      <meshStandardMaterial vertexColors roughness={.34}/>
      <mesh position={[0,-.089,.074]} rotation-x={1.571}>
        <cylinderGeometry args={[.065,.065,.068,18]}/><meshStandardMaterial color="#385c67"/>
      </mesh>
      <mesh position={[0,-.089,.039]}><torusGeometry args={[.051,.007,6,20]}/><meshStandardMaterial color="#f2ae52"/></mesh>
    </mesh>
    <line geometry={line} frustumCulled={false}><lineBasicMaterial transparent opacity={.79} color="#f2f9e5"/></line>
    <group ref={float}>
      <mesh scale={[1,1.49,1]}><sphereGeometry args={[.144,14,10]}/><meshBasicMaterial color="#ff4127"/></mesh>
      <mesh><cylinderGeometry args={[.149,.149,.072,14]}/><meshBasicMaterial color="#fffada"/></mesh>
      <mesh position-y={.246}><cylinderGeometry args={[.023,.03,.29,8]}/><meshBasicMaterial color="#ffbd1c"/></mesh>
    </group>
    <group ref={fish}>
      <mesh scale={[.104,.142,.392]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#81acb9"/></mesh>
      <mesh position-z={.396} rotation-x={-1.57} scale-x={.3}><coneGeometry args={[.16,.28,8]}/><meshStandardMaterial color="#426374"/></mesh>
    </group>
  </group>;
}
