import React, { useMemo, useRef } from 'react';
import { CloudRain, CloudSun, Sun, RefreshCw } from 'lucide-react';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../../store/useStore';
import { weather, stepWeather } from './weather';

const MODES={
  auto:['Tự động',RefreshCw,'rain'],
  rain:['Mưa',CloudRain,'cloud'],
  cloud:['Nhiều mây',CloudSun,'clear'],
  clear:['Trời quang',Sun,'auto'],
};

export function WeatherButton(){
  const mode=useStore(s=>s.portWeather);
  const [title,Icon,next]=MODES[mode];
  const label='Thời tiết · '+title+' — Chuyển sang '+MODES[next][0];
  return <button type="button" title={label} aria-label={label}
    onClick={()=>useStore.setState({portWeather:next})}
    className={'rounded-xl p-1.5 '+(mode==='auto'?'text-cyan-200 hover:bg-white/10':'bg-cyan-200 text-slate-900')}>
    <Icon size={16}/>
  </button>;
}

export function Weather({uniforms,quality}){
  const drops=useRef(), elapsed=useRef(0);
  const seeds=useMemo(()=>{
    const count=quality==='low'?1300:quality==='high'?5200:3000;
    const arr=new Float32Array(6*count);
    for(let i=0;i<arr.length;i+=6){
      arr[i]=arr[i+3]=Math.random()*35;
      arr[i+1]=arr[i+4]=Math.random()*19;
      arr[i+2]=arr[i+5]=Math.random()*35;
    }
    return arr;
  },[quality]);
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.15);
    elapsed.current+=dt;
    stepWeather(weather,useStore.getState().portWeather,elapsed.current,dt);
    uniforms.cloudCover.value=weather.cloud;
    uniforms.wetness.value=weather.wet;
    uniforms.rainfall.value=weather.rain;
    drops.current.visible=weather.rain>.005;
  },-2);
  return <lineSegments ref={drops} name="VanGiaRain" frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[seeds,3]}/></bufferGeometry>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false}
      vertexShader={`
        uniform float seconds, rainfall;
        varying float alpha;
        void main(){
          float head=float(gl_VertexID%2);
          vec3 velocity=vec3(2.3+sin(seconds*.57),-13.-fract(position.x)*5.,.85);
          vec3 span=vec3(35.,19.,35.);
          vec3 p=cameraPosition+mod(position+seconds*vec3(2.4,velocity.y,.85)-cameraPosition,span)-vec3(17.5,6.,17.5);
          bool roof=(p.x>-26. && p.x<34. && p.z>22. && p.z<50. && p.y<10.4)
            || (p.x>-34.5 && p.x< -27.5 && p.z>24.4 && p.z<30. && p.y<2.55);
          alpha=roof ? 0. : rainfall*(.13+.36*head)*(1.-smoothstep(8.,17.,distance(cameraPosition,p)));
          gl_Position=projectionMatrix*viewMatrix*vec4(p+velocity*head*.019,1.);
        }`}
      fragmentShader={`varying float alpha;
        void main(){gl_FragColor=vec4(.69,.82,.9,alpha);}`}/>
  </lineSegments>;
}
