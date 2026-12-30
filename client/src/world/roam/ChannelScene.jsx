import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,MathUtils,Object3D} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {weather} from '../vangia/weather';
import {coaster,workboat} from './harborGeometry';
import {passingFleet,vesselAt} from './channelLife';
import {swell} from './surf';
import {dist} from './island';

function seabird(){
  const g=detailBuilder(),white='#f4f0e3';
  g.rod([0,0,-.25],[0,.021,.17],.04,white,.087,9);
  g.rod([0,.021,.17],[0,.08,.255],.087,white,.054,9);
  g.rod([0,.082,.24],[0,.064,.37],.031,'#cd7b29',.005);
  g.tri([-.104,-.03,-.368],[.104,-.03,-.368],[0,0,-.103],white);
  for(const s of [-1,1]){
    const a=[0,.015,.14],b=[.35*s,.15,.12],c=[.45*s,.12,-.041],d=[0,0,-.143];
    g.quad(a,b,c,d,'#e4e6e3');
    g.quad(b,[.664*s,.048,-.052],[.63*s,.033,-.145],c,'#b9c6cb');
    g.tri([.664*s,.048,-.052],[.806*s,.029,-.202],[.63*s,.033,-.145],'#2b333f');
  }
  return g.finish();
}
function Flock({p}){
  const ref=useRef(),o=useMemo(()=>new Object3D(),[]);
  const geometry=useMemo(seabird,[]);
  useLayoutEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(({camera})=>{
    ref.current.visible=p.mode==='passenger'&&p.clock.day>.18&&weather.rain<.67;
    if(!ref.current.visible)return;
    const t=p.seconds;
    for(let i=0;i<12;i++){
      const phase=i*3.79,a=.18*t+.47*i,r=12+i%4*3.8;
      const side=Math.sin(a)*r,along=10+Math.cos(a)*18;
      const x=side*Math.cos(p.yaw)+along*Math.sin(p.yaw);
      const z=along*Math.cos(p.yaw)-side*Math.sin(p.yaw);
      o.position.set(p.x+x,5.3+.79*(i%6)+1.4*Math.sin(t*.72+phase),p.z+z);
      // Let the flock climb past an orbiting camera instead of crossing its near plane.
      const range=dist(camera.position,o.position);
      o.position.y+=Math.max(0,camera.position.y+4.4-o.position.y)*(1-MathUtils.smoothstep(range,3,10));
      const yaw=p.yaw+Math.atan2(r*.18*Math.cos(a),p.speed-3.24*Math.sin(a));
      o.rotation.set(.062*Math.sin(phase+t),yaw,.22*Math.cos(a),'YXZ');
      o.scale.setScalar(.76+.14*(i%3));o.updateMatrix();
      ref.current.setMatrixAt(i,o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate=true;
    ref.current.material.userData.time.value=t;
  });
  const time=useMemo(()=>({value:0}),[]);
  return <instancedMesh ref={ref} args={[geometry,undefined,12]} frustumCulled={false}>
    <meshStandardMaterial vertexColors side={DoubleSide} userData={{time}} onBeforeCompile={shader=>{
      shader.uniforms.airTime=time;
      shader.vertexShader='uniform float airTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=float(gl_InstanceID)*3.79;
        float flight=airTime+phase;
        float beat=sin(airTime*13.8+phase)*smoothstep(.14,.53,cos(flight*1.8));
        float angle=beat*.58+.08*sin(flight*.69);
        transformed.y+=abs(position.x)*sin(angle);
        transformed.x*=cos(angle);
      `);
    }}/>
  </instancedMesh>;
}

function Traffic({p,land,large}){
  const ref=useRef(),o=useMemo(()=>new Object3D(),[]);
  const boats=useMemo(()=>passingFleet.filter(b=>b.large===large),[large]);
  const geometry=useMemo(()=>large?coaster():workboat(1),[large]);
  useLayoutEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(()=>{
    ref.current.visible=p.mode==='passenger';
    if(!ref.current.visible)return;
    let count=0;
    for(const lane of boats){
      const q=vesselAt(lane,p.seconds),d=dist(p,q);
      if(d>235)continue;
      const wave=swell(q.x,q.z,p,land);
      o.position.set(q.x,p.clock.tide+wave*.69,q.z);
      o.rotation.set(.019*Math.cos(p.seconds+lane.phase),q.yaw,.024*Math.sin(1.36*p.seconds),'YXZ');
      o.scale.setScalar((large?1:1.23)*(1-MathUtils.smoothstep(d,183,235)));
      o.updateMatrix();
      ref.current.setMatrixAt(count++,o.matrix);
    }
    ref.current.count=count;
    ref.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh args={[geometry,undefined,boats.length]} ref={ref} frustumCulled={false}>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.59}/>
  </instancedMesh>;
}

// A single particle draw for spray. Droplets leave both bow shoulders and fall
// under gravity while the hull advances. Their age is frozen by the game clock.
function Spray({p}){
  const ref=useRef(),count=216;
  const pool=useMemo(()=>{
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(new Float32Array(count*3),3));
    return g;
  },[]);
  useLayoutEffect(()=>()=>pool.dispose(),[pool]);
  useFrame(()=>{
    const refMesh=ref.current;
    refMesh.visible=p.mode==='passenger'&&p.speed>2;
    if(!refMesh.visible)return;
    const ferry=p.passage.kind==='ferry',power=MathUtils.smoothstep(p.speed,2,ferry?15:27);
    const pos=pool.attributes.position;
    for(let i=0;i<count;i++){
      const age=(p.seconds*(1.23+.031*(i%11))+i*.618)%1;
      const random=(i*.754877)%1;
      const t=age*(.37+.34*random);
      const x=(i%2?-1:1)*((ferry?2.05:1.04)+t*(1.28+random)*power);
      const y=.087+t*(1.14+power*(.78+random*1.98))-4.905*t*t;
      const z=(ferry?5.53:2.37)-p.speed*t*.58-.98*random;
      pos.setXYZ(i,x,y,z);
    }
    pos.needsUpdate=true;
    refMesh.material.opacity=.65*power;
    refMesh.material.color.setScalar(.31+.69*p.clock.day);
    refMesh.position.set(p.x,p.clock.tide,p.z);
    refMesh.rotation.y=p.yaw;
  });
  return <points geometry={pool} ref={ref} frustumCulled={false}>
    <pointsMaterial size={.073} transparent depthWrite={false} onBeforeCompile={s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        diffuseColor.a*=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        #include <opaque_fragment>
      `);
    }}/>
  </points>;
}

export function ChannelScene({p,land}){
  return <>
    <Traffic p={p} land={land} large/>
    <Traffic p={p} land={land} large={false}/>
    <Flock p={p}/>
    <Spray p={p}/>
  </>;
}
