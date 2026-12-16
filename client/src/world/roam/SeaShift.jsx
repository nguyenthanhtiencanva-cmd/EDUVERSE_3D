import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,MathUtils} from 'three';
import {detailBuilder} from '../vangia/detailGeometry';
import {islandVoice} from '../vangia/PortAudio';
import {ChevronLeft,ChevronRight,ArrowUp,ArrowDown,CirclePause} from 'lucide-react';
import {atGreen,boatAt,stageLabel} from './fishery';
import {flotation} from './marine';
import {dist} from './island';

export function ShiftControls({p,action,pedal}){
  const voice=islandVoice();
  useEffect(()=>{
    if(!p.meal||!voice)return;
    voice.speak({scope:'island',id:'NM2-meal'});
    return ()=>voice.stop();
  },[voice,p.meal]);
  if(p.meal)return <div className="panel reeling"><strong>Bếp Sóng · {p.meal.dish==='grill'?'Tôm nướng':'Cháo cá'}</strong>
    <button onClick={()=>action('Escape')}>Rời bàn</button></div>;
  const t=p.trip,name=t.phase;
  if(t.manual&&['out','return','turn'].includes(name)){
    const angle=Math.atan2(t.goal.x-p.x,t.goal.z-p.z)-p.yaw;
    const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
    const direction=Math.abs(delta)<.10?'↑':Math.abs(delta)>2.8?'↓':delta>0?'←':'→';
    return <>
      <div className="helm panel">
        <b>{name==='turn'?stageLabel.turn:t.blockedUntil>p.seconds?'Vướng tàu hoặc nước cạn · Lùi lại':
          (name==='out'?'Ngư trường':'Bến Hèn')+' · '+Math.round(dist(p,t.goal))+' m '+direction}</b>
        <span>{t.velocity<0?'Lùi · ':''}{Math.round(t.speed*3.6)} km/h</span>
        <button onClick={()=>action('Escape')}>Về bờ nhanh</button>
      </div>
      <div className="bottom strip">
        <div className="panel pedals">{pedal('KeyA','Trái',ChevronLeft)}{pedal('KeyD','Phải',ChevronRight)}</div>
        <div className="panel help">W/S ga, lùi · A/D lái · Space phanh<br/>Đi tới phao vàng để tự dừng</div>
        <div className="panel pedals">{pedal('Space','Phanh',CirclePause)}{pedal('KeyS','Lùi',ArrowDown)}{pedal('KeyW','Ga',ArrowUp)}</div>
      </div>
    </>;
  }
  const button={ready:'Thả lưới',haul:'Kéo lưới',sort:'Thả cá nhỏ',loaded:'Về giao cá'}[name];
  return <div className="panel reeling" aria-live="polite">
    <strong>{name==='haul'&&t.slack&&t.cool?'Dây chùng · Canh phao xanh':stageLabel[name]}</strong>
    {name==='haul'?<div><span className="beat" style={{background:atGreen(t)?'#61ffbd':'#ff9756'}}/>
      {atGreen(t)?'Kéo ngay':'Chờ'} · {t.pulls}/4</div>:
      name==='out'||name==='return'||name==='soak'?<progress max={1} value={name==='soak'?t.age/3.5:name==='return'?1-t.at:t.at}/>:
      <span>{name==='sort'?'Giữ cá lớn, trả cá nhỏ về biển':name==='loaded'?'Tiền công tại chợ · 24 vỏ sò':'Tàu Bình Minh · Bến Hèn'}</span>}
    <div>
      {name!=='return'&&name!=='loaded'&&<button onClick={()=>action('Escape')}>Về bờ</button>}
      {button&&<button className="main" disabled={name==='haul'&&t.cool>0} onClick={()=>action(name==='loaded'?'KeyN':'KeyK')}>{button} · {name==='loaded'?'N':'K'}</button>}
    </div>
  </div>;
}

