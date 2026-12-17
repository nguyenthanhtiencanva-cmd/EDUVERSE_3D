import React,{useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Vector3} from 'three';
import {swell} from './surf';

// Track actual extremities after the animation mixer has posed the skin.
// A fixed-size ring buffers spray in world space so it cannot follow the camera.
function sprayPool(limit){
  const xyz=new Float32Array(limit*3);
  const velocity=new Float32Array(limit*3);
  const born=new Float32Array(limit).fill(-10);
  const history=new WeakMap();
  let cursor=0;
  const point=new Vector3();
  function sample(avatar,p,land){
    if(!avatar)return;
    if(!history.has(avatar)){
      history.set(avatar,['LeftHand','RightHand','LeftFoot','RightFoot'].map(name=>({
        joint:avatar.body.getObjectByName(name),time:-1,hit:-1,level:0
      })));
    }
    for(const limb of history.get(avatar)){
      limb.joint.getWorldPosition(point);
      const {x,y,z}=point,t=p.seconds;
      const line=p.clock.tide+swell(x,z,p,land);
      const level=y-line;
      const dt=t-limb.time;
      if(dt>0&&dt<.25&&t-limb.hit>.23&&level<=.045&&limb.level>.045&&line-land.height(x,z)>.018){
        const impact=Math.min(1,(limb.level-level)/dt*.53);
        limb.hit=t;
        p.wakes.push({x,z,time:t,strength:.105+.17*impact,limb:true});
        if(p.wakes.length>24)p.wakes.shift();
        for(let j=0;j<4+7*impact;j++){
          const k=cursor++%limit,a=j*2.4+t*10,v=.32+impact*(.66+.52*Math.cos(j*17));
          born[k]=t;
          xyz[3*k]=x;xyz[3*k+1]=line+.027;xyz[3*k+2]=z;
          velocity[3*k]=Math.sin(a)*v;
          velocity[3*k+1]=.62+impact*(1.21+.76*Math.sin(j*27));
          velocity[3*k+2]=Math.cos(a)*v;
        }
      }
      limb.time=t;limb.level=level;
    }
  }
  return {xyz,velocity,born,sample};
}
export function Splashes({p,land,quality}){
  const geometry=useRef();
  const pool=useMemo(()=>sprayPool(quality==='low'?48:144),[quality]);
  const uniforms=useMemo(()=>({now:{value:0},light:{value:1}}),[]);
  useFrame(()=>{
    if(p.paused)return;
    pool.sample(p.swimmer,p,land);
    for(const g of p.bathers??[]){
      if(Math.hypot(p.x-g.x,p.z-g.z)<24)pool.sample(g.avatar,p,land);
    }
    uniforms.now.value=p.seconds;uniforms.light.value=.26+.74*p.clock.day;
    for(const a of Object.values(geometry.current.attributes))a.needsUpdate=true;
  },-.25);
  return <points name="SwimSpray" frustumCulled={false} renderOrder={2}>
    <bufferGeometry ref={geometry} key={pool.born.length}>
      <bufferAttribute attach="attributes-position" args={[pool.xyz,3]}/>
      <bufferAttribute attach="attributes-velocity" args={[pool.velocity,3]}/>
      <bufferAttribute attach="attributes-born" args={[pool.born,1]}/>
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
      vertexShader={`
        attribute float born;
        attribute vec3 velocity;
        uniform float now;
        varying float alpha;
        void main(){
          float t=now-born;
          alpha=1.-smoothstep(.09,.49,t);
          if(t>.49||t<0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          vec3 p=position+t*velocity-vec3(0.,4.905*t*t,0.);
          vec4 eye=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(17.*alpha/max(.01,-eye.z),1.,6.);
        }
      `}
      fragmentShader={`
        uniform float light;
        varying float alpha;
        void main(){
          float edge=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vec3(.84,.97,1.)*light,alpha*.81*(1.-smoothstep(.14,.5,edge)));
          #include <colorspace_fragment>
        }
      `}/>
  </points>;
}
