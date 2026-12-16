import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, Object3D, Vector3 } from 'three';
import { weather } from './weather';
import { PORT_LIGHT } from './atmosphere';
import { useStore } from '../../store/useStore';

// Đèn chân lan can, mái đón khách, ki-ốt, bến phà và cầu cá.
const LAMPS = [
  ...[-13,-4,4,12,21].flatMap(x=>[[x,4.36,32],[x,4.36,39.4],[x,4.36,45]]),
  [4.28,-1.52,-26],[7.72,-.4,-14],[4.28,.73,-2],
  ...[-20,-8,4,16,28].map(x=>[x,7.9,22.6]),
  [-30,2.6,25.3], [-16,2.05,9], [-79,3.5,79],
  [-480,.63,73.2], [-504,.63,73.2], [-520,3.8,84.4], [-541,3.8,84.4],
  ...Array.from({length:9},(_,i)=>[-450+i*40,7.85,66]),
];

const bulbs = new Float32Array(LAMPS.flat());

function PortLamps({ count, time }) {
  const lights = useRef([]);
  const candidates = useMemo(() => LAMPS.map(p=>({position:new Vector3(...p),dist:0})),[]);
  useFrame(({camera})=>{
    for (const lamp of candidates) lamp.dist = lamp.position.distanceToSquared(camera.position);
    candidates.sort((a,b)=>a.dist-b.dist);
    lights.current.forEach((light,i)=>{
      if (!light) return;
      const {position} = candidates[i];
      light.position.copy(position);
      const fade = 1 - Math.min(1,candidates[i].dist / 900);
      const hall=position.y===4.36;
      light.intensity = hall ? 29*fade : (position.y < 1 ? 7 : position.y < 4 ? 21 : 92) * fade *
        (time === 'day' ? weather.cloud*.36 : time === 'sunset' ? .36 : 1);
    });
  });
  return <>
    {Array.from({length:count},(_,i)=><pointLight key={i} ref={el=>{lights.current[i]=el}}
      color="#ffbe78" distance={19} decay={2} />)}
    <points visible={time !== 'day'}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[bulbs,3]}/>
      </bufferGeometry>
      <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
        vertexShader={`
          void main(){
            vec4 p = modelViewMatrix * vec4(position,1.);
            gl_PointSize = clamp(840./max(-p.z,.1), 6., 114.);
            gl_Position = projectionMatrix*p;
          }`}
        fragmentShader={`
          void main(){
            float r = length(gl_PointCoord-.5);
            float glow = exp(-r*11.)*.68 + 1.-smoothstep(.028,.068,r);
            gl_FragColor = vec4(1.,.74,.42,glow);
          }`}/>
    </points>
  </>;
}

export function PortLighting({time,quality}) {
  const aerial = useStore(s=>s.cameraMode === 'orbit');
  const sun = useRef();
  const target = useMemo(()=>new Object3D(),[]);
  const settings = PORT_LIGHT[time];
  const haze=useMemo(()=>new Color(time==='night'?'#354862':'#93a2b0'),[time]);
  const horizon=useMemo(()=>new Color(settings.horizon),[settings]);
  const direction = useMemo(()=>new Vector3(...settings.direction).setLength(135),[settings]);
  const size = quality === 'high' ? 2048 : 1024;
  useFrame(({camera,scene})=>{
    sun.current.intensity=settings.power*(1-.89*weather.cloud);
    if(scene.fog){
      scene.fog.far=(settings.fog+(aerial?470:0))*(1-(aerial ? .38 : .83)*weather.cloud);
      scene.fog.color.copy(horizon).lerp(haze,weather.cloud);
    }
    // Bóng đi theo camera tới tận cầu cá. Làm tròn để tránh rung khi đi chậm.
    const p = camera.position;
    target.position.set(Math.round(p.x/4)*4,0,Math.round(p.z/4)*4);
    sun.current.position.copy(target.position).add(direction);
  });
  return <>
    <color attach="background" args={[settings.horizon]}/>
    <fog attach="fog" args={[settings.horizon, aerial ? 235 : 22, settings.fog+(aerial ? 470 : 0)]}/>
    <hemisphereLight args={[settings.fill,settings.bounce,settings.ambient]}/>
    <primitive object={target}/>
    <directionalLight key={size} ref={sun} target={target} color={settings.key}
      intensity={settings.power} castShadow={quality!=='low'}
      shadow-mapSize-width={size} shadow-mapSize-height={size}
      shadow-camera-near={1} shadow-camera-far={285} shadow-camera-left={-37}
      shadow-camera-right={37} shadow-camera-top={37} shadow-camera-bottom={-37}
      shadow-bias={-.00015} shadow-normalBias={.044}/>
    <PortLamps count={quality==='low'?2:4} time={time}/>
  </>;
}
