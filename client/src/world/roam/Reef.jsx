import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,Object3D} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';

function tuft(){
  const {tri,rod,finish}=detailBuilder();
  for(let i=0;i<23;i++){
    const a=i*2.398,r=.15+.23*Math.sin(i*8.4);
    const blade=(t,side)=>[Math.cos(a)*(r+.2*t)+side,.78*t+.19*Math.sin(i*13)*t,Math.sin(a)*(r+.4*t)+side*.4];
    const middle=blade(.61,0);
    middle[0]-=.093;
    const c=i%2?'#208473':'#89ab59';
    tri(blade(-.17,-.04),blade(-.17,.05),middle,c);
    tri(blade(-.17,.05),middle,blade(1,.01),c);
  }
  for(let i=0;i<7;i++){
    const x=.16*Math.sin(i*2.38),z=.15*Math.cos(i*2.38);
    const top=[x,.22+.19*Math.sin(i),z];
    rod([0,-.21,0],top,.031,'#b5664b',.022,4);
    for(const d of [-1,1])rod(top,[x+.08*d,top[1]+.12,z],.023,'#ed9862',.009,4);
  }
  return finish();
}
export function Reef({p,land}){
  const rocks=useRef(),grass=useRef(),bubbles=useRef(),cell=useRef('');
  const geo=useMemo(tuft,[]);
  const dummy=useMemo(()=>new Object3D(),[]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  useFrame(()=>{
    const swim=p.mode==='swim';
    rocks.current.visible=grass.current.visible=swim;
    bubbles.current.visible=p.immersion>.6;
    if(!swim)return;
    const i=Math.floor(p.x/4),j=Math.floor(p.z/4),key=i+','+j;
    if(key!==cell.current){
      cell.current=key;
      let n=0;
      for(let x=i-6;x<=i+6;x++)for(let z=j-6;z<=j+6;z++){
        const a=Math.sin(48.9*x+73.17*z),b=Math.cos(33.8*z+69.31*x);
        const xx=x*4+a*1.7,zz=z*4+b*1.69,h=land.height(xx,zz);
        if(h>-.94 || a<-.47)continue;
        dummy.position.set(xx,h-.104,zz);dummy.rotation.y=a*4;
        dummy.scale.set(.54+a*.44,.37+.16*b,.56+.27*b);
        dummy.updateMatrix();rocks.current.setMatrixAt(n,dummy.matrix);
        dummy.position.set(xx+.61,land.height(xx+.61,zz)-.04,zz);
        dummy.scale.setScalar(.77+.33*b);dummy.updateMatrix();
        grass.current.setMatrixAt(n++,dummy.matrix);
      }
      for(const o of [rocks.current,grass.current]){
        o.count=n;o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();
      }
    }
    for(let i=0;i<33;i++){
      const t=(p.seconds*.41+i*.381)%1;
      const a=i*4.2+p.seconds*2.5;
      dummy.position.set(p.x+Math.sin(a)*(.13+t*.29)-Math.sin(p.facing)*t,p.clock.tide-(1-t)*p.immersion,p.z+.24*Math.cos(a)-Math.cos(p.facing)*t);
      dummy.scale.setScalar(.009+.013*Math.sin(i*47)**2);
      dummy.updateMatrix();bubbles.current.setMatrixAt(i,dummy.matrix);
    }
    bubbles.current.instanceMatrix.needsUpdate=true;
  });
  return <>
    <instancedMesh ref={rocks} args={[undefined,undefined,169]} receiveShadow>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#687c73" roughness={.82}/>
    </instancedMesh>
    <instancedMesh ref={grass} args={[geo,undefined,169]}>
      <meshStandardMaterial vertexColors side={DoubleSide}/>
    </instancedMesh>
    <instancedMesh ref={bubbles} args={[undefined,undefined,33]} frustumCulled={false}>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial transparent opacity={.48} color="#b2efed" roughness={.05}/>
    </instancedMesh>
  </>;
}
