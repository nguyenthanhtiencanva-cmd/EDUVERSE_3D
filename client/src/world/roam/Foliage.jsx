import React,{useMemo,useLayoutEffect,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Object3D,SRGBColorSpace} from 'three';
import {creepers,dunePlants,screwPine} from './dunes.js';
import {MODEL_URLS} from '../models';
import {detailBuilder} from '../vangia/detailGeometry';

function leafSprig(){
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const g=c.getContext('2d');
  let seed=1317;
  function rand(){seed=1664525*seed+1013904223>>>0;return seed/4294967296;}
  function twig(x,y,a,l,depth){
    const u=x+Math.sin(a)*l,v=y-Math.cos(a)*l;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=.82+depth**1.7;g.strokeStyle=depth>1?'#675437':'#59642e';g.stroke();
    if(depth){
      for(const d of [-1,0,1])twig(u,v,a+d*(.38+rand()*.55),l*(.61+rand()*.2),depth-1);
    }else for(let i=0;i<10;i++){
      g.save();
      g.translate(u+(rand()-.5)*66,v+(rand()-.5)*64);
      g.rotate(a+(rand()-.5)*3.06);
      g.scale(.72+rand()*.94,.75+rand()*.65);
      g.fillStyle=['#64882f','#9aa740','#304e26','#4e7238','#82a744','#46672c'][Math.floor(rand()*6)];
      g.beginPath();g.moveTo(0,5);g.quadraticCurveTo(-12,-8,0,-24);g.quadraticCurveTo(11,-7,0,5);g.fill();
      g.strokeStyle='rgba(223,232,128,.47)';g.lineWidth=.74;
      g.beginPath();g.moveTo(0,4);g.lineTo(0,-21);g.stroke();
      g.restore();
    }
  }
  for(let i=0;i<8;i++)twig(256,259,i*.785,68,3);
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;return map;
}
function canopy(far){
  const leaves=[],normals=[],uv=[];
  const {rod,finish}=detailBuilder();
  for(let j=0;j<(far?0:6);j++){
    const a=2.4*j;
    rod([.033,.71,0],[.58*Math.cos(a),-.054,.58*Math.sin(a)],.121,'#614631',.055,5);
  }
  rod([0,-.43,0],[.087,2.54,.11],.303,'#6a503b',.16,8);
  for(let i=0;i<8;i++){
    const a=i*2.4,r=i===7?0:1.77+.46*Math.cos(i*5);
    const x=r*Math.sin(a),z=r*Math.cos(a),y=i===7?5.89:3.46+1.56*(i%3)/2;
    const fork=[x*.57,2.84+.16*(i%4),z*.57];
    if(far)rod([.048,1.76,.05],[x,y,z],.127,'#624f39',.04,3);
    else{
      rod([.048,1.46+.16*(i%4),.05],fork,.145,'#6d5238',.094);
      rod(fork,[x,y,z],.094,'#705438',.026,5);
    }
    for(let k=0;k<(far?2:5);k++){
      const b=a+k*2.4,s=Math.sin(b),c=Math.cos(b),tilt=k===4?1.21:.21+.37*Math.cos(i*2+k);
      const w=(far?2.04:1.69)+.34*Math.sin(i*65+k);
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
        leaves.push(x+.51*s+w*(u*c+v*s*Math.sin(tilt)),y+.53*Math.sin(k*12+i)+v*w*Math.cos(tilt),z+.51*c+w*(-u*s+v*c*Math.sin(tilt)));
        normals.push(.38*s,.88+.08*v,.38*c);uv.push((u+1)/2,(v+1)/2);
      }
    }
  }
  const geo=new BufferGeometry();
  for(const [k,arr,n] of [['position',leaves,3],['normal',normals,3],['uv',uv,2]])geo.setAttribute(k,new Float32BufferAttribute(arr,n));
  return {geo,trunk:finish(),map:leafSprig()};
}
function wind(s,u){
  s.uniforms.sunDir=u.sunDir;s.uniforms.night=u.night;
  s.fragmentShader='uniform vec3 sunDir;uniform float night;varying float depthTint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb*=vec3(.56,.74,.58)*depthTint;
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec3 toward=normalize(mat3(viewMatrix)*sunDir);
    float back=pow(max(0.,dot(-normalize(vViewPosition),toward)),2.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.31,1.,.55)*(.115+.39*back)*(1.-night);
  `);
  s.uniforms.seconds=u.seconds;s.uniforms.rainfall=u.rainfall;
  s.vertexShader='varying float depthTint;uniform float seconds,rainfall;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float variation=sin(instanceMatrix[3].z*7.3);
    float tips=smoothstep(2.1,6.6,position.y);
    depthTint=(.53+.54*tips)*(.91+.23*variation);
    transformed.xz*=1.+.11*variation;
    transformed.y+=tips*(.55*variation+.29*sin(dot(position.xz,vec2(1.25,1.61))));
    float a=seconds*1.62+instanceMatrix[3].x*.25+position.z*.42;
    transformed.z+=.055*cos(a*1.48+position.y)*smoothstep(2.,6.,position.y);
    transformed.x+=smoothstep(1.3,6.,position.y)*(.092+.12*rainfall)*(sin(a)+.42*cos(2.4*a));
  `);
}
function Place({items,geo,mat,matrix,children,shadow=true}){
  const ref=useRef();
  useLayoutEffect(()=>{
    const o=new Object3D();
    items.forEach(({x,z,h,yaw,size},i)=>{
      o.position.set(x,h-.069,z);o.rotation.y=yaw;o.scale.setScalar(size);o.updateMatrix();
      if(matrix)o.matrix.multiply(matrix);
      ref.current.setMatrixAt(i,o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate=true;
    ref.current.computeBoundingSphere();
  },[items,matrix]);
  return <instancedMesh ref={ref} args={[geo,mat,items.length]} castShadow={shadow} receiveShadow>{children}</instancedMesh>;
}
function Garden({type,items}){
  const {scene}=useGLTF(type==='banana'?MODEL_URLS.cayChuoi:MODEL_URLS.cayTre);
  const mesh=useMemo(()=>{
    scene.updateMatrixWorld(true);
    return scene.getObjectByProperty('isMesh',true);
  },[scene]);
  return <Place items={items} geo={mesh.geometry} mat={mesh.material} matrix={mesh.matrixWorld}/>;
}
export function Foliage({items,type,u}){
  const far=type==='tree';
  const tree=useMemo(()=>type==='canopy'||far?canopy(far):null,[type,far]);
  useLayoutEffect(()=>()=>{if(tree)Object.values(tree).forEach(o=>o.dispose());},[tree]);
  if(!tree)return <Garden type={type} items={items}/>;
  return <>
    <Place items={items} geo={tree.trunk} shadow={!far}><meshStandardMaterial vertexColors roughness={.96}/></Place>
    <Place items={items} geo={tree.geo} shadow={!far}><meshStandardMaterial map={tree.map} color={far?'#a9cabc':'#ffffff'} roughness={.95} alphaTest={far?.39:.44}
      side={DoubleSide} onBeforeCompile={s=>wind(s,u)}/></Place>
  </>;
}

// Tầng thấp ven rừng và cụm lá dọc hàng hiên. Không mọc trên lối xe và bậc cửa.
function rosette(){
  const {tri,quad,rod,finish}=detailBuilder();
  for(let i=0;i<22;i++){
    const a=i*2.4,s=Math.sin(a),c=Math.cos(a),r=.28+.4*(i%5)/4;
    const h=.92-.61*r+.14*Math.cos(i);
    const point=(t,w=0)=>[r*t*s+w*c,h*t*(2.54-1.73*t)-.025-Math.abs(w)*.69,r*t*c-w*s];
    for(const side of [-1,1]){
      const b=point(.56,.099*side),e=point(.85,.049*side);
      const tone=i%4===0?'#93aa3b':side===1?'#477729':'#698f39';
      tri(point(0),point(.56),b,'#285828');
      quad(point(.56),b,e,point(.85),tone);
      tri(point(.85),e,point(1),tone);
    }
  }
  for(const n of [1,2,3]){
    const x=.26*Math.sin(n*4),z=.26*Math.cos(n*4),h=.78+.13*Math.sin(n*5);
    rod([0,0,0],[x,h,z],.013,'#51702c',.009,4);
    for(let i=0;i<6;i++){
      const y=h-.128+.035*i,dx=i%2?.063:-.063;
      tri([x,y,z],[x+dx,y+.082,z+.038],[x,y+.055,z],i>3?'#ffbd31':'#ed5627');
      tri([x,y,z],[x+dx,y+.082,z+.038],[x-.014,y+.051,z+.039],'#e88223');
    }
  }
  return finish();
}
function tussock(){
  const {tri,finish}=detailBuilder();
  for(let i=0;i<47;i++){
    const a=2.4*i,r=.45*Math.sin(i*7.48),x=r*Math.sin(a),z=r*Math.cos(a),h=.28+.12*Math.sin(i*2.5);
    const s=.022*Math.sin(a),c=.022*Math.cos(a);
    tri([x-s,0,z-c],[x+s,0,z+c],[x+c*4,h,z-s*5],['#7d9337','#8e9e45','#457134','#939447'][i%4]);
  }
  return finish();
}
function breeze(shader,u){
  shader.uniforms.seconds=u.seconds;shader.uniforms.rainfall=u.rainfall;
  shader.vertexShader='uniform float seconds,rainfall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    float a=seconds*2.4+dot(root,vec2(.51,.23))+position.z*1.57;
    transformed.x+=max(0.,position.y)*(.082+.14*rainfall)*(sin(a)+.23*sin(3.6*a));
  `);
}
function DuneClump({items,u,shape,low}){
  const geo=useMemo(()=>shape(low),[shape,low]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <Place items={items} geo={geo} shadow={!low}>
    <meshStandardMaterial vertexColors roughness={.83} side={DoubleSide} onBeforeCompile={s=>breeze(s,u)}/>
  </Place>;
}
const duneCell=v=>Math.round(v/12)*12;
export function DuneBelt({land,u,low,p}){
  const plants=useMemo(()=>dunePlants(land,low),[land,low]);
  const [[x,z],setCenter]=useState(()=>[duneCell(p.x),duneCell(p.z)]);
  useFrame(()=>{
    if(duneCell(p.x)!==x||duneCell(p.z)!==z)setCenter([duneCell(p.x),duneCell(p.z)]);
  });
  // Tiny flowers need fewer instances than the taller silhouettes behind them.
  const vines=useMemo(()=>plants.vines.filter(q=>Math.hypot(q.x-x,q.z-z)<(low?32:48)),[plants,x,z,low]);
  return <>
    {vines.length>0&&<DuneClump items={vines} shape={creepers} low={low} u={u}/>}
    <DuneClump items={plants.pandanus} shape={screwPine} low={low} u={u}/>
  </>;
}
export function Understory({items,type,u}){
  const geo=useMemo(()=>type==='shrubs'?rosette():tussock(),[type]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <Place items={items} geo={geo}>
    <meshStandardMaterial vertexColors roughness={.78} side={DoubleSide} onBeforeCompile={s=>breeze(s,u)}/>
  </Place>;
}
