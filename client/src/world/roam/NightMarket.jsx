import React,{useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {CanvasTexture,DoubleSide,SRGBColorSpace} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {nightMarket as site,nightOpen} from './islandLife';
import {dist} from './island';

function signboard(){
  const c=document.createElement('canvas');
  c.width=2048;c.height=128;
  const ctx=c.getContext('2d');
  ['TRÁI CÂY','CHỢ ĐÊM  •  BẾN HÈN','HẢI SẢN'].forEach((name,i)=>{
    const x=i*683;
    ctx.fillStyle=['#184841','#77251f','#163d55'][i];ctx.fillRect(x,0,683,128);
    ctx.strokeStyle='#efa85e';ctx.lineWidth=4;ctx.strokeRect(x+9,8,664,112);
    ctx.textAlign='center';ctx.fillStyle='#ffe9a5';
    ctx.font='bold 58px system-ui';ctx.fillText(name,x+341,84,630);
  });
  const t=new CanvasTexture(c);
  t.colorSpace=SRGBColorSpace;t.anisotropy=4;
  return t;
}
function build(){
  const wood=detailBuilder(),lights=detailBuilder(),goods=detailBuilder();
  const {box,rod,quad}=wood;
  const beam='#653222',honey='#cb8446',slate='#1d3033';
  for(const row of [-1,0,1]){
    const x=row*4.94,paint=['#155254','#9c3024','#12445e'][row+1];
    for(const d of [-1,1]){
      box(x+d*2.412,1.23,1.34,.09,2.96,.09,beam);
      box(x+d*2.412,1.48,-1.31,.105,3.07,.1,beam);
      rod([x+d*2.36,1.71,1.33],[x+d*1.65,2.59,1.33],.042,honey);
    }
    box(x,.432,1.05,4.85,.89,.8,paint);
    box(x,.91,1.05,4.91,.092,.87,honey);
    box(x,1.43,-1.36,4.95,2.91,.09,beam);
    for(let j=0;j<22;j++){
      const a=x-2.47+j*.225,tint=j%2?paint:'#ffcb7b';
      box(a+.111,.41,1.46,.184,.81,.043,j%2?beam:'#98532d');
      box(a+.11,1.19,-1.268,.211,2.69,.089,j%3?'#914827':'#7b331c');
      quad([a,2.58,1.73],[a+.226,2.58,1.73],[a+.226,3.55,-.23],[a,3.55,-.23],tint);
      quad([a,3.55,-.23],[a+.226,3.55,-.23],[a+.226,2.77,-1.72],[a,2.77,-1.72],tint);
      box(a+.112,2.5,1.726,.225,.19,.031,tint);
    }
    for(const h of [1.01,1.67]){
      box(x,h,-1.03,4.79,.067,.468,honey);
      for(let i=0;i<13;i++){
        if(i>3&&i<9)continue;
        const a=x+(i-6)*.347;
        goods.rod([a,h+.04,-1],[a,h+.29,-1],.105,i%2?'#914021':'#0a564a',.091,10);
        goods.rod([a,h+.29,-1],[a,h+.39,-1],.094,'#ffcd74',.041,10);
        goods.rod([a,h+.12,-1],[a,h+.22,-1],.105,'#ffe8a4',.101,10);
      }
    }
    // Lồng đèn giấy xếp nếp, hai vòng tre, tua chỉ và dây treo.
    for(let j=-2;j<=2;j++){
      const a=x+j*1.01,y=j===0?2.24:2.1-.1*Math.cos(j*4),z=1.69;
      const color=(j+row)%2?'#ff571c':'#ffca5b';
      rod([a,2.55,z],[a,y-.36,z],.012,beam);
      for(let k=0;k<8;k++){
        const r=i=>.092+.092*Math.sin(i*Math.PI/8);
        lights.rod([a,y-.19+k*.048,z],[a,y-.142+k*.048,z],r(k),color,r(k+1),12);
        if(k%2===0)rod([a,y-.194+k*.048,z],[a,y-.188+k*.048,z],r(k)+.004,'#aa3514',r(k)+.005,12);
      }
      for(const h of [y-.21,y+.21])rod([a,h-.02,z],[a,h+.02,z],.104,beam);
      lights.rod([a,y-.22,z],[a,y-.35,z],.012,'#ff8e36',.031);
    }
    for(let j=-2;j<=2;j++){
      const a=x+j*.89;
      goods.box(a,1,1.05,.81,.093,.64,row?slate:'#98613c');
      if(row===-1){
        for(let f=0;f<12;f++){
          const u=a+(f%4-1.5)*.183,v=.856+Math.floor(f/4)*.19;
          const tint=['#eabe3c','#eb6a2d','#80ae44'][(f+j+3)%3];
          goods.rod([u,1.04,v],[u,1.14,v],.047,tint,.096,8);
          goods.rod([u,1.14,v],[u,1.22,v],.096,tint,.042,8);
        }
      }else for(let i=-2;i<=2;i++){
        const u=a+i*.151;
        if(!row){
          goods.rod([u,1.071,.76],[u,1.071,1.48],.009,'#cca566');
          goods.rod([u,1.077,.823],[u,1.077,1.14],.016,'#ffb867',.072,8);
          for(let k=0;k<5;k++){
            goods.rod([u,1.077,.94+k*.043],[u,1.077,.95+k*.043],.043+k*.008,'#994522');
            goods.rod([u,1.077,1.143],[u+(k-2)*.034,1.074,1.267+.036*Math.sin(k)],.018,'#e47845',.006);
          }
        }else{
          goods.rod([u,1.097,.84],[u,1.097,1.124],.018,'#528591',.068,9);
          goods.rod([u,1.097,1.124],[u,1.097,1.262],.068,'#becfcf',.024,9);
          goods.tri([u-.069,1.084,.78],[u+.069,1.084,.78],[u,1.111,.93],'#f58e38');
          goods.box(u,1.157,1.16,.023,.015,.023,slate);
        }
      }
    }
  }
  for(let i=0;i<37;i++){
    const q=j=>[(j-18)*.407,3.07+.41*Math.cos(j*Math.PI/9),3.5];
    const [x,y,z]=q(i);
    if(i<36)rod(q(i),q(i+1),.012,slate);
    lights.rod([x,y,z],[x,y-.11,z],.038,i%3?'#fff7ac':'#ff802d',.063,8);
  }
  for(const d of [-1,1])rod([7.33*d,-.76,3.5],[7.33*d,3.56,3.5],.057,beam);
  return [wood.finish(),lights.finish(),goods.finish(),signboard()];
}
export function NightMarket({land,p}){
  const root=useRef(),open=useRef(),sign=useRef();
  const assets=useMemo(build,[]),[wood,lights,goods,map]=assets;
  useLayoutEffect(()=>()=>assets.forEach(a=>a.dispose()),[assets]);
  useFrame(()=>{
    root.current.visible=dist(site,p)<125;
    open.current.visible=nightOpen(p);
    sign.current.color.setScalar(nightOpen(p)?1.45:.46);
  });
  return <group ref={root} name="ChoDemBenHen" rotation-y={site.yaw} position={[site.x,land.height(site.x,site.z),site.z]}>
    <mesh geometry={wood} receiveShadow castShadow><meshStandardMaterial vertexColors side={DoubleSide}/></mesh>
    <mesh position={[0,3.01,1.755]}><planeGeometry args={[14.8,.92]}/><meshBasicMaterial ref={sign} map={map} toneMapped={false}/></mesh>
    <group ref={open}>
      <mesh geometry={lights}><meshBasicMaterial vertexColors toneMapped={false}/></mesh>
      <mesh geometry={goods}><meshStandardMaterial vertexColors roughness={.36} side={DoubleSide}/></mesh>
      {[-1,0,1].map(i=><pointLight key={i} position={[i*4.93+.41,2.09,1.23]} distance={6.7} intensity={i?10:2.2} color={i?'#ffb164':'#ffdfb4'}/>)}
      <pointLight position={[-1.04,2.83,4.22]} intensity={12} distance={8} color="#ff9b53"/>
    </group>
  </group>;
}