function trawler(){
  const {box,rod,quad,tri,finish}=detailBuilder();
  const blue='#07667f',rail='#ecbb62',red='#ab3a25',ink='#172c36',glass='#183d47',trim='#eee5c8';
  const rows=[[-4.9,1.55,.12],[-4.4,1.76,.06],[-2.8,1.88,0],[1.1,1.92,0],[2.7,1.77,.12],[4.32,1.04,.47],[5.5,.035,.78]];
  const layer=([z,w,r],s)=>[[0,-1+r,z],[w*s*.86,-.32+r,z],[w*s,.35+r,z],[w*s,.48+r,z],[w*s,.93+r,z],[w*s,1.04+r,z],[w*s*.94,1.04+r,z],[w*s*.94,.68+r,z],[0,.68+r,z]];
  for(const s of [-1,1]){
    for(let i=1;i<rows.length;i++){
      const a=layer(rows[i-1],s),b=layer(rows[i],s);
      [red,blue,trim,blue,red,rail,blue,'#b27a49'].forEach((c,j)=>quad(a[j],a[j+1],b[j+1],b[j],c));
      rod(a[2],b[2],.032,ink);
      for(let n=1;n<=5;n++){
        const k=n/6;
        const point=o=>[o[7][0]*k,o[7][1]+.006,o[7][2]];
        rod(point(a),point(b),.009,'#775334');
      }
    }
    for(const i of [0,rows.length-1]){
      const a=layer(rows[i],s);
      for(let j=0;j<7;j++)tri(a[j],a[j+1],a[8],j===4?red:blue);
    }
    for(const z of [-4.46,-2.8,.3,1.43]){
      rod([1.71*s,1.13,z],[1.94*s,.74,z],.022,trim);
      for(let i=0;i<14;i++){
        const tire=k=>[1.94*s,.54+.292*Math.sin(Math.PI*k/7),z+.292*Math.cos(Math.PI*k/7)];
        rod(tire(i),tire(i+1),.099,ink);
      }
    }
    for(const z of [-1.62,-.82,-.02,.78]){
      box(1.18*s,2.02,z,.087,.854,.68,glass);
      box(1.24*s,1.6,z,.16,.053,.79,red);
    }
    for(const z of [-1.77,1.02])rod([s*1.38,2.71,z],[s*1.38,3.25,z],.035,trim);
    rod([s*1.38,3.25,-1.77],[s*1.38,3.25,1.02],.04,trim);
    rod([s*1.42,.77,-4.09],[s*1.28,3.72,-3.47],.069,rail);
    rod([0,5.68,.5],[1.28*s,3.72,-3.47],.018,ink);
    rod([0,5.67,.5],[1.26*s,1.25,3.71],.018,ink);
    box(s*.81,.924,-2.8,.93,.49,.99,blue);
    box(s*.81,1.18,-2.8,.97,.075,1.025,trim);
    for(let j=0;j<4;j++)box(s*.81,.744+j*.102,-3.301,.9,.022,.038,rail);
    for(let i=0;i<9;i++)rod([s*(.78+.047*i),1.24,-2.81],[s*(.78+.047*i),1.25,-2.8],.01,ink);
  }
  box(0,1.65,-.42,2.35,1.89,3.13,trim);
  box(0,1.11,-.42,2.4,.76,3.2,blue);
  box(0,2.67,-.42,2.93,.19,3.69,red);
  box(0,2.78,-.42,2.89,.052,3.63,rail);
  for(const d of [-1,1])for(let j=-1;j<=1;j++)box(j*.73,2.04,-.42+1.57*d,.603,.85,.078,glass);
  rod([0,2.72,.5],[0,5.88,.5],.072,trim,.042);
  rod([-1.28,3.72,-3.47],[1.28,3.72,-3.47],.075,rail);
  rod([-.78,4.47,.5],[.78,4.47,.5],.046,trim);
  rod([-.52,3.64,.5],[.52,3.64,.5],.103,trim);
  for(let i=-2;i<=2;i++)rod([i*.529,3.42,-3.47],[i*.529,3.77,-3.47],.124,'#ffe7af',.076,12);
  // Cuộn dây trên boong mũi.
  for(let i=0;i<60;i++){
    const point=k=>[.88+Math.cos(k*.45)*.338,.84+k*.004,2.67+Math.sin(k*.45)*.338];
    rod(point(i),point(i+1),.035,rail);
  }
  box(-.67,1.021,-3.83,1.42,.37,.17,'#804533');
  return finish();
}
function seine(){
  const {rod,finish}=detailBuilder();
  const pt=(i,j)=>[1.72+j*.674,.054-.91*Math.sin(Math.PI*j/12)-.18*Math.sin(i*.46),-4.13+i*.32-j*.12];
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
    if(i<12)rod(pt(i,j),pt(i+1,j),.018,'#11453e');
    if(j<12)rod(pt(i,j),pt(i,j+1),.013,'#237f71');
    if(i%2===0&&j===12){
      const [x,,z]=pt(i,j);rod([x,-.076,z],[x,.18,z],.156,i%4?'#fff2c6':'#ff702e',.118,10);
    }
  }
  return finish();
}
export function FishingBoat({p}){
  const wheel=useRef(),beacon=useRef(),root=useRef(),net=useRef(),small=useRef(),crate=useRef(),flag=useRef();
  const [geo,web]=useMemo(()=>[trawler(),seine()],[]);
  useLayoutEffect(()=>()=>{geo.dispose();web.dispose();},[geo,web]);
  useFrame(()=>{
    const t=p.trip,b=t?.vessel||boatAt(0),o=root.current;
    beacon.current.visible=!!t?.manual&&['out','turn','return'].includes(t.phase);
    if(beacon.current.visible)beacon.current.position.set(t.goal.x,p.clock.tide+.25+.12*Math.sin(p.seconds*2),t.goal.z);
    o.visible=dist(p,b)<345;
    if(!o.visible)return;
    const wave=flotation(b,p);
    o.position.set(b.x,wave.y,b.z);
    o.rotation.set(wave.pitch*.47,b.yaw,wave.roll*.44,'YXZ');
    wheel.current.rotation.z=b.bank*4.4;
    flag.current.rotation.x=.14*Math.sin(p.seconds*5);
    net.current.visible=t?.net>.04;
    if(net.current.visible){
      net.current.scale.x=t.net;
      net.current.position.x=1.72*(1-t.net);
      net.current.position.y=.14+.09*Math.sin(p.seconds*2);
    }
    crate.current.visible=!!t&&!!(t.caught||['sort','loaded'].includes(t.phase));
    const jump=t?.phase==='loaded'?MathUtils.clamp(t.age,0,1):0;
    small.current.visible=t?.phase==='sort'||jump>0&&jump<1;
    small.current.position.set(.81+2.8*jump,1.29+4*jump*(1-jump)-1.52*jump,-2.7);
    small.current.rotation.z=.15*Math.sin(14*p.seconds)-jump*1.44;
  });
  return <>
    <group ref={beacon}>
      <mesh><cylinderGeometry args={[.45,.96,1.14,12]}/><meshStandardMaterial color="#fe9225"/></mesh>
      <mesh position-y={1.76}><cylinderGeometry args={[.084,.12,3,8]}/><meshStandardMaterial color="#ffe3a0"/></mesh>
      <mesh position-y={3.6}><sphereGeometry args={[.52,10,8]}/><meshBasicMaterial color="#ffd43b"/></mesh>
      <mesh position-y={6.4} rotation-z={Math.PI}><coneGeometry args={[1.29,2.15,5]}/><meshBasicMaterial color="#ffcf33"/></mesh>
    </group>
    <group ref={root} name="BinhMinh">
    <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.53}/></mesh>
    <mesh position={[.81,1.445,-3.31]}><boxGeometry args={[.25,.52,.18]}/><meshStandardMaterial color="#25454a"/></mesh>
    <mesh position={[.81,1.83,-3.31]}><boxGeometry args={[.38,.32,.22]}/><meshStandardMaterial color="#af672d"/></mesh>
    <group ref={wheel} position={[.81,1.88,-3.485]}>
      <mesh><torusGeometry args={[.215,.024,8,32]}/><meshStandardMaterial color="#222527"/></mesh>
      {[0,1,2].map(i=><mesh key={i} rotation-z={i*Math.PI/3}><boxGeometry args={[.43,.018,.02]}/><meshStandardMaterial color="#dbbb76"/></mesh>)}
    </group>
    <mesh ref={net} geometry={web}><meshStandardMaterial vertexColors roughness={.38}/></mesh>
    <mesh ref={flag} position={[0,5.42,-.11]} rotation-y={Math.PI/2}>
      <planeGeometry args={[1.24,.72]}/><meshStandardMaterial color="#e74321" side={DoubleSide}/></mesh>
    <group ref={crate}>{[-1,0,1].map(i=><mesh key={i} position={[-.79+i*.24,1.28,-2.8]} scale={[.107,.13,.41]}>
      <sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#82afbf" metalness={.37} roughness={.24}/></mesh>)}</group>
    <group ref={small}>
      <mesh scale={[.249,.103,.073]}><sphereGeometry args={[1,15,9]}/><meshStandardMaterial color="#deac69" roughness={.27}/></mesh>
      <mesh position-x={-.257} rotation-z={-1.57} scale-x={1.2} scale-z={.31}><coneGeometry args={[.111,.19,5]}/><meshStandardMaterial color="#aa5436"/></mesh>
      {[-1,1].map(d=><mesh key={d} position={[.163,.027,d*.051]}><sphereGeometry args={[.021,8,6]}/><meshStandardMaterial color="#162836"/></mesh>)}
    </group>
  </group></>;
}
