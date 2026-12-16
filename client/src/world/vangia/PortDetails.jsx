import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, DoubleSide, Object3D, SRGBColorSpace } from 'three';
import { useStore } from '../../store/useStore';
import { coconutTree, PALMS, terminalDetails, terminalLights } from './detailGeometry';
import { weather } from './weather';

function wayfinding(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';
  ctx.fillStyle='#0a3544';
  ctx.fillRect(0,0,2048,256);
  ctx.fillStyle='#efbd5f';
  ctx.fillRect(0,246,2048,10);
  const titles=['←     PHÒNG VÉ','SẢNH HÀNH KHÁCH','LỐI RA BẾN     →'];
  const english=['TICKETS','PASSENGER HALL','BOARDING'];
  titles.forEach((title,i)=>{
    const x=(i+.5)*2048/3;
    ctx.fillStyle='white';
    ctx.font='bold 52px Arial';
    ctx.fillText(title,x,114);
    ctx.fillStyle='#ffdc96';
    ctx.font='bold 32px Arial';
    ctx.fillText(english[i],x,179);
    if(i)ctx.fillRect(i*2048/3,54,2,148);
  });
  const tex=new CanvasTexture(canvas);
  tex.colorSpace=SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

export function Terminal() {
  const time = useStore(s=>s.timeOfDay);
  const details=useMemo(terminalDetails,[]);
  const lights=useMemo(terminalLights,[]);
  const signage=useMemo(wayfinding,[]);
  useEffect(()=>()=>{details.dispose();lights.dispose();signage.dispose();},[details,lights,signage]);
  return <>
    <mesh geometry={details} castShadow receiveShadow name="VanGiaTerminal">
      <meshStandardMaterial vertexColors roughness={.56} />
    </mesh>
    <mesh geometry={lights}>
      <meshStandardMaterial vertexColors emissive="#ffbe6a" emissiveIntensity={time === 'day' ? .09 : 2.3}/>
    </mesh>
    <mesh position={[4,3.91,22.64]} rotation-y={Math.PI}>
      <planeGeometry args={[9.6,1.2]}/>
      <meshBasicMaterial map={signage} toneMapped={false}/>
    </mesh>
  </>;
}

export function Palms({low,spots=PALMS}) {
  const mesh=useRef();
  const geometry=useMemo(()=>coconutTree(low),[low]);
  const wind=useMemo(()=>({value:0}),[]);
  React.useLayoutEffect(()=>{
    const obj=new Object3D();
    spots.forEach((spot,i)=>{
      const [x,y,z,h]=spots===PALMS ? [spot[0],i<4 ? .56 : 0,spot[1],spot[2]] : spot;
      obj.position.set(x,y,z);
      obj.rotation.y=i*2.38;
      obj.scale.setScalar(h);
      obj.updateMatrix();
      mesh.current.setMatrixAt(i,obj.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate=true;
    mesh.current.computeBoundingSphere();
    return ()=>geometry.dispose();
  },[geometry,spots]);
  useFrame((_,delta)=>{wind.value+=Math.min(.1,delta)*(1+weather.rain*.86);});
  function leaves(shader){
    shader.uniforms.harborWind=wind;
    shader.vertexShader='uniform float harborWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float sway = smoothstep(4.3,6.5,position.y);
      float gust = harborWind*1.8+instanceMatrix[3].x*.45;
      transformed.x += sway*(.085*sin(gust)+.035*sin(gust*2.3+position.z));
      transformed.y += smoothstep(.32,2.6,length(position.xz-vec2(.66,.3)))*.092*sin(gust+position.z*1.6);`);
  }
  return <instancedMesh ref={mesh} name="VanGiaPalms" args={[geometry,undefined,spots.length]} castShadow={!low} receiveShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.85} onBeforeCompile={leaves}/>
  </instancedMesh>;
}
