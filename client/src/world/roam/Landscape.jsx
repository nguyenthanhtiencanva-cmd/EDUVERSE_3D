import React,{memo,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,Float32BufferAttribute,Object3D,PlaneGeometry,IcosahedronGeometry,Vector3} from 'three';
import {Palms} from '../vangia/PortDetails';
import {detailBuilder} from '../vangia/detailGeometry';
import {span,cell} from './settlement';
import {SlidingDoors} from './Boardwalk';
import {yard} from './household';
import {Foliage,Understory} from './Foliage';
import {relief,stucco} from './surfaces';
import {villageHome,furnish} from './village';

function groundMaterial(shader,u){
  Object.assign(shader.uniforms,u);
  shader.vertexShader='attribute float verge; varying vec3 loc; varying float edge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    loc=position; edge=verge;
  `);
  shader.fragmentShader=`varying vec3 loc; varying float edge;
    uniform sampler2D grain;
    uniform float tide, seconds, wetness;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 stoneUV=loc.xz*.39;
    vec4 stone=texture2D(mineral,stoneUV);
    float n=texture2D(grain,loc.xz*.105).b;
    float moss=texture2D(grain,loc.xz*.012).b;
    float sand=1.-smoothstep(1.05,2.95,loc.y+1.8*(moss-.5));
    vec3 grass=mix(vec3(.037,.094,.038),vec3(.32,.395,.111),smoothstep(.27,.72,moss));
    vec3 beach=vec3(.83,.656,.397)*(.68+.64*n);
    vec3 soil=mix(grass,beach,sand);
    float submerged=tide-loc.y;
    soil*=1.-.39*smoothstep(-.79,.06,submerged);
    vec3 asphalt=vec3(.104,.113,.121)*(.34+.95*n);
    float pooling=smoothstep(.37,.64,wetness*.62+.54*(.5-n));
    float wet=max(pooling,smoothstep(-.81,.08,submerged));
    asphalt*=.67+.58*stone.a;
    float stripe=1.-smoothstep(.045,.109,abs(edge-2.97));
    asphalt+=vec3(.66,.65,.54)*stripe;
    soil=mix(asphalt,soil,smoothstep(3.2,3.63+n*.31,edge));
    soil*=.78+.45*texture2D(grain,loc.xz*.69).a;
    vec2 uv=loc.xz*.092;
    float ripple=texture2D(grain,uv+seconds*.019).b-texture2D(grain,uv.yx-seconds*.026).b;
    soil=mix(soil,soil*vec3(.18,.78,.8)+vec3(.075,.24,.2)*exp(-23.*abs(ripple)),smoothstep(.0,.8,submerged));
    float wash=.092*sin(1.13*loc.z-seconds*2.3)+.12*(n-.5);
    soil+=vec3(.62,.66,.59)*(1.-smoothstep(.022,.19,abs(submerged+wash)))*smoothstep(.26,.6,n);
    diffuseColor.rgb=soil*(.73+.53*stone.a)*(1.-.29*wetness);
  `);
  relief(shader,u,'mix(.94,.21,wet)','mix(stone.b+.12,.13+.17*stone.b,wet)');
}
const Patch=memo(function Patch({i,j,land,u,near}){
  const geo=useMemo(()=>{
    const n=near?span:span/2;
    const g=new PlaneGeometry(span,span,n,n).rotateX(-Math.PI/2).translate((i+.5)*span,0,(j+.5)*span);
    const v=g.attributes.position,edge=new Float32Array(v.count);
    for(let k=0;k<v.count;k++){
      const x=Math.round(v.getX(k)),z=Math.round(v.getZ(k));
      let h=land.node(x,z);
      // Đồng bộ đỉnh ở biên giữa hai mức chi tiết.
      if(near && x%2 && z%span===0)h=(land.node(x-1,z)+land.node(x+1,z))*.5;
      if(near && z%2 && x%span===0)h=(land.node(x,z-1)+land.node(x,z+1))*.5;
      v.setY(k,h);edge[k]=land.distance(x,z);
    }
    g.setAttribute('verge',new Float32BufferAttribute(edge,1));
    g.computeVertexNormals();
    return g;
  },[land,i,j,near]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <mesh geometry={geo} receiveShadow>
    <meshStandardMaterial roughness={.89} onBeforeCompile={s=>groundMaterial(s,u)}/>
  </mesh>;
});

function building(type){
  const {rod,box,tri,quad,finish}=detailBuilder();
  const trim='#f4e8c9',tile='#ae543a',wood='#704530';
  if(type==='tree'){
    // Chùm tán lệch nhau, nhiều sắc lá theo hướng và độ cao. Dùng chung lưới giữa các cây.
    const crown=new IcosahedronGeometry(1,1),v=crown.attributes.position;
    rod([0,-1,0],[0,4,0],.32,'#674931',.13);
    for(let i=0;i<6;i++){
      const a=i*2.4,r=i===5?0:1.38,h=i===5?5.31:3.32+.58*Math.sin(i*4);
      const x=r*Math.sin(a),z=r*Math.cos(a);
      rod([0,1.36,0],[x,h,z],.14,'#705334',.05,4);
      const at=j=>{
        const q=new Vector3().fromBufferAttribute(v,j);
        q.multiplyScalar(1.63+.38*Math.sin(20*q.x+32*q.y-14*q.z+i*5));
        return [q.x+x,h+q.y*.91,q.z+z];
      };
      for(let j=0;j<v.count;j+=3){
        const g=at(j),f=at(j+1),e=at(j+2);
        const y=(g[1]+f[1]+e[1])/3-h+.48*Math.sin(j*3+i);
        tri(g,f,e,y<-.3?'#234b35':y<.33?'#365d32':y<.86?'#557833':'#769345');
      }
    }
    crown.dispose();
  }else if(type.startsWith('distant')){
    const k=Number(type.at(-1));
    box(0,1.21,0,7.02,4.42,5.21,['#f3dcac','#c1dbd1','#edd1b5'][k]);
    if(k===2)box(0,3.58,0,7.6,.39,7.23,trim);
    for(const side of [-1,1]){
      if(k!==2){
        const z=3.66*side;
        quad([-3.93,3.39,z],[3.93,3.39,z],[3.93,4.88,0],[-3.93,4.88,0],k?'#316e7a':tile);
        tri([side*3.5,3.38,-3.51],[side*3.5,3.38,3.51],[side*3.5,4.86,0],trim);
      }
      box(2.13*side,1.9,2.62,1.43,1.54,.041,'#24434a');
      box(3.36*side,1.46,3.2,.19,3.93,.19,trim);
    }
    box(0,1.11,2.61,1.71,2.92,.09,wood);
  }else if(type==='shade'){
    rod([0,0,0],[0,2.6,0],.043,wood);
    for(let i=0;i<14;i++){
      const pt=a=>[1.64*Math.sin(a*Math.PI/7),2,1.64*Math.cos(a*Math.PI/7)];
      tri([0,2.62,0],pt(i),pt(i+1),i%2?trim:'#06877e');
    }
    for(const x of [-.74,.74])box(x,.23,.33,.68,.23,1.8,trim);
  }else if(type==='tower'){
    rod([0,-3,0],[0,15,0],3.2,trim,1.72,18);
    for(const y of [9,10,14.8,17.6])rod([0,y,0],[0,y+.61,0],y<11?2.46:2.8,tile,y<11?2.4:2.8,18);
    rod([0,15,0],[0,18,0],1.67,'#ffdb82',1.67,16);
    rod([0,18,0],[0,20,0],2.8,tile,.09,16);
    for(let i=0;i<16;i++){
      const x=1.7*Math.cos(i*.393),z=1.7*Math.sin(i*.393);
      rod([x,15,z],[x,18,z],.083,wood);
    }
  }else{
    if(type.startsWith('room'))furnish({box,rod,tri,quad},Number(type.at(-1)));
    else villageHome({box,rod,tri,quad},Number(type.at(-1)),type.startsWith('open'));
  }
  return finish();
}
function Instances({items,type,u}){
  const ref=useRef();
  const geo=useMemo(()=>building(type),[type]);
  const finish=/^(house|room|open|distant)/.test(type)?shader=>stucco(shader,u):()=>{};
  useLayoutEffect(()=>{
    const o=new Object3D();
    items.forEach(({x,z,h,size,yaw},i)=>{
      o.position.set(x,h,z);o.rotation.y=yaw;
      o.scale.setScalar(size);
      o.updateMatrix();
      ref.current.setMatrixAt(i,o.matrix);
    });
    ref.current.computeBoundingSphere();
    ref.current.instanceMatrix.needsUpdate=true;
  },[items,geo]);
  useLayoutEffect(()=>()=>geo?.dispose(),[geo]);
  return <instancedMesh ref={ref} args={[geo||undefined,undefined,items.length]} castShadow receiveShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.86} onBeforeCompile={finish}/>
  </instancedMesh>;
}

export function Landscape({land,p,u,quality}){
  const [[cx,cz],set]=useState([cell(p.x),cell(p.z)]);
  useFrame(()=>{if(cx!==cell(p.x)||cz!==cell(p.z))set([cell(p.x),cell(p.z)]);});
  const {tiles,items,palms,nearPalms}=useMemo(()=>{
    const tiles=[],items={shrubs:[],grass:[],distant0:[],distant1:[],distant2:[],tree:[],canopy:[],banana:[],bamboo:[],house0:[],house1:[],house2:[],open0:[],open1:[],open2:[],room0:[],room1:[],room2:[],shade:[],tower:[]},palms=[],nearPalms=[];
    function plant(type,x,z,size,yaw){
      const h=land.height(x,z);
      if(h>.81&&land.road(x,z)>3.9)items[type].push({x,z,size,yaw,h});
    }
    for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
      const d=Math.hypot(cx-i,cz-j);
      if(d>5.8)continue;
      tiles.push([i,j,d<2.3]);
      for(const o of land.chunks.get(i+j*256)||[]){
        if(d<1.5){
          if(o.type.startsWith('house')){
            for(const sign of [-1,1])for(let k=0;k<5;k++){
              const q=yard(o,sign*(2.83+.415*k),3.83+.18*Math.sin(14*k));
              plant(k%2?'grass':'shrubs',q.x,q.z,.81+.18*Math.cos(k+sign),k*1.6);
            }
          }else if(o.type==='tree'||o.type==='palm'){
            for(let t=0;t<(quality==='low'?2:5);t++){
              const a=o.x+t*2.4,r=.54+.83*(t%3);
              plant(t===1?'shrubs':'grass',o.x+r*Math.sin(a),o.z+r*Math.cos(a),.91+.34*Math.sin(a*5),a);
            }
          }
        }
        if(o.type.startsWith('house')&&d>2.35)items['distant'+o.type.at(-1)].push(o);
        else if(o.parts&&d<1.5){
          items['open'+o.type.at(-1)].push(o);
          items['room'+o.type.at(-1)].push(o);
        }else if(o.type==='palm'){
          if(d<3.7)(d<1.5&&quality!=='low'?nearPalms:palms).push([o.x,o.h-.13,o.z,o.size]);
        }else if(o.type==='tree'){
          if(d<3.9)items[d<2.23?'canopy':'tree'].push(o);
        }else if((o.type!=='banana'&&o.type!=='bamboo')||d<2.96)items[o.type].push(o);
      }
    }
    return {tiles,items,palms,nearPalms};
  },[cx,cz,land,quality]);
  return <>
    <SlidingDoors p={p} homes={[...items.open0,...items.open1,...items.open2]}/>
    {tiles.map(([i,j,near])=><Patch key={i+','+j} {...{i,j,near,land,u}}/>)}
    {Object.entries(items).map(([type,list])=>!list.length?null:
      ['shrubs','grass'].includes(type)?<Understory key={type} items={list} type={type} u={u}/>:
      ['canopy','banana','bamboo'].includes(type)?<Foliage key={type} items={list} type={type} u={u}/>:
      <Instances key={type} items={list} type={type} u={u}/>)}
    {nearPalms.length>0&&<Palms low={false} spots={nearPalms}/>}
    {palms.length>0&&<Palms low spots={palms}/>}
  </>;
}
