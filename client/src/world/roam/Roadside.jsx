import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {CanvasTexture,DoubleSide,Float32BufferAttribute,InstancedBufferAttribute,Object3D,SRGBColorSpace,RGBADepthPacking} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {port} from './island';
import {cell} from './settlement';

function lettering(name,turn,caption){
  const c=document.createElement('canvas');
  c.width=768;c.height=288;
  const g=c.getContext('2d');
  g.fillStyle='#f8f6e8';g.fillRect(0,0,768,288);
  g.fillStyle=turn?'#105781':'#086567';g.fillRect(10,10,748,268);
  g.fillStyle='#fffdf2';g.textAlign='center';
  g.font='bold 94px Arial';g.fillText(name,turn?461:384,138,turn?532:703);
  g.fillStyle='#ffe39b';g.font='bold 60px Arial';g.fillText(caption,turn?461:384,222,518);
  if(turn){
    g.translate(104,144);
    g.rotate(turn==='Trái'?-Math.PI/2:turn==='Phải'?Math.PI/2:0);
    g.fillStyle='#fff';g.fillRect(-17,-24,34,94);
    g.beginPath();g.moveTo(0,-81);g.lineTo(-68,-9);g.lineTo(68,-9);g.fill();
  }
  const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function Board({name,turn,caption,width}){
  const tex=useMemo(()=>lettering(name,turn,caption),[name,turn,caption]);
  useLayoutEffect(()=>()=>tex.dispose(),[tex]);
  return <mesh><planeGeometry args={[width,width*.375]}/><meshBasicMaterial map={tex} toneMapped={false}/></mesh>;
}
function nearby(o,i,j){return Math.hypot(cell(o.x)-i,cell(o.z)-j)<2.9;}
export function DirectionSigns({signs,cx,cz}){
  const geo=useMemo(()=>{
    const {box,rod,finish}=detailBuilder();
    rod([0,-.52,0],[0,2.75,0],.068,'#e2e5df',.062,8);
    for(let i=0;i<4;i++)rod([0,.24+i*.48,0],[0,.48+i*.48,0],.07,'#bc3e2e',.07,8);
    box(0,0,0,.29,.37,.29,'#857e70');
    box(0,2.35,0,2.88,1.09,.106,'#718589');
    for(const y of [2.05,2.65])box(0,y,-.073,2.57,.054,.071,'#455157');
    return finish();
  },[]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return signs.map(o=>nearby(o,cx,cz)&&<group key={o.s} position={[o.x,o.h,o.z]} rotation-y={o.yaw}>
    <mesh geometry={geo} castShadow><meshStandardMaterial vertexColors/></mesh>
    <group position={[0,2.35,.057]}><Board {...o} width={2.86}/></group>
  </group>);
}

// Nhà chờ thu nhỏ tại mốc cảng. Chừa mặt đường và khoảng ra ca nô.
export function Quay({cx,cz,land}){
  const geo=useMemo(()=>{
    const {rod,box,finish}=detailBuilder();
    const steel='#376677',cream='#f9eac8',blue='#20657d';
    box(0,-1.68,0,8.6,3.52,4.02,'#8c9187');
    box(0,1.58,0,7.99,3.04,3.47,cream);
    for(const side of [-1,1]){
      for(let i=-3;i<=3;i++){
        const x=i*1.102;
        box(x,1.62,1.78*side,1.024,2.32,.09,i===0?steel:'#405d65');
        box(x,2.01,1.83*side,.978,.055,.06,cream);
        box(x+.52,1.58,1.83*side,.05,2.42,.06,'#a0bcba');
      }
      for(const z of [-1,0,1])box(side*4,1.51,z,.1,1.71,.87,'#234f65');
      box(0,2.8,2.01*side,8.73,.105,1.3,blue);
      for(const x of [-3.65,-1.57,1.57,3.65])rod([x,-.7,2.35*side],[x,2.81,2.35*side],.078,cream);
    }
    box(0,3.16,0,8.89,.36,4.81,blue);
    box(0,3.32,0,8.95,.083,4.89,cream);
    box(-4.12,3.22,0,.15,1.33,3.72,steel);
    return finish();
  },[]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  if(!nearby(port,cx,cz))return null;
  return <group position={[land.quay.x,1.43,land.quay.z]}>
    <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide}/></mesh>
    <group position={[-4.209,3.22,0]} rotation-y={-Math.PI/2}>
      <Board name="CẢNG VẠN GIA" caption="VĨNH THỰC" width={3.55}/>
    </group>
  </group>;
}

// Những chùm cành rủ của phi lao trên thẻ cắt alpha. Chia sẻ một ảnh cho cả dải cây.
function needles(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');
  let seed=895;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<52;i++){
    const a=(rand()-.5)*2.52,r=90+rand()*161,x=256+Math.sin(a)*r,y=460-Math.cos(a)*r*1.58;
    g.strokeStyle='#596644';g.lineWidth=2.3;
    g.beginPath();g.moveTo(256,506);g.quadraticCurveTo(256,350,x,y);g.stroke();
    for(let j=0;j<41;j++){
      const t=rand(),u=256+(x-256)*t,v=486+(y-486)*t;
      const d=rand()*98-49;
      g.lineWidth=.92+rand()*1.84;
      g.strokeStyle=['#31503e','#476640','#668049','#789059','#364e38'][Math.floor(rand()*5)];
      g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+d,v-65,u+d*1.31,v+rand()*99-51);g.stroke();
    }
  }
  const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;
  return tex;
}
function groveGeometry(low,far){
  const wood=detailBuilder(),leaves=detailBuilder(),uv=[];
  const count=far?9:low?14:24;
  for(let j=0;j<(far?0:low?3:7);j++){
    const a=j*2.4;
    wood.rod([.018,.46+.12*Math.cos(j),0],[.66*Math.sin(a),-.105,.66*Math.cos(a)],.078,'#675038',.014,5);
  }
  wood.rod([0,-.72,0],[.19,4.5,0],.201,'#584934',.115,7);
  wood.rod([.19,4.5,0],[.81,9.74,0],.118,'#61523e',.023,6);
  for(let j=0;j<count;j++){
    const f=j/count,a=2.4*j,r=(1.85-.96*f)*(.87+.2*Math.sin(j*72));
    const y=2.87+6.53*f+.25*Math.cos(j*7);
    const x=y<4.5?.19*y/4.5:.19+.62*(y-4.5)/5.24;
    const end=[x+Math.sin(a)*r,y+.88+f*.42,Math.cos(a)*r];
    if(!far)wood.rod([x,y,0],end,.062-.034*f,'#5e4932',.014,4);
    for(let k=0;k<(low?1:2);k++){
      const b=a+Math.PI*.5+k*1.49,size=((far?2.55:2.03)-.82*f)*(.94+.18*Math.cos(j*5+k));
      const point=(u,v)=>[end[0]+size*(Math.sin(b)*u+.28*v),end[1]+size*v,end[2]+size*(Math.cos(b)*u+.22*v)];
      leaves.quad(point(-1,-.71),point(1,-.71),point(1,1.35),point(-1,1.35),j%3?'#e5efda':'#bed4b9');
      uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
    }
  }
  const crown=leaves.finish();crown.setAttribute('uv',new Float32BufferAttribute(uv,2));
  return [wood.finish(),crown,needles()];
}
export function BeachGrove({items,u,quality,far=false}){
  const trunks=useRef(),crown=useRef();
  const [wood,leaves,tex]=useMemo(()=>groveGeometry(quality==='low',far),[quality,far]);
  useLayoutEffect(()=>()=>{wood.dispose();leaves.dispose();tex.dispose();},[wood,leaves,tex]);
  useLayoutEffect(()=>{
    const m=new Object3D();
    wood.setAttribute('paint',new InstancedBufferAttribute(Float32Array.from(items,o=>o.avenue?1:0),1));
    for(const ref of [trunks,crown]){
      items.forEach((o,i)=>{
        m.position.set(o.x,o.h,o.z);m.rotation.y=o.yaw;
        m.scale.set(o.size,o.size*(.93+.12*Math.sin(o.z*1.73)),o.size*(1+.15*Math.sin(o.x)));m.updateMatrix();
        ref.current.setMatrixAt(i,m.matrix);
      });
      ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere();
    }
  },[items,wood,leaves]);
  function wind(shader){
    shader.uniforms.seconds=u.seconds;
    shader.uniforms.rainfall=u.rainfall;
    shader.vertexShader='uniform float seconds,rainfall; varying vec3 twig;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      twig=position;
      vec2 root=instanceMatrix[3].xz;
      float gust=dot(root,vec2(.24,-.14))-1.51*seconds;
      float bend=(.16+.23*rainfall)*smoothstep(.4,10.,position.y);
      vec2 drift=bend*vec2(sin(gust)+.45*sin(.59*gust),.41*cos(1.17*gust));
      drift+=.063*bend*position.y*vec2(sin(4.*seconds+position.z+gust),cos(gust+position.x*2.));
      transformed.xz+=vec2(dot(drift,instanceMatrix[0].xz),dot(drift,instanceMatrix[2].xz));
    `);
  }
  function crownLight(shader){
    wind(shader);
    shader.uniforms.sunDir=u.sunDir;shader.uniforms.night=u.night;shader.uniforms.cloudCover=u.cloudCover;
    shader.fragmentShader='uniform vec3 sunDir; uniform float night,cloudCover; varying vec3 twig;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float lightThrough=pow(max(0.,dot(-normalize(vViewPosition),mat3(viewMatrix)*sunDir)),2.);
        float tips=smoothstep(2.,10.,twig.y);
        diffuseColor.rgb*=mix(vec3(.63,.72,.74),vec3(1.17,1.17,1.16),tips);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.16,1.,.48)*(.16+.69*lightThrough)*(.5+.5*tips)*(1.-night)*(1.-.76*cloudCover);
      `);
  }
  function bark(shader){
    wind(shader);
    shader.uniforms.grain=u.grain;
    shader.vertexShader='attribute float paint; varying float lime;\n'+shader.vertexShader.replace('twig=position;', 'twig=position; lime=paint;');
    shader.fragmentShader='varying float lime; varying vec3 twig; uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float groove=texture2D(grain,vec2((twig.x+twig.z*.81)*1.83,twig.y*.117)).b;
      diffuseColor.rgb*=.41+.91*groove+.31*texture2D(grain,twig.zy*2.8).a;
      diffuseColor.rgb*=.53+.47*smoothstep(.02,.76,twig.y);
      float whitewash=lime*smoothstep(.05,.23,twig.y)*(1.-smoothstep(1.24,1.33,twig.y+groove*.23));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.78,.73)*(.61+.64*groove),whitewash);
    `);
  }
  return <>
    <instancedMesh ref={trunks} args={[wood,undefined,items.length]} castShadow={!far} receiveShadow>
      <meshStandardMaterial vertexColors roughness={.94} onBeforeCompile={bark}/>
      <meshDepthMaterial attach="customDepthMaterial" depthPacking={RGBADepthPacking} onBeforeCompile={wind}/>
    </instancedMesh>
    <instancedMesh ref={crown} args={[leaves,undefined,items.length]} castShadow={quality!=='low'}>
      <meshStandardMaterial map={tex} alphaTest={.38} side={DoubleSide} vertexColors onBeforeCompile={crownLight}/>
      <meshDepthMaterial attach="customDepthMaterial" depthPacking={RGBADepthPacking} map={tex} alphaTest={.38} side={DoubleSide} onBeforeCompile={wind}/>
    </instancedMesh>
  </>;
}
