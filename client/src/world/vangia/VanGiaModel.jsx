import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {pontoonFenders} from '../roam/harborGeometry';
import { BackSide, DoubleSide, Vector3 } from 'three';
import { dressPort } from './surfaces';
import { PORT_PEOPLE } from './people';
import { atmosphereUniforms, harborTexture, skyVertex, skyFragment } from './atmosphere';
import { PortWater } from './PortWater';
import { Terminal } from './PortDetails';
import { Hall } from './Hall.jsx';
import { Weather } from './Weather.jsx';
import { useGLTF } from '@react-three/drei';
import { MODEL_URLS } from '../models';
import { buildPortCollision } from './portCollision';
import { useStore } from '../../store/useStore';
import { attachVanGiaCart, VAN_GIA_OFFSET } from './layout';

// Mặt nước, đáy biển, đồi, mặt bến, mặt đường, gạch lát, vạch sơn và đèn không cần đổ bóng (chỉ nhận bóng).
const NO_SHADOW_CAST = /^MAT_(Nuoc_bien|Day_bien|Co_doi|Be_tong$|Gach_lat|Mat_duong|Vach_|Den_sang)/;

export function VanGiaModel({children}) {
  const { scene } = useGLTF(MODEL_URLS.vanGia);
  const { scene: cart } = useGLTF(MODEL_URLS.xeDayHang);
  const time = useStore(s => s.timeOfDay);
  const quality = useStore(s => s.quality);
  const bumpers=useMemo(pontoonFenders,[]);
  useLayoutEffect(()=>()=>bumpers.dispose(),[bumpers]);
  const noise = useMemo(()=>harborTexture(quality==='low'?256:quality==='medium'?512:1024),[quality]);
  const uniforms = useMemo(()=>({
    ...atmosphereUniforms(noise,'day'),
    feet:{ value: Array.from({length:1+PORT_PEOPLE.length},()=>new Vector3(0,1000,0)) },
  }),[noise]);
  useLayoutEffect(()=>{
    const palette = atmosphereUniforms(noise,time);
    for (const key of Object.keys(palette)) {
      if (!['seconds','cloudCover','rainfall','wetness'].includes(key)) uniforms[key].value = palette[key].value;
    }
  },[noise,time,uniforms]);
  const world = useThree(state=>state.scene);
  useLayoutEffect(()=>{
    const names = ['Vinh_Thuc_Tourist', ...PORT_PEOPLE.map(p=>'Port_'+p.id)];
    names.forEach((name,i)=>{
      const actor = world.getObjectByName(name);
      if (actor) uniforms.feet.value[i] = actor.position;
    });
    return dressPort(scene,uniforms);
  },[scene,uniforms,world]);
  useFrame(({clock})=>{uniforms.seconds.value = clock.elapsedTime;});
  useEffect(()=>()=>noise.dispose(),[noise]);

  useEffect(() => {
    scene.position.copy(VAN_GIA_OFFSET);
    // Xe đẩy bán hàng (3DLabTools) gắn vào cảnh trước khi dựng lưới va chạm, để không đi xuyên qua xe.
    attachVanGiaCart(scene, cart);
    scene.traverse((child) => {
      if (!child.isMesh) return;
      const name = child.material?.name || '';
      if (name === 'MAT_Nuoc_bien') child.visible = false;
      child.castShadow = !NO_SHADOW_CAST.test(name);
      child.receiveShadow = !/^MAT_(Nuoc_bien|Day_bien)/.test(name);
    });
    return buildPortCollision(scene);
  }, [scene, cart]);

  // Đèn đường sáng rõ hơn vào ban đêm.
  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && child.material?.name === 'MAT_Den_sang') child.material.emissiveIntensity = time === 'day' ? .2 : 4;
    });
  }, [scene, time]);

  return <>
    <primitive object={scene} />
    <Terminal/>
    <mesh geometry={bumpers} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.85} side={DoubleSide}/>
    </mesh>
    <Hall uniforms={uniforms}/>
    <Weather quality={quality} uniforms={uniforms}/>
    <mesh frustumCulled={false} renderOrder={3}>
      <sphereGeometry args={[1,32,16]} />
      <shaderMaterial uniforms={uniforms} vertexShader={skyVertex}
        fragmentShader={skyFragment} side={BackSide} depthWrite={false} />
    </mesh>
    <PortWater quality={quality} uniforms={uniforms}/>
    {children?.(uniforms)}
  </>;
}
