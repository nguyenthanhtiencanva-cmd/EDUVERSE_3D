import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,Float32BufferAttribute} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {circuit} from './circuit';
import {flotation} from './marine';

function launch(){
  const {rod,box,quad,tri,finish}=detailBuilder();
  const trim='#efeede',hull='#095368',wood='#b07648',seat='#f7dbab',rust='#dd5426',steel='#becbcd',black='#192936';
  // Các mặt cắt từ đuôi đến mũi. Boong và hai mạn khép theo sống chữ V.
  const stations=[[-2.45,.92,0],[-1.96,1.03,0],[-.5,1.06,0],[.68,1.02,.024],[1.44,.91,.09],[2.06,.65,.17],[2.55,.31,.26],[2.79,.04,.32]];
  function section([z,w,r],side){
    return [[0,-.53+r*2,z],[w*.81*side,-.19+r*2,z],[w*side,.28+r,z],[w*side,.45+r,z],
      [w*side,.56+r,z],[w*side,.67+r,z],[w*.83*side,.67+r,z],[w*.83*side,.19+r,z],[0,.19+r,z]];
  }
  for(const d of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const a=section(stations[i-1],d),b=section(stations[i],d);
      [black,hull,trim,rust,trim,trim,hull,wood].forEach((col,j)=>quad(a[j],b[j],b[j+1],a[j+1],col));
      rod(a[3],b[3],.032,black);
      if(i>=4){
        const center=v=>[0,v[1],v[2]];
        quad(a[6],b[6],center(b[6]),center(a[6]),trim);
        const lift=v=>[v[0],v[1]+.22,v[2]];
        rod(lift(a[5]),lift(b[5]),.019,steel);
        rod(a[5],lift(a[5]),.015,steel);
      }
    }
    const x=d*.42;
    box(x,.4,-1.74,.79,.38,.52,hull);
    box(x,.638,-1.74,.79,.122,.58,seat);
    box(x,.788,-2,.79,.31,.136,trim);
    box(x,.47,-2.4,.86,.48,.12,trim);
    for(let i=0;i<4;i++)box(x,.702,-1.93+i*.125,.73,.006,.008,'#c39564');
    for(const z of [-1.34,-.48,.45]){
      rod([.977*d,.68,z-.16],[.977*d,.68,z+.16],.017,steel);
      for(const k of [-1,1])rod([d*.977,.649,z+k*.12],[d*.977,.712,z+k*.12],.026,steel);
    }
    rod([.73*d,.73,.97],[.684*d,1.31,.67],.025,steel);
    for(let j=0;j<6;j++)box(d*(.05+j*.116),.2,-.4,.01,.013,3.95,'#744633');
    rod([d*.28,.77,-2.66],[d*.28,.54,-2.43],.035,steel);
  }
  box(0,.33,-2.41,1.7,.44,.11,trim);
  // Taquets, hàng đệm, dây cuộn và thanh tay vịn.
  rod([-.04,1.21,2.79],[.04,1.21,2.79],.019,steel);
  for(const d of [-1,1]){
    rod([d*.548,.863,-2.08],[d*.754,.861,-2.08],.021,steel);
    for(const x of [.54,.754])rod([d*x,.72,-2.082],[d*x,.862,-2.082],.017,steel);
    for(let k=0;k<5;k++)box(d*(.11+.15*k),.81,-2.073,.013,.214,.019,wood);
    rod([d*.879,.724,-2.332],[d*.879,1.049,-2.332],.024,steel);
    for(let j=0;j<5;j++)box(d*.751,.383+j*.034,-2.475,.155,.021,.024,hull);
    box(d*.422,.479,-2.476,.292,.031,.029,rust);
    box(d*.422,.519,-2.476,.292,.014,.029,hull);
  }
  // Console, volant, écran, siège pilote et hors-bord.
  box(0,.51,.92,1.49,.61,.61,trim);
  box(0,.896,.85,1.48,.23,.53,black);
  box(0,1.02,.77,1.52,.037,.49,hull);
  box(.23,1.096,.65,.274,.166,.058,black);
  box(.23,1.1,.615,.237,.132,.018,'#5dd6cb');
  rod([0,.94,.72],[0,1.13,.407],.04,steel);
  for(let j=0;j<18;j++){
    const g=k=>[.188*Math.sin(k*.3491),1.13+.16*Math.cos(k*.3491),.407+.087*Math.cos(k*.3491)];
    rod(g(j),g(j+1),.019,black);
    if(j%6===0)rod([0,1.13,.407],g(j),.017,steel);
  }
  rod([-.684,1.31,.67],[.684,1.31,.67],.023,steel);
  rod([0,.18,-.19],[0,.79,-.19],.072,steel);
  box(0,.795,-.188,.527,.13,.498,seat);
  box(0,.991,-.425,.537,.384,.108,seat);
  box(0,.982,-.487,.538,.405,.053,hull);
  box(0,.042,-2.646,.228,1.07,.23,black);
  box(0,.622,-2.676,.458,.481,.512,black);
  box(0,.685,-2.677,.463,.058,.517,rust);
  for(let j=0;j<4;j++)box(0,.47+j*.04,-2.936,.304,.014,.014,steel);
  return finish();
}
function Spray({p}){
  const points=useRef();
  const seeds=useMemo(()=>new Float32BufferAttribute(new Float32Array(360),3),[]);
  useFrame(()=>{
    const f=Math.min(1,Math.abs(p.speed)/16);
    points.current.visible=p.mode==='boat'&&f>.085;
    if(!points.current.visible)return;
    for(let i=0;i<seeds.count;i++){
      const t=(i*.683+p.seconds*(1.45+.34*Math.sin(i)))%1;
      seeds.setXYZ(i,(i%2?1:-1)*(1+t*f*(.6+.65*Math.cos(i*7)**2)),
        .08+4*t*(1-t)*(.17+.51*f*Math.sin(i*14)**2),.4-t*(1.8+4*f));
    }
    seeds.needsUpdate=true;
  });
  return <points ref={points} frustumCulled={false}><bufferGeometry>
    <primitive object={seeds} attach="attributes-position"/>
  </bufferGeometry><pointsMaterial color="#cdf5f5" transparent opacity={.67} depthWrite={false} size={.044}/></points>;
}
export function Launches({p}){
  const geometry=useMemo(launch,[]);
  const refs=useRef([]);
  const active=useRef(),marker=useRef(),motor=useRef();
  useLayoutEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(()=>{
    motor.current.visible=!!p.craft;
    if(p.craft){
      motor.current.rotation.y=p.craft.steer*.37;
      motor.current.position.y=.55+Math.sin(p.seconds*43)*Math.min(.009,.00064*Math.abs(p.speed));
    }
    marker.current.visible=p.mode==='boat'&&p.mark!=null;
    if(marker.current.visible){
      const m=circuit[p.mark];
      marker.current.position.set(m.x,p.clock.tide+.12*Math.sin(3*p.seconds),m.z);
      marker.current.rotation.z=.086*Math.sin(p.seconds*2);
    }
    p.boats.forEach((b,i)=>{
      const o=refs.current[i];
      const {y,pitch,roll}=flotation(b,p);
      o.position.set(b.x,y,b.z);o.rotation.set(pitch,b.yaw,roll,'YXZ');
      if(p.craft===b){
        active.current.position.copy(o.position);
        active.current.rotation.copy(o.rotation);
      }
    });
  });
  return <group name="IslandLaunches">
    {p.boats.map((b,i)=><group key={i} ref={el=>refs.current[i]=el} name={'Launch-'+i}>
      <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.31}/></mesh>
      <mesh position={[0,1.13,.758]} rotation-x={-.46}>
        <planeGeometry args={[1.39,.39]}/><meshStandardMaterial color="#8ac4cc" transparent opacity={.37} side={DoubleSide}/>
      </mesh>
      {[-1,1].map(d=><mesh key={d} position={[d*.951,.73,.54]}>
        <sphereGeometry args={[.046,8,6]}/><meshBasicMaterial color={d>0?'#ee4226':'#35ebaa'}/>
      </mesh>)}
    </group>)}
    <group name="Buoy" ref={marker}>
      <mesh position-y={.26}><cylinderGeometry args={[.55,.73,.85,16]}/><meshStandardMaterial color="#ff9523"/></mesh>
      <mesh position-y={1.29}><cylinderGeometry args={[.18,.34,1.34,10]}/><meshStandardMaterial color="#ffd657"/></mesh>
      <mesh position-y={1.37}><cylinderGeometry args={[.251,.292,.27,10]}/><meshStandardMaterial color="#40291a"/></mesh>
      <mesh position-y={2.07}><sphereGeometry args={[.165,10,8]}/><meshBasicMaterial color="#fff2c2"/></mesh>
      <mesh position-y={3.8} rotation-x={Math.PI}><coneGeometry args={[.69,1.13,5]}/><meshBasicMaterial color="#ffcb3d" fog={false}/></mesh>
    </group>
    <group ref={active}>
      <group ref={motor} position={[0,.55,-2.697]}>
        <mesh><boxGeometry args={[.462,.452,.516]}/><meshStandardMaterial color="#183442" roughness={.25}/></mesh>
        <mesh position={[0,.055,-.265]}><boxGeometry args={[.434,.059,.015]}/><meshStandardMaterial color="#fc5a28"/></mesh>
        {[-.118,-.057].map(y=><mesh key={y} position={[0,y,-.264]}><boxGeometry args={[.328,.013,.013]}/><meshStandardMaterial color="#8eafba"/></mesh>)}
      </group>
      <Spray p={p}/>
    </group>
  </group>;
}
