import React,{Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {Camera,Map,Pause,Play,Timer,ChevronLeft,ChevronRight,ArrowUp,ArrowDown,CirclePause} from 'lucide-react';
import {useStore} from '../../store/useStore';
import {atmosphereUniforms,harborTexture} from '../vangia/atmosphere';
import {WeatherButton} from '../vangia/Weather.jsx';
import {clearRide} from '../vangia/ride';
import {SoundButton,PortAudio} from '../vangia/PortAudio';
import {PerfProbe,STATS_ENABLED} from '../PerfProbe';
import {bounds,destinations,dist,roads,terrain,closest} from './island';
import {bearing,createJourney,navigate,notify,toggleBike} from './journey';
import {changeVehicle} from './transfer';
import {Conversation,FishingControls,Journal,talk,targetOf,Tracker} from './IslandJournal';
import {castLine,doorNear,familyName,footGuide,market,cafe,nightMarket,nightOpen,fishingSpots,nearbySpeaker,spotAt,startLife,toggleDoor} from './islandLife';
import {NightMarket} from './NightMarket';
import {Boardwalk} from './Boardwalk';
import {canBoard,castOff,crewAction} from './fishery';
import {FishingBoat,ShiftControls} from './SeaShift';
import {Angling} from './Angling';
import {Residents} from './Residents';
import {Explorer} from './Explorer';
import {Launches} from './Launch';
import {boatNearby,disembark,embark} from './marine';
import {circuit,seaTarget,startCircuit} from './circuit';
import {port} from './island';
import {Reef} from './Reef';
import {RoadLife} from './RoadLife';
import {Ocean} from './Ocean';
import {Landscape} from './Landscape';
import {mineralMap} from './surfaces';
import {yard,visitVillage,routine} from './household';
import {populate} from './settlement';
import './roam.css';

let pending;
function loadLand(){
  return pending??=fetch(import.meta.env.BASE_URL+'terrain/vinh-thuc.f32').then(r=>{
    if(!r.ok)throw Error('DEM '+r.status);
    return r.arrayBuffer();
  }).then(buffer=>{
    const land=terrain(buffer);
    land.chunks=populate(land);
    return land;
  }).catch(err=>{pending=null;throw err;});
}
function Scene({land,p,keys,quality,ready}){
  const u=useMemo(()=>({...atmosphereUniforms(harborTexture(512),'day'),tide:{value:0},below:{value:0},
    mineral:{value:mineralMap(quality==='low'?512:1024)}}),[quality]);
  useEffect(()=>{ready(true);return ()=>{u.grain.value.dispose();u.mineral.value.dispose();};},[u,ready]);
  return <>
    <Explorer {...{land,p,keys}}/>
    <Ocean {...{p,u,quality,land}}/>
    <Landscape {...{land,p,u,quality}}/>
    <Launches p={p}/>
    <FishingBoat p={p}/>
    <Boardwalk {...{land,p}}/>
    <NightMarket {...{land,p}}/>
    <Angling {...{land,p}}/>
    <Residents {...{land,p,quality}}/>
    <RoadLife land={land} p={p}/>
    <Reef land={land} p={p}/>
    <PortAudio/>
    {STATS_ENABLED&&<PerfProbe/>}
  </>;
}
const [left,top,right,bottom]=bounds;
function coastMap(land){
  const c=document.createElement('canvas');
  c.width=(right-left)/5;c.height=(bottom-top)/5;
  const ctx=c.getContext('2d');
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
    const h=land.node(left+i*5,top+j*5);
    ctx.fillStyle=h<0?'#103e53':h<1.2?'#d7bd89':h<3?'#51846b':h<9?'#386553':'#2c4e42';
    ctx.fillRect(i,j,1,1);
  }
  return c;
}
function Chart({p,land,full}){
  const ref=useRef();
  const atlas=useMemo(()=>coastMap(land),[land]);
  useEffect(()=>{
    function paint(){
      const ctx=ref.current.getContext('2d'),w=ref.current.width,h=ref.current.height;
      // Tách các quầy cách nhau 7 m khi đi bộ, thu nhỏ dần khi rời chợ.
      const zoom=p.mode==='foot'?Math.min(1,Math.max(0,(39-dist(p,market))/23)):0;
      const k=full?w/(right-left):1.16+4.75*zoom;
      const x0=full?left:p.x-w/(2*k),z0=full?top:p.z-h/(2*k);
      const xy=o=>[(o.x-x0)*k,(o.z-z0)*k];
      ctx.fillStyle='#103e53';ctx.fillRect(0,0,w,h);
      ctx.drawImage(atlas,(left-x0)*k,(top-z0)*k,k*(right-left),k*(bottom-top));
      function stroke(line,color,width){
        ctx.beginPath();
        line.forEach((n,i)=>i?ctx.lineTo(...xy(n)):ctx.moveTo(...xy(n)));
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
      }
      for(const line of roads)stroke(line,'#d0dfc2',full?2:6);
      if(p.auto)stroke([p,...p.line],'#ffe359',full?4:7);
      const dot=(o,color,r)=>{
        const [x,z]=xy(o);
        ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#092532';ctx.lineWidth=3;ctx.stroke();
      };
      if(!full)for(const h of land.homes){
        if(dist(p,h)>115)continue;
        const [x,y]=xy(h);
        ctx.fillStyle='#ffce77';ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x,y-6);ctx.lineTo(x+6,y);ctx.fill();
        ctx.fillRect(x-4,y,8,5);
      }
      destinations.forEach((s,i)=>{
        dot(s,s===p.target?'#fbd283':'#ecfff6',full?13:7);
        if(full){ctx.fillStyle='#112e39';ctx.textAlign='center';ctx.font='bold 17px system-ui';ctx.fillText(i+1,xy(s)[0],xy(s)[1]+6);}
      });
      if(!full){
        for(const o of [market,cafe,nightMarket,...fishingSpots]){
          if(dist(p,o)>128)continue;
          const [x,y]=xy(o);
          ctx.fillStyle='#073143';ctx.fillRect(x-9,y-9,18,18);
          ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff5c7';
          ctx.fillText(o===market?'C':o===cafe?'Ă':o===nightMarket?'Đ':'≈',x,y+5);
        }
        const target=targetOf(p);
        if(target){
          const [x,y]=xy(p.mode==='foot'?footGuide(p,target):target.to);
          ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.strokeStyle='#ffd055';ctx.lineWidth=3;ctx.stroke();
        }
      }
      if(p.mode==='boat'&&p.mark!=null){
        stroke([...circuit,circuit[0]],'#6ae3ed',full?2:3);
        if(full)for(const b of circuit)dot(b,'#78d0d9',4);
        const target=seaTarget(p);
        stroke([p,target],'#ffe765',full?3:4);
        dot(target,'#ffc32a',full?9:12);
      }
      if(p.mode!=='boat')for(const b of p.boats)dot(b,'#32c9ff',full?6:8);
      if(p.mode!=='bike')dot(p.bike,'#ff883c',10);
      ctx.save();ctx.translate(...xy(p));ctx.rotate(-p.yaw);
      ctx.beginPath();ctx.moveTo(0,17);ctx.lineTo(-12,-11);ctx.lineTo(0,-6);ctx.lineTo(12,-11);ctx.closePath();
      ctx.fillStyle='#58ffea';ctx.fill();ctx.stroke();ctx.restore();
      if(!full){ctx.fillStyle='#fff';ctx.font='bold 24px system-ui';ctx.fillText('B',w/2-8,27);}
    }
    paint();const timer=setInterval(paint,130);return ()=>clearInterval(timer);
  },[p,atlas,full]);
  return <canvas ref={ref} width={full?1000:274} height={full?525:274} className={full?'chart':'radar'} aria-label="Vị trí trên đảo"/>;
}
function heading(p){
  const target=seaTarget(p);
  const a=Math.atan2(target.x-p.x,target.z-p.z)-p.yaw;
  const d=Math.atan2(Math.sin(a),Math.cos(a));
  return Math.abs(d)<.22?'↑':Math.abs(d)>2.68?'↓':d>0?'←':'→';
}
const aliases={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
function Panel({p,land,keys,exit}){
  const [,refresh]=useState(0);
  const [journal,setJournal]=useState(false);
  const [map,setMap]=useState(false);
  const update=()=>refresh(i=>i+1);
  const portBoat=()=>dist(p,port)<21 && dist(p.boats[0],port)<22;
  function board(){
    const b=boatNearby(p)||(portBoat()?p.boats[0]:null);
    if(b&&(p.mode==='swim'||Math.abs(p.speed)<2.1))changeVehicle(p,()=>embark(p,b));
    else notify(p,'Dừng lại gần ca nô để lên tàu');
  }
  function action(code){
    if(p.meal||p.trip){
      keys.clear();
      if(p.meal){if(code==='Escape')p.meal=null;}
      else crewAction(p,code);
      update();return;
    }
    if(p.chat){
      if(code==='Escape'){keys.clear();p.chat=null;update();}
      return;
    }
    if(p.cast){
      if(code==='Escape')p.cast=null;
      else if(code==='KeyK')castLine(p);
      update();return;
    }
    if(journal||code==='KeyJ'&&!p.paused&&!p.transfer){
      if(!journal||code==='KeyJ'||code==='Escape'){
        keys.clear();p.paused=!journal;setJournal(!journal);
      }
      return;
    }
    if(map&&code!=='Escape'&&code!=='KeyM')return;
    if(code==='KeyM'||(map&&code==='Escape')){
      keys.clear();p.paused=!map;setMap(!map);return;
    }
    if(code==='Escape'){keys.clear();p.paused=!p.paused;}
    if(p.paused){update();return;}
    if(p.transfer)return;
    if(code==='KeyN'){keys.clear();castOff(p,true);update();return;}
    if(code==='KeyR'||code==='KeyO'||code==='KeyK'){
      keys.clear();
      if(code==='KeyR')talk(p);
      if(code==='KeyO')toggleDoor(p);
      if(code==='KeyK')castLine(p);
      update();return;
    }
    if(code==='KeyH'&&p.room){
      const {inside,h}=p.room;
      p.pitch=.117;
      p.yaw=bearing(p,yard(h,0,inside?2.23:2.14));
    }
    if(code==='KeyV'&&!p.room?.inside&&!p.room?.porch)p.view=!p.view;
    if(code==='KeyT')p.fast=!p.fast;
    if(code==='KeyF'){
      keys.clear();
      if(p.room?.inside||p.room?.porch){notify(p,'Ra sân để lên xe');return;}
      if(p.mode==='boat'){
        changeVehicle(p,()=>{
          if(!disembark(p,land))notify(p,'Giảm ga và phanh trước khi xuống nước');
        });
      }else if(boatNearby(p))board();
      else changeVehicle(p,()=>toggleBike(p,land));
    }
    if(code==='KeyB'&&p.mode==='foot'){
      if(land.height(p.x,p.z)<p.clock.tide-.24)notify(p,'Lên bờ để đổi trang phục');
      else p.suit=!p.suit;
    }
    if(code==='KeyG'&&p.mode!=='bike')return;
    if(code==='KeyG'&&dist(p,p.target.stop)<3&&p.mode==='bike'){keys.clear();p.paused=true;setMap(true);return;}
    if(code==='KeyG'){
      keys.clear();
      if(p.auto)p.auto=false;
      else navigate(p,p.target);
    }
    if(code==='KeyC'&&p.mode==='swim'){
      p.dive=!p.dive;
      if(p.dive&&p.clock.tide-land.height(p.x,p.z)<1.9)notify(p,'Bơi xa bờ hơn để lặn sâu');
    }
    update();
  }
  useEffect(()=>{
    const tick=setInterval(update,110);
    const down=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
      if(p.chat&&e.code!=='Escape')return;
      const code=aliases[e.code]||e.code;
      if(['Space','KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(code)){
        if(e.code==='Space'&&e.target.tagName==='BUTTON'&&p.paused)return;
        e.preventDefault();if(!p.paused&&!p.cast&&!p.chat&&(!p.trip||p.trip.manual)&&!p.meal)keys.add(code);
      }else if(!e.repeat)action(code);
    };
    const up=e=>keys.delete(aliases[e.code]||e.code);
    const reset=()=>keys.clear();
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',reset);
    return ()=>{
      clearInterval(tick);reset();
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',reset);
    };
  },[map,journal,p,keys,land]);
  const pedal=(code,label,Icon)=>{
    const release=()=>keys.delete(code);
    return <button aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add(code);}}
      onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}><Icon size={21}/></button>;
  };
  const boat=p.mode==='boat',byBoat=boatNearby(p),bike=p.mode==='bike',swim=p.mode==='swim',near=dist(p,p.bike)<3.3;
  const {hour,tide,rising}=p.clock,fmt=n=>String(Math.floor(n)).padStart(2,'0');
  const nearestBoat=closest(p,p.boats);
  const local=closest(p,destinations);
  const room=p.room;
  const who=nearbySpeaker(p),fishing=spotAt(p),door=doorNear(room);
  const back=p.mode==='foot'?footGuide(p):p.bike;
  const household=room?routine(room.h,hour):null;
  const title=who&&who.role!=='home'?who.title:room?.inside?'Nhà ven biển':dist(p,local)<95?local.name:'Đảo Vĩnh Thực';
  const status=p.transfer?(boat?'Đang lên ca nô':bike?'Đang lên xe':p.transfer.boat?'Đang xuống nước':'Đang xuống xe'):boat?'Ca nô · '+Math.round(Math.abs(p.speed)*3.6)+' km/h':swim?(p.dive?'Lặn · '+p.immersion.toFixed(1)+' m':'Đang bơi'):bike?'Xe máy · '+Math.round(Math.abs(p.speed)*3.6)+' km/h':'Đi bộ';
  if(p.meal||p.trip)return <div className="isle shift">
    <div className="strip"><div className="panel"><strong>{p.meal?'Bếp Sóng':'Tàu Bình Minh'}</strong>
    <div className="tide">{p.meal?'Bến Hèn':'Nghề ngư dân · '+Math.round(p.trip.at*122)+' m'}</div></div><div className="panel"><SoundButton/></div></div>
    <ShiftControls {...{p,action,pedal}}/>
    <small>Đảo thu nhỏ · Copernicus DEM · © OpenStreetMap</small>
  </div>;
  return <div className={'isle'+(p.chat?' chatting':'')+(p.cast?' angling':'')}>
    <div className="strip">
      <div className="panel">
        <strong>{boat&&dist(p,local)>95?'Biển Vĩnh Thực':title}</strong><div>{status}</div>{swim&&p.sighting&&p.immersion>1&&<div className="tide">{p.sighting}</div>}
        <div className="tide">{fmt(hour)}:{fmt(hour%1*60)} · Triều {rising?'↑':'↓'} {tide.toFixed(2)} m</div>
      </div>
      <div className="tools panel">
        <SoundButton/><WeatherButton/>
        {!(room?.inside||room?.porch)&&<button aria-label="Đổi góc nhìn" onClick={()=>action('KeyV')}><Camera size={18}/></button>}
        <button aria-label="Tua thời gian" aria-pressed={p.fast} onClick={()=>action('KeyT')}><Timer size={18}/>{p.fast?'×20':''}</button>
        <button aria-label={p.paused?'Tiếp tục':'Tạm dừng'} onClick={()=>action('Escape')}>{p.paused?<Play size={16}/>:<Pause size={16}/>}</button>
        <button onClick={exit}>Về bến</button>
      </div>
    </div>
    <button className="map-toggle" onClick={()=>action('KeyM')} aria-label="Bản đồ đảo">
      <Chart p={p} land={land}/><b><Map size={14}/> Bản đồ</b>
    </button>
    {!map&&!journal&&!p.paused&&!p.transfer&&!p.chat&&!p.cast&&<Tracker p={p} show={()=>action('KeyJ')}/>}
    {p.chat?<Conversation p={p} update={update} close={()=>action('Escape')}/>:
      p.cast?<FishingControls {...{p,action}}/>:
      journal?<Journal p={p} close={()=>action('KeyJ')}/>:
      map?<div className="isle-map panel">
      <div className="strip"><strong>{boat?'Định hướng trên biển':'Chọn điểm đến'}</strong><button onClick={()=>action('KeyM')}>Đóng ×</button></div>
      <Chart p={p} land={land} full/>
      <div className="targets">{destinations.map((s,i)=><button key={s.id} onClick={()=>{
        if(bike)navigate(p,s);
        else {p.target=s;p.mark=null;}
        p.paused=false;setMap(false);
      }}>{i+1} · {s.name}</button>)}</div>
      {boat&&<button className="main" onClick={()=>{startCircuit(p);p.paused=false;setMap(false);}}>Theo 34 phao quanh đảo</button>}
      <p>{boat?'Tự lái theo các phao vàng. Chọn địa danh để xem hướng thẳng tới bờ và rời tuyến phao.':bike?'Xe sẽ tự đi theo đường. Nhấn phím lái để tự điều khiển.':'Trên bản đồ nhỏ, nhà vàng mở cửa đón khách. Chấm cam là xe máy, chấm xanh dương là ca nô.'}</p>
    </div>:p.paused?<button className="resume panel" onClick={()=>action('Escape')}>▶ Tiếp tục</button>:<>
      {!p.transfer&&<div className="intent">
        {!nightOpen(p)&&dist(p,nightMarket)<6&&<div className="panel">Chợ đêm · 18–23 giờ · T để tua</div>}
        {who&&<button className="main" onClick={()=>action('KeyR')}>Trò chuyện · {who.name} · R</button>}
        {door&&<button className="main" onClick={()=>action('KeyO')}>{p.doors.get(room.h)?.closed?'Mở cửa':'Đóng cửa'} · O</button>}
        {canBoard(p)&&<button className="main" onClick={()=>action('KeyN')}>Lái tàu cá · N</button>}
        {fishing&&<button className="main" onClick={()=>action('KeyK')}>Thả câu · K</button>}
        {room&&<button className="panel household" onClick={()=>action('KeyH')}>
          <span>{familyName(room.h)} · {household.label}</span>
          <b>{room.inside?'Nhìn về cửa ra':'Nhìn về cửa nhà'} · H</b>
        </button>}
        {p.noticeUntil>p.seconds&&<div className="panel">{p.notice}</div>}
        {boat&&<button className="panel" onClick={()=>action('KeyM')}>{p.mark!=null?(p.passed+1)+'/34 · ':''}{seaTarget(p).name} · {Math.round(dist(p,seaTarget(p)))} m · {heading(p)}</button>}
        {!boat&&!byBoat&&portBoat()&&<button className="panel" onClick={()=>{keys.clear();board();}}>Ra ca nô</button>}
        {!who&&!room&&p.mode==='foot'&&land.height(p.x,p.z)>p.clock.tide-.24&&<button className="panel" onClick={()=>action('KeyB')}>{p.suit?'Mặc đồ đi đường':'Mặc đồ bơi'}</button>}
        {!who&&!fishing&&!room&&!boat&&!bike&&!byBoat&&!portBoat()&&dist(p,nearestBoat)<100&&<button className="panel" onClick={()=>{
          p.dive=false;p.yaw=Math.atan2(nearestBoat.x-p.x,nearestBoat.z-p.z);
        }}>Nhìn về ca nô · {Math.round(dist(p,nearestBoat))} m</button>}
        {bike&&<button className="panel" onClick={()=>action('KeyG')}>
          {dist(p,p.target.stop)<3?'Chọn điểm tiếp theo':(p.auto?'Dừng dẫn đường':'Dẫn đường')+' · '+p.target.name+' · '+Math.round(dist(p,p.target.stop))+' m'}</button>}
        {swim&&<button className="main" onClick={()=>action('KeyC')}>{p.dive?'Nổi lên':'Lặn xuống'}</button>}
        {!room?.inside&&!room?.porch&&(boat||byBoat?
          <button className="main" onClick={()=>action('KeyF')}>{boat?'Xuống nước':'Lên ca nô'}</button>:
          bike||near?<button className="main" onClick={()=>action('KeyF')}>{bike?'Xuống xe':'Lên xe'}</button>:
          <button className="panel" onClick={()=>{p.yaw=bearing(p,back);p.dive=false;}}>
            {back.label||'Nhìn về xe'} · {Math.round(dist(p,back))} m
          </button>)}
      </div>}
      <div className="strip bottom">
        <div className="panel pedals">{pedal('KeyA','Trái',ChevronLeft)}{pedal('KeyD','Phải',ChevronRight)}</div>
        <div className="help panel">{room?'WASD đi · Q/E xoay · H hướng về cửa':boat?'W/S ga, lùi · A/D lái · Space phanh · F xuống nước':byBoat?'F lên ca nô · WASD di chuyển':bike?'WASD lái · Space phanh · F xuống · G dẫn đường':swim?'WASD bơi · C lặn / nổi · Shift bơi nhanh':'WASD đi · Shift chạy · Q/E xoay · F lên xe'}<br/>J sổ · M bản đồ · {room?.inside||room?.porch?'':'V góc nhìn · '}T tua giờ · Esc dừng</div>
        <div className="panel pedals">{bike||boat?pedal('Space','Phanh',CirclePause):pedal('ShiftLeft','Tăng tốc',Timer)}{pedal('KeyS','Lùi',ArrowDown)}{pedal('KeyW',bike||boat?'Ga':'Tiến',ArrowUp)}</div>
      </div>
    </>}
    <small>Đảo thu nhỏ · Copernicus DEM · © OpenStreetMap</small>
  </div>;
}
export default function OpenIsland({start}){
  const quality=useStore(s=>s.quality),[ready,setReady]=useState(false);
  const [land,setLand]=useState(),[failed,setFailed]=useState(false);
  const keys=useMemo(()=>new Set(),[]);
  const [p]=useState(()=>createJourney(start,start==='cho-dem'?19.25:({night:21,sunset:17.6})[useStore.getState().timeOfDay]??8));
  useEffect(()=>{
    let live=true;
    loadLand().then(v=>{if(live){
      if(start==='xom-bien'||start==='nha-dan')visitVillage(p,v,start==='nha-dan');
      startLife(p,start);
      setLand(v);
    }}).catch(()=>{if(live)setFailed(true);});
    return ()=>{live=false;};
  },[]);
  const exit=()=>{useStore.getState().travel('return');clearRide();};
  const drag=useRef();
  return <>
    <div className="absolute inset-0 touch-none" onPointerDown={e=>{
      if(p.trip||p.meal||p.chat||p.cast||p.paused||p.transfer||p.mode==='bike'||p.mode==='boat')return;
      e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.pointerId,e.clientX,e.clientY];
    }} onPointerMove={e=>{
      if(p.trip||p.meal||p.chat||p.cast||!drag.current||drag.current[0]!==e.pointerId||p.paused)return;
      p.yaw-=(e.clientX-drag.current[1])*.006;
      p.pitch=Math.max(-.13,Math.min(.64,p.pitch+(e.clientY-drag.current[2])*.004));
      drag.current=[e.pointerId,e.clientX,e.clientY];
    }} onLostPointerCapture={()=>{drag.current=null;}}>
      {land&&<Canvas shadows={quality!=='low'} dpr={[1,quality==='low'?1:1.45]} camera={{near:.08,far:840,fov:56}}>
        <Suspense fallback={null}><Scene {...{land,p,keys,quality}} ready={setReady}/></Suspense>
      </Canvas>}
    </div>
    {ready?<Panel {...{p,land,keys,exit}}/>:<div className="absolute inset-0 grid place-content-center bg-slate-950 text-white">
      {failed?'Không đọc được dữ liệu địa hình.':'Đang dựng đường và bờ biển Vĩnh Thực…'}<button className="mt-6 text-teal-200" onClick={exit}>Về bến</button></div>}
    {STATS_ENABLED&&<div id="perf-overlay" className="absolute top-28 left-2 bg-black text-xs text-white"/>}
  </>;
}
