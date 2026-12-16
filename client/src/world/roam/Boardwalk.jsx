import React,{useMemo,useLayoutEffect,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {CanvasTexture,DoubleSide,Object3D,SRGBColorSpace} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {market,cafe,doorPanels,fishingSpots} from './islandLife';
import {dist} from './island';

export function SlidingDoors({homes,p}){
  const mesh=useRef();
  const obj=useMemo(()=>new Object3D(),[]);
  const geo=useMemo(()=>{
    const {box,finish}=detailBuilder();
    box(0,1.512,0,.918,2.29,.077,'#5a3227');
    for(let j=0;j<9;j++)box(0,.516+j*.247,0,.762,.219,.087,j%2?'#9c5634':'#8d4731');
    for(const d of [-1,1]){
      box(d*.41,1.5,0,.055,2.29,.094,'#405e50');
      box(d*.321,1.49,0,.036,.22,.155,'#ffbb4e');
    }
    return finish();
  },[]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  useFrame(()=>{
    const ref=mesh.current;
    if(!ref)return;
    let i=0;
    for(const h of homes){
      const angle=p.doors.get(h)?.open??1;
      for(const panel of doorPanels(h,angle)){
        obj.position.set(panel.x,h.h,panel.z);
        obj.rotation.y=h.yaw;
        obj.scale.setScalar(h.size);obj.updateMatrix();
        ref.setMatrixAt(i++,obj.matrix);
      }
    }
    ref.instanceMatrix.needsUpdate=true;
  });
  return homes.length?<instancedMesh name="SlidingDoors" castShadow receiveShadow frustumCulled={false} ref={mesh} args={[geo,undefined,homes.length*2]}>
    <meshStandardMaterial vertexColors roughness={.61}/>
  </instancedMesh>:null;
}
function paint(text,secondary,red){
  const c=document.createElement('canvas');
  c.width=1024;c.height=180;
  const ctx=c.getContext('2d');
  ctx.fillStyle=red?'#8c291b':'#045657';ctx.fillRect(0,0,1024,180);
  ctx.strokeStyle='#f6c77d';ctx.lineWidth=5;ctx.strokeRect(10,10,1004,160);
  ctx.textAlign='center';ctx.fillStyle='#fff5d3';ctx.font='900 78px Arial';ctx.fillText(text,512,99);
  ctx.fillStyle='#ffdb94';ctx.font='bold 32px Arial';ctx.fillText(secondary,512,146);
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return map;
}
function pavilion(red){
  const {box,rod,quad,tri,finish}=detailBuilder();
  const wood='#81442b',dark='#533729',linen='#f5e8c3',teal=red?'#ae3926':'#107e78',rim='#d9964e';
  const tube=(x,y,z,r,h,col,end=r,n=12)=>rod([x,y,z],[x,y+h,z],r,col,end,n);
  const cap=(x,y,z,r,col)=>{
    const pt=i=>[x+r*Math.cos(i*.523599),y,z+r*Math.sin(i*.523599)];
    for(let i=0;i<12;i++)tri([x,y,z],pt(i+1),pt(i),col);
  };
  box(0,-.23,0,5.68,.46,2.94,wood);
  for(let i=0;i<33;i++){
    const x=-2.72+i*.17;
    box(x,1.31,-1.411,.162,2.63,.06,i%3?wood:'#a1603c');
    box(x,.43,1.411,.161,.86,.044,i%3?'#ad653e':'#995132');
  }
  for(const d of [-1,1]){
    for(const z of [-1.35,1.59])box(d*2.72,1.28,z,.136,2.69,.136,dark);
    box(2.72*d,.35,0,.12,.71,2.85,teal);
    box(2.72*d,2.42,0,.13,.16,3.24,wood);
    rod([2.72*d,1.73,1.59],[1.93*d,2.46,1.59],.052,wood);
    for(let k=0;k<2;k++){
      const x=d*(2.19-.56*k);
      tube(x,2.18,1.36,.012,.51,dark);
      tube(x,2.03,1.36,.108,.166,'#ed7727',.17);
      tube(x,2.19,1.36,.17,.155,'#ffad37',.101);
      tube(x,1.896,1.36,.028,.139,'#b9291a');
    }
    for(const y of [1.03,1.52,2.015]){
      box(1.73*d,y,-1.16,1.71,.062,.49,rim);
      for(let i=0;i<6;i++){
        const x=d*(1.03+i*.275),color=['#ffd28c','#588978','#aa5231','#c1dfce'][i%4];
        if(y===1.52){
          tube(x,y+.032,-1.1,.074,.211,color);
          tube(x,y+.243,-1.1,.074,.081,color,.024);
          tube(x,y+.324,-1.1,.024,.045,linen);
          tube(x,y+.068,-1.1,.077,.093,linen);
        }else for(let j=0;j<4;j++)tube(x,y+.032+j*.052,-1.18,.065,.074,j===3?teal:linen,.12);
      }
    }
  }
  for(let j=0;j<20;j++){
    const x=-3.1+j*.31,tint=j%2?teal:linen;
    quad([x,2.53,1.93],[x+.31,2.53,1.93],[x+.31,3.26,0],[x,3.26,0],tint);
    quad([x,3.26,0],[x+.31,3.26,0],[x+.31,2.55,-1.62],[x,2.55,-1.62],tint);
    box(x+.155,2.435,1.93,.31,.19,.045,tint);
    tri([x,2.35,1.95],[x+.31,2.35,1.95],[x+.155,2.267,1.95],tint);
  }
  box(0,2.82,1.98,4.44,.823,.125,dark);
  box(0,.855,1.05,5.62,.105,.916,'#e2ad6c');
  box(0,.058,1.446,5.62,.1,.046,teal);
  box(0,.31,-1.11,5.28,.61,.49,dark);
  if(red){
    for(const d of [-1,1]){
      const a=d*2.02,z=4.54;
      tube(a,-.72,z,.091,.87,dark);
      box(a,.16,z,.94,.091,1.03,'#b56035');
      for(const x of [a-.731,a+.731]){
        tube(x,-.73,z,.164,.55,teal,.13);
        tube(x,-.18,z,.185,.064,'#be3d23');
        cap(x,-.115,z,.185,'#df6836');
      }
      for(const v of [z-.21,z+.22]){
        tube(a,.205,v,.078,.124,linen,.173);
        cap(a,.33,v,.165,'#d8aa56');
        if(d<0||v<z)for(let i=0;i<2;i++)rod([a+.12,.35,v+.1],[a+.278,.6,v+.052*i],.008,dark);
        for(let i=0;i<16;i++)box(a+.119*Math.cos(i*2),.335,v+.106*Math.sin(i*8),.028,.014,.019,i%3?'#47743a':'#fbceb2');
      }
      box(1.76*d,.989,1.09,1.35,.16,.62,'#2c3431');
      tube(1.76*d,1.069,1.08,.265,.26,'#a0aba8');
      cap(1.76*d,1.33,1.08,.265,'#ce7738');
      for(let i=0;i<8;i++)tube(1.07*d+.082*i,.91,1.32,.024,.15,i%2?'#a83921':rim);
    }
    for(const x of [-.64,-.19,.26,.71]){
      tube(x,.906,1.1,.098,.158,linen,.192);cap(x,1.065,1.1,.186,'#e9c783');
      for(let i=0;i<10;i++)box(x+.105*Math.sin(i*2),1.073,1.1+.12*Math.cos(i),.056,.024,.039,i%2?'#427645':'#df7035');
    }
  }else{
    // Khay đá, cá và tôm ở mặt quầy.
    for(let j=0;j<5;j++){
      const center=(j-2)*1.074;
      box(center,.941,1.067,1.044,.083,.76,'#bedae4');
      for(const d of [-1,1]){
        box(center,.989,1.067+d*.387,1.037,.14,.055,teal);
        box(center+d*.497,.989,1.067,.051,.14,.756,teal);
      }
      for(let i=0;i<24;i++)box(center+.433*Math.cos(i*14),.997,1.065+.31*Math.sin(i*8),.07,.048,.079,linen);
      for(let i=-2;i<=2;i++){
        const x=center+i*.183,z=1.13+.053*Math.sin(i*7+j);
        if(j===1||j===4){
          for(const a of [-.22,.07]){
            for(let k=0;k<7;k++){
              const t=k*.43;
              rod([x+.094*Math.cos(t),1.068,z+a+.123*Math.sin(t)],[x+.094*Math.cos(t+.43),1.069,z+a+.123*Math.sin(t+.43)],.03,'#f18555',.042,7);
            }
          }
        }else{
          const color=j===2?'#e39369':'#729ba8';
          rod([x,1.075,z-.244],[x,1.075,z+.086],.019,color,.091,10);
          rod([x,1.075,z+.086],[x,1.075,z+.21],.091,'#acc5c1',.023,10);
          tri([x,1.08,z-.19],[x-.082,1.085,z-.331],[x+.08,1.085,z-.323],color);
          rod([x,1.145,z+.132],[x,1.149,z+.141],.015,'#171c26');
        }
      }
    }
  }
  return finish();
}
function Pavilion({land,h}){
  const red=h===cafe;
  const [geo,sign]=useMemo(()=>[pavilion(red),red?paint('BẾP SÓNG','CHÁO CÁ    •    TÔM NƯỚNG',true):paint('CHỢ BẾN HÈN','HẢI SẢN    •    VĨNH THỰC',false)],[red]);
  useLayoutEffect(()=>()=>{geo.dispose();sign.dispose();},[geo,sign]);
  return <group position={[h.x,land.height(h.x,h.z),h.z]} rotation-y={h.yaw}>
    <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.64}/></mesh>
    <mesh position={[0,2.82,2.049]}><planeGeometry args={[4.36,.766]}/><meshBasicMaterial map={sign}/></mesh>
    {[-1,1].map(d=><mesh key={d} position={[d*2.19,2.025,1.36]}><sphereGeometry args={[.09,10,8]}/><meshBasicMaterial color="#ffedbd"/></mesh>)}
  </group>;
}
export function Boardwalk({land,p}){
  const group=useRef(),lamp=useRef(),beacons=useRef([]),dish=useRef();
  const food=useMemo(()=>{
    const {rod,finish}=detailBuilder();
    for(const x of [-.075,0,.075])for(let j=0;j<8;j++){
      const arc=i=>[x+.039*Math.cos(.37*i),.012+.018*Math.sin(i*.36),.089*Math.sin(i*.37-1.48)];
      rod(arc(j),arc(j+1),.027,j%2?'#f1793b':'#ff984a',.029-j*.0017,9);
    }
    return finish();
  },[]);
  useLayoutEffect(()=>()=>food.dispose(),[food]);
  useFrame(()=>{
    dish.current.visible=p.meal?.dish==='grill';
    group.current.visible=dist(p,market)<166;
    const h=p.chat?.who||([market,cafe].find(v=>dist(p,v)<9));
    lamp.current.intensity=h?(p.chat?3.5:1.7)+6*(1-p.clock.day):0;
    if(h){
      const a=h.yaw;
      lamp.current.position.set(h.x+1.13*Math.sin(a),land.height(h.x,h.z)+1.94,h.z+1.13*Math.cos(a));
    }
    fishingSpots.forEach((o,i)=>{beacons.current[i].visible=dist(p,o)<62;});
  });
  return <>
    <group ref={group} name="BenHenMarket"><Pavilion land={land} h={market}/><Pavilion land={land} h={cafe}/></group>
    <group position={[cafe.x,land.height(cafe.x,cafe.z),cafe.z]} rotation-y={cafe.yaw}>
      <mesh ref={dish} position={[2.02,.35,4.76]} geometry={food}><meshStandardMaterial vertexColors roughness={.31}/></mesh>
    </group>
    <pointLight ref={lamp} color="#ffe1b3" distance={5.8}/>
    {fishingSpots.map((o,i)=><group key={i} ref={v=>beacons.current[i]=v} position={[o.x+2,land.height(o.x+2,o.z),o.z]} rotation-y={o.yaw}>
      <mesh position-y={.74}><cylinderGeometry args={[.038,.05,1.92,7]}/><meshStandardMaterial color="#865237"/></mesh>
      <mesh position-y={1.51}><boxGeometry args={[.86,.38,.079]}/><meshStandardMaterial color="#075559"/></mesh>
      <mesh position={[0,1.51,-.05]} scale={[2.2,1,.43]}><sphereGeometry args={[.115,12,8]}/><meshBasicMaterial color="#ffd38a"/></mesh>
      <mesh position={[-.257,1.51,-.05]} rotation-z={-1.57}><coneGeometry args={[.11,.22,4]}/><meshBasicMaterial color="#ffd38a"/></mesh>
    </group>)}
  </>;
}
