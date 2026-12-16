import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import { useStore } from '../../store/useStore';
import { ENTRIES, hallGlass, hallLamps, hallShell } from './hall';
import { dressPort } from './surfaces';
import { nearDoor } from './passengers';

function signTexture(type) {
  const el=document.createElement('canvas');
  el.width=2048;
  el.height=type==='mural'||type==='waiting'?512:160;
  const c=el.getContext('2d');
  c.fillStyle='#07384a';
  c.fillRect(0,0,el.width,el.height);
  c.textAlign='center';
  const label=(text,x,y,size,color='#fff8df')=>{
    c.fillStyle=color;
    c.font='bold '+size+'px Arial';
    c.fillText(text,x,y);
  };
  if(type==='waiting'){
    label('SẢNH CHỜ',1024,218,143);
    label('P A S S E N G E R    L O U N G E',1024,327,55,'#92ded7');
    c.fillStyle='#ffcc74';c.fillRect(815,397,418,9);
  } else if(type==='mural'){
    const gradient=c.createLinearGradient(0,0,0,512);
    gradient.addColorStop(0,'#0e586b');gradient.addColorStop(1,'#eaac69');
    c.fillStyle=gradient;c.fillRect(0,0,2048,512);
    c.fillStyle='#ffde97';c.beginPath();c.arc(354,221,119,0,2*Math.PI);c.fill();
    for(let i=0;i<4;i++){
      c.fillStyle=['#478182','#246770','#125464','#07384a'][i];
      c.beginPath();c.moveTo(0,512);
      for(let x=0;x<=2048;x+=4)c.lineTo(x,244+i*65+56*Math.sin(.006*x+i)+23*Math.cos(.018*x+i*2));
      c.lineTo(2048,512);c.fill();
    }
    label('VẠN GIA',1050,264,132);
    label('Đ Ả O    V Ĩ N H    T H Ự C',1050,339,37);
    c.fillStyle='#ffefc4';
    for(const [x,y] of [[186,419],[1674,371],[1830,404]]){
      c.beginPath();c.moveTo(x,y);c.lineTo(x+66,y-129);c.lineTo(x+65,y);c.fill();
      c.beginPath();c.moveTo(x+74,y);c.lineTo(x+74,y-90);c.lineTo(x+118,y);c.fill();
      c.fillRect(x-10,y+7,140,8);
    }
  } else {
    const words=type==='ticket'?['01   VÉ CA NÔ','02   VÉ NGẮM VỊNH','03   VÉ PHÀ']:['LỐI RA BẾN   ↑'];
    words.forEach((word,i)=>label(word,2048*(i+.5)/words.length,102,words.length===1?96:65));
    c.fillStyle='#e6a43d';c.fillRect(0,147,2048,13);
  }
  const map=new CanvasTexture(el);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return map;
}

function Sign({type,position,width,height,angle=Math.PI}){
  const texture=useMemo(()=>signTexture(type),[type]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <mesh position={position} rotation-y={angle}>
    <planeGeometry args={[width,height]}/>
    <meshBasicMaterial toneMapped={false} map={texture}/>
  </mesh>;
}

function SlidingDoor({x}){
  const panels=useRef([]);
  useFrame(({camera},dt)=>{
    const s=useStore.getState();
    const [px,py,pz]=s.playerPosition;
    const near=(a,b,c)=>Math.abs(a-x)<3.25 && Math.abs(b)<4 && Math.abs(c-27.7)<4.7;
    const open=nearDoor(x) || (s.cameraMode==='fps' && (near(px,py,pz)||near(camera.position.x,camera.position.y,camera.position.z)));
    panels.current.forEach((panel,i)=>{
      if(panel) panel.position.x=MathUtils.damp(panel.position.x,(i?1:-1)*(open?3.81:1.25),11,dt);
    });
  });
  return <group position={[x,1.5,27.48]} name={'Door_'+x}>
    {[-1,1].map((side,i)=><group key={side} ref={o=>panels.current[i]=o} position-x={side*1.25}>
      <mesh><boxGeometry args={[2.49,2.89,.055]}/><meshStandardMaterial color="#5992a4" roughness={.18} transparent opacity={.46} depthWrite={false}/></mesh>
      <mesh position-x={-side*1.21}><boxGeometry args={[.08,2.88,.1]}/><meshStandardMaterial color="#21404a"/></mesh>
      <mesh position-y={-.35}><boxGeometry args={[2.5,.065,.082]}/><meshStandardMaterial color="#ffdea5"/></mesh>
    </group>)}
    <Sign type="exit" angle={0} position={[0,1.96,.82]} width={5.3} height={.6}/>
  </group>;
}

export function Hall({uniforms}) {
  const ref=useRef();
  const [shell,glass,lamps]=useMemo(()=>[hallShell(),hallGlass(),hallLamps()],[]);
  useLayoutEffect(()=>dressPort(ref.current,uniforms),[uniforms]);
  return <group name="VanGiaHall">
    <group ref={ref}>
      <mesh geometry={shell} castShadow receiveShadow><meshStandardMaterial name="MAT_Sanh" vertexColors roughness={.6}/></mesh>
      <mesh geometry={glass} castShadow receiveShadow><meshStandardMaterial name="MAT_Kinh" vertexColors/></mesh>
      <mesh position={[4,.039,38.05]} receiveShadow>
        <boxGeometry args={[51.85,.09,20.3]}/>
        <meshStandardMaterial name="MAT_Da_sanh" color="#e1d6bf"/>
      </mesh>
    </group>
    <mesh geometry={lamps}><meshBasicMaterial toneMapped={false} color="#fff7d4"/></mesh>
    <Sign type="mural" position={[4,2.6,47.11]} width={15.7} height={3.92}/>
    <Sign type="ticket" position={[4,3.43,42.26]} width={13.06} height={.91}/>
    {[-1,1].map(side=><Sign key={side} type="waiting" angle={-side*Math.PI/2}
      position={[4+25.37*side,2.44,38]} width={10.45} height={2.61}/>)}
    {ENTRIES.map(x=><SlidingDoor key={x} x={x}/>)}
  </group>;
}
