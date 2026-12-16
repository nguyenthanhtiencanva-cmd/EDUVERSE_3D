import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { CanvasTexture, Color, DoubleSide, Object3D, SRGBColorSpace, Vector3 } from 'three';
import { MODEL_URLS } from '../models';
import { useStore } from '../../store/useStore';
import { controls, driveStep, road, roadHeading, newDrive, useRide, ROAD_END } from './ride';
import { BEACHES } from './islandTerrain';
import { advanceFleet, assistTraffic, beginParking, fleet, mergeClear, parkStep } from './mobility';
import { IslandTraffic } from './IslandTraffic';
import { BeachWalk } from './BeachWalk';
import { coastalRoad } from './coast';
import { weather } from './weather';
import { Palms } from './PortDetails';
import { Buggy } from './Buggy';
import { dressPort } from './surfaces';

function shrubSurface(shader,grain){
  shader.uniforms.leaves=grain;
  shader.vertexShader='varying vec3 crown;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    crown=position;
    transformed *= 1.+.13*sin(8.*position.y+position.x*6.)+.08*cos(13.*position.z);
  `);
  shader.fragmentShader='varying vec3 crown; uniform sampler2D leaves;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 coords=crown.xz+crown.y*vec2(.51,-.71);
    vec4 n=texture2D(leaves,coords*.18);
    float tip=smoothstep(.26,.67,n.b+.15*(n.g-.5));
    diffuseColor.rgb*=mix(vec3(.31,.36,.28),vec3(1.48,1.36,.95),tip)
       *(.47+.68*smoothstep(-.2,.93,crown.y));
  `);
}

function RoadSign({s,text}){
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=768;
    canvas.height=176;
    const c=canvas.getContext('2d');
    c.fillStyle='#075349';
    c.fillRect(0,0,768,176);
    c.strokeStyle='#f9edbb';
    c.lineWidth=6;
    c.strokeRect(10,10,748,156);
    c.font='bold 63px Arial';
    c.fillStyle='#fffcec';
    c.textAlign='center';
    c.fillText(text,384,111,714);
    const map=new CanvasTexture(canvas);
    map.colorSpace=SRGBColorSpace;
    return map;
  },[text]);
  useLayoutEffect(()=>()=>texture.dispose(),[texture]);
  return <group position={road(s,5.4)} rotation-y={-Math.PI/2-roadHeading(s)}>
    <mesh position-y={1.2}><cylinderGeometry args={[.063,.063,3,8]}/><meshStandardMaterial color="#858c91"/></mesh>
    <mesh position-y={2.61}><planeGeometry args={[3.66,.84]}/><meshBasicMaterial map={texture}/></mesh>
  </group>;
}

function Landscape({uniforms}){
  const low=useStore(s=>s.quality==='low');
  const {scene}=useGLTF(MODEL_URLS.lighthouseLandscape);
  const tower=useMemo(()=>scene.clone(true),[scene]);
  const {geo,palms,shrubs}=useMemo(coastalRoad,[]);
  const ref=useRef();
  const ground=useRef();
  useLayoutEffect(()=>dressPort(ground.current,uniforms),[uniforms]);
  useLayoutEffect(()=>{
    const obj=new Object3D(), color=new Color();
    shrubs.forEach(([x,y,z,h],i)=>{
      obj.position.set(x,y,z);
      obj.rotation.y=i*2.42;
      obj.scale.set(h*1.12,h*1.32,h);
      obj.updateMatrix();
      ref.current.setMatrixAt(i,obj.matrix);
      ref.current.setColorAt(i,color.set(['#395e39','#66812e','#42672d','#7b973e','#1e5846'][i%5]));
    });
    ref.current.computeBoundingSphere();
    ref.current.instanceMatrix.needsUpdate=true;
    ref.current.instanceColor.needsUpdate=true;
    return ()=>geo.dispose();
  },[geo,shrubs]);
  return <>
    <mesh ref={ground} geometry={geo} receiveShadow castShadow={!low}>
      <meshStandardMaterial name="MAT_Mat_duong_dao" vertexColors side={DoubleSide} roughness={.88}/>
    </mesh>
    <instancedMesh ref={ref} args={[undefined,undefined,shrubs.length]} receiveShadow castShadow={!low}>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.91}
        key={uniforms.grain.value.uuid} onBeforeCompile={shader=>shrubSurface(shader,uniforms.grain)}/>
    </instancedMesh>
    <Palms low={low} spots={palms}/>
    {BEACHES.map(({station,key,name})=><React.Fragment key={key}>
      <RoadSign s={station-90} text={name.toUpperCase()+' ↑'}/>
      <RoadSign s={station-49} text={name.toUpperCase()+' →'}/>
    </React.Fragment>)}
    <RoadSign s={BEACHES[1].station+81} text="HẢI ĐĂNG ↑"/>
    <RoadSign s={ROAD_END-14} text="BÃI ĐỖ XE"/>
    <primitive object={tower} rotation-y={-Math.PI/2} position={road(ROAD_END+61)} scale={.84}/>
  </>;
}

