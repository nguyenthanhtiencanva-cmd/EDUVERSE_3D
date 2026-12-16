import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,DoubleSide,Object3D,Vector3} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {dist} from './island';
import {shoals,fishPose,schoolAnchor} from './shoals';

function model({back,flank,fin,height}){
  const {tri,rod,quad,finish}=detailBuilder();
  const ring=(i,j)=>{
    const theta=j*Math.PI/10;
    const r=[.012,.019,.033,.049,.062,.073,.079,.08,.077,.071,.06,.046,.029,.004][i];
    return [Math.cos(theta)*r*.64,Math.sin(theta)*r*height,(i-6.5)*.0314];
  };
  // Nội suy pháp tuyến trên thân, giữ cạnh sắc cho vây và đuôi.
  for(let i=0;i<13;i++)for(let j=0;j<20;j++){
    quad(ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j),flank);
  }
  const skin=13*20*6;
  const ridge=[[-.135,.033],[-.094,.078],[-.04,.103],[.011,.124],[.051,.08]];
  for(let i=0;i<4;i++){
    const [z,y]=ridge[i],[w,h]=ridge[i+1];
    quad([0,.03,z],[0,y*height,z],[0,h*height,w],[0,.03,w],back);
  }
  for(const d of [-1,1]){
    tri([0,0,-.187],[0,d*.092,-.304],[0,0,-.251],fin);
    tri([d*.042,0,.085],[d*.077,-.059,-.032],[d*.047,-.023,.025],flank);
    rod([d*.024,.016,.146],[d*.032,.016,.146],.018,'#fff0b9',.018,9);
    rod([d*.032,.016,.146],[d*.035,.016,.146],.012,'#102135',.013,9);
  }
  const geo=finish();
  const {position,normal,color}=geo.attributes;
  const top=new Color(back),side=new Color(flank),silver=new Color('#ebf9ee'),rgb=new Color();
  const n=new Vector3();
  for(let i=0;i<skin;i++){
    const x=position.getX(i),y=position.getY(i)/height,z=position.getZ(i);
    n.set(x*2.44,y/height,z*(z<0?.17:.28)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
    rgb.copy(side).lerp(top,Math.max(0,n.y)).lerp(silver,Math.max(0,-n.y));
    const stripe=height>1?.87+.13*Math.cos(z*96+y*11):1;
    rgb.multiplyScalar(stripe);
    if(y===0)rgb.lerp(silver,.37);
    color.setXYZ(i,rgb.r,rgb.g,rgb.b);
  }
  return geo;
}
export function Fish({p,land,quality}){
  const refs=useRef([]),sites=useRef([]);
  const dummy=useMemo(()=>new Object3D(),[]);
  const meshes=useMemo(()=>shoals.map(model),[]);
  const clock=useMemo(()=>({value:0}),[]);
  useLayoutEffect(()=>()=>meshes.forEach(g=>g.dispose()),[meshes]);
  function tail(shader){
    shader.uniforms.swimTime=clock;
    shader.fragmentShader='varying vec3 fishLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=fishLocal.zy*vec2(82.,102.);
      uv.x+=.5*mod(floor(uv.y),2.);
      float rim=smoothstep(.33,.51,length(fract(uv)-.5));
      diffuseColor.rgb*=1.-.15*rim*(1.-smoothstep(.055,.15,abs(fishLocal.y)));
    `);
    shader.vertexShader='varying vec3 fishLocal; uniform float swimTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fishLocal=position;
      float wave=swimTime*14.+float(gl_InstanceID)*3.73+position.z*11.;
      transformed.x+=sin(wave)*.071*(1.-smoothstep(-.32,.08,position.z));
    `);
  }
  useFrame(()=>{
    clock.value=p.seconds;
    let closest=7.7;
    p.sighting=null;
    refs.current.forEach((mesh,k)=>{
      mesh.visible=p.mode==='swim'&&p.immersion>.18;
      if(!mesh.visible)return;
      if(!sites.current[k]||dist(p,sites.current[k])>13)sites.current[k]=schoolAnchor(p,k);
      const species=shoals[k],size=quality==='low'?Math.ceil(species.count*.6):species.count;
      let count=0;
      for(let i=0;i<size;i++){
        const q=fishPose(p,land,sites.current[k],k,i);
        if(!q)continue;
        const range=Math.hypot(dist(p,q),q.y-p.clock.tide+p.immersion);
        const forward=(q.x-p.x)*Math.sin(p.yaw)+(q.z-p.z)*Math.cos(p.yaw);
        if(range<closest&&forward>range*.84){
          closest=range;p.sighting=species.name;
        }
        dummy.position.set(q.x,q.y,q.z);
        dummy.rotation.set(q.pitch,q.yaw,0,'YXZ');
        dummy.scale.setScalar(q.scale);
        dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);
      }
      mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
    });
  });
  return shoals.map((s,i)=><instancedMesh key={s.name} ref={o=>refs.current[i]=o} args={[meshes[i],undefined,s.count]} frustumCulled={false}>
    <meshStandardMaterial onBeforeCompile={tail} vertexColors side={DoubleSide} roughness={.33} metalness={.06}/>
  </instancedMesh>);
}
