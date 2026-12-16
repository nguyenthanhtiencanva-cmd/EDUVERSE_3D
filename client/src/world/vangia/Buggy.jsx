import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { detailBuilder } from './detailGeometry';
import { Rider } from './Cruise';
import { useRide } from './ride';
import { PARK } from './trip';

function coach(){
  const {box,rod,finish}=detailBuilder();
  const teal='#086a65', navy='#183942', trim='#a8bbb9', cream='#efe7cd', leather='#9f5636';
  box(0,.32,0,1.41,.16,3.28,navy);
  box(0,.42,0,1.46,.075,3.2,teal);
  box(0,.71,1.29,1.42,.5,.62,teal);
  box(0,.98,1.27,1.46,.074,.66,cream);
  box(0,.68,-1.35,1.45,.51,.44,teal);
  box(0,.92,-1.35,1.46,.065,.45,cream);
  for(const z of [-1.62,1.65]){
    box(0,.432,z,1.56,.143,.13,navy);
    box(0,.625,z,.42,.154,.035,cream);
    for(let i=-3;i<=3;i++)box(i*.05,.625,z+Math.sign(z)*.02,.03,.066,.008,navy);
  }
  for(const z of [.075,-1.04]){
    box(0,.617,z,1.33,.34,.47,navy);
    box(0,.853,z,1.34,.125,.51,leather);
    box(0,1.152,z-.221,1.34,.59,.111,leather);
    for(let i=-6;i<=6;i++)box(i*.097,1.167,z-.16,.007,.486,.007,'#c98250');
    box(0,1.44,z-.22,1.36,.023,.115,cream);
    rod([-.67,1.25,z-.32],[.67,1.25,z-.32],.021,trim);
  }
  for(const side of [-1,1]){
    const x=.69*side;
    for(const z of [-1.42,-.28,1.26]){
      rod([x,.48,z],[x,2.114,z-(z>0?.24:0)],.033,navy);
      if(z<=0)rod([x,1.31,z],[x,1.31,z+.34],.025,trim);
    }
    rod([x,1.94,1.09],[x,1.94,-1.44],.023,trim);
    box(side*.792,.295,0,.2,.061,1.54,trim);
    box(side*.785,.326,0,.186,.013,1.51,navy);
    rod([x,1.33,1.23],[x*1.24,1.44,1.17],.019,navy);
    box(x*1.27,1.44,1.17,.13,.18,.061,navy);
    box(x*1.27,1.44,1.136,.113,.158,.013,trim);
    box(side*.536,.773,1.61,.254,.124,.039,'#fff3c0');
    box(side*.562,.723,-1.587,.201,.19,.055,'#b22b18');
    box(side*.562,.806,-1.619,.201,.046,.022,'#ffa322');
    box(side*.742,.58,-1.31,.019,.066,.48,cream);
    box(side*.742,.58,1.34,.019,.066,.52,cream);
  }
  box(0,2.1,-.12,1.62,.109,3.19,cream);
  box(0,2.04,-.12,1.632,.045,3.2,teal);
  for(let i=-4;i<=4;i++)box(.155*i,2.165,-.12,.138,.013,2.64,'#264054');
  rod([.34,.746,1],[.34,1.11,.565],.045,navy);
  return finish();
}

function Wheel({x,z,motion}){
  const spin=useRef(),axle=useRef();
  useFrame(()=>{
    if(motion){
      spin.current.rotation.x=motion.roll;
      if(z>0)axle.current.rotation.y=-motion.steer;
    }
  });
  return <group position={[x,.305,z]} ref={axle}>
    <group ref={spin}>
      <mesh rotation-z={Math.PI/2} castShadow><cylinderGeometry args={[.298,.298,.215,32]}/><meshStandardMaterial color="#20242a"/></mesh>
      <mesh rotation-z={Math.PI/2}><cylinderGeometry args={[.179,.179,.227,24]}/><meshStandardMaterial color="#c1c9c2" metalness={.48} roughness={.29}/></mesh>
      {[0,1,2].map(i=><mesh key={i} rotation-x={i*Math.PI/3}><boxGeometry args={[.234,.043,.267]}/><meshStandardMaterial color="#26333d"/></mesh>)}
    </group>
  </group>;
}
export function Buggy({motion,parked=false}){
  const geometry=useMemo(coach,[]);
  const wheel=useRef(), roof=useRef();
  useFrame(()=>{
    if(!motion)return;
    wheel.current.rotation.z=motion.steer*3;
    roof.current.visible=!parked && useRide.getState().onboard;
  });
  return <group name="VinhThucEV" position={motion?[0,0,0]:PARK}>
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors metalness={.19} roughness={.44}/>
    </mesh>
    <mesh position={[0,1.52,1.15]} rotation-x={-.181}>
      <boxGeometry args={[1.34,1.032,.015]}/><meshStandardMaterial color="#8adbeb" transparent opacity={.16} metalness={.2} depthWrite={false}/>
    </mesh>
    <group position={[.34,1.11,.56]} rotation-x={.59}>
      <group ref={wheel}>
        <mesh><torusGeometry args={[.187,.019,8,30]}/><meshStandardMaterial color="#28353a"/></mesh>
        <mesh><boxGeometry args={[.36,.06,.045]}/><meshStandardMaterial color="#253336"/></mesh>
      </group>
    </group>
    {[-1,1].map(i=><React.Fragment key={i}>
      <Wheel x={.702*i} z={1.132} motion={motion}/><Wheel x={.702*i} z={-1.132} motion={motion}/>
      <mesh position={[.536*i,.78,1.64]}><boxGeometry args={[.195,.079,.017]}/><meshBasicMaterial color="#fff4c8"/></mesh>
    </React.Fragment>)}
    <mesh rotation-x={-Math.PI/2} position-y={.022}>
      <planeGeometry args={[1.58,3.22]}/><meshBasicMaterial side={DoubleSide} transparent opacity={.24} color="#10212a" depthWrite={false}/>
    </mesh>
    {motion && <>
      {!parked && <Rider position={[.34,.41,.079]}/>}
      <Rider guest position={[-.34,.41,-1.03]}/>
      <group ref={roof}><pointLight position={[0,1.06,4]} intensity={6} color="#ffe8b2" distance={7}/></group>
    </>}
  </group>;
}