export function IslandDrive({uniforms}){
  const vehicle=useRef(), time=useRef(0);
  const car=useMemo(()=>{
    const {distance,walking}=useRide.getState();
    return {...newDrive(),s:distance,offset:walking?5.16:1.48};
  },[]);
  const cars=useMemo(fleet,[]);
  const walking=useRide(s=>s.walking);
  const parking=useRef(null);
  const eye=useMemo(()=>new Vector3(),[]), look=useMemo(()=>new Vector3(),[]);
  useFrame(({camera},dt)=>{
    const state=useRide.getState();
    const {paused,onboard}=state;
    const delta=paused?0:Math.min(.2,dt);
    let warning=false;
    if(state.parking && !parking.current){
      parking.current=beginParking(car);
      if(state.parking==='leave')parking.current={to:car.s,seconds:0};
      if(!parking.current)useRide.setState({parking:false});
    }
    for(let t=delta;t>0;t-=1/60){
      const step=Math.min(1/60,t);
      advanceFleet(cars,car,step,weather.wet);
      if(parking.current){
        const leaving=state.parking==='leave';
        if(leaving && !parking.current.seconds && !mergeClear(car.s,cars)){
          warning=true;
          continue;
        }
        if(parkStep(car,parking.current,step,leaving)){
          parking.current=null;
          controls.clear();
          useRide.setState({walking:!leaving,parking:false,speed:0,distance:car.s,carDistance:0,nearTraffic:false});
          break;
        }
      }else if(!state.walking){
        driveStep(car,controls,step,weather.wet);
        warning=assistTraffic(car,cars,step)||warning;
      }
    }
    const {s,offset,speed,angle}=car;
    const p=vehicle.current;
    p.position.fromArray(road(s,offset));
    const grade=(road(s+1.2,offset)[1]-road(s-1.2,offset)[1])/2.4;
    p.rotation.set(-Math.atan(grade),Math.PI/2-roadHeading(s)-angle,car.steer*speed*.012,'YXZ');
    p.userData.speed=paused?0:Math.abs(speed);
    if(walking)return;
    if(onboard){
      eye.set(.28,1.591,.17);
      look.set(.28,.07,14);
      p.localToWorld(eye);
      p.localToWorld(look);
    }else{
      const gap=(6.7+Math.abs(speed)*.084)*Math.max(1,.79/camera.aspect);
      eye.fromArray(road(s-gap,offset));
      eye.y+=3.51;
      look.fromArray(road(s+4,offset));
      look.y+=1.17;
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    time.current+=delta;
    if(time.current>.08){
      useRide.setState({distance:s,speed,nearTraffic:warning});
      time.current=0;
    }
  });
  return <>
    <Landscape uniforms={uniforms}/>
    <IslandTraffic fleet={cars}/>
    <group name="ElectricDrive" ref={vehicle}><Buggy motion={car} parked={walking}/></group>
    {walking && <BeachWalk car={car}/>}
  </>;
}
