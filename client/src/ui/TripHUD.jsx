import React, { useEffect } from 'react';
import { Ticket, Ship, Car, X, Camera, Pause, Play, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, CirclePause } from 'lucide-react';
import {holdScene,releaseScene} from '../world/vangia/Crossing';
import { useStore } from '../store/useStore';
import { atStop, distanceToStop, STOPS, FARE } from '../world/vangia/trip';
import { useRide, controls, clearRide, VOYAGE, CROSSING, ROAD_END } from '../world/vangia/ride';
import { SoundButton } from '../world/vangia/PortAudio';
import { WeatherButton } from '../world/vangia/Weather.jsx';
import { BEACHES, parkingAt, nearestBeach } from '../world/vangia/islandTerrain';
import { TourDialog } from './TourDialog';

const fareId=n=>'VG08 · '+String(n).padStart(3,'0');
const icons={counter:Ticket,dock:Ship,garage:Car};
export function TripButton({position}){
  const {phase,coins,serial}=useStore(s=>s.trip);
  const arriving=useStore(s=>Boolean(s.playerTeleport));
  const travel=useStore(s=>s.travel);
  useEffect(()=>{
    function visit(e){
      if(e.code==='KeyF' && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey)travel('visit');
    }
    window.addEventListener('keydown',visit);
    return ()=>window.removeEventListener('keydown',visit);
  },[travel]);
  const stop=STOPS[phase], Icon=icons[phase];
  if(!stop || arriving)return null;
  const near=atStop(position,phase);
  return <div className="mt-2 flex items-center gap-2 text-xs">
    <button type="button" onClick={()=>travel('visit')}
      className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-300 px-2 font-bold text-slate-950 hover:bg-teal-200">
      <kbd className="tour-desktop-tip rounded-md bg-slate-950 px-2 py-1 text-white">F</kbd>
      <Icon size={16}/>{near?stop.action:stop.label}
      {!near && <span className="font-medium">· {Math.round(distanceToStop(position,phase))} m</span>}
    </button>
    {phase==='garage' && coins>=FARE ?
      <button className="p-2 text-teal-200" onClick={()=>travel('repeat')}>Đi tàu lại</button> :
      <span className="px-1 font-semibold text-teal-100">{phase==='dock'?fareId(serial):coins+' xu'}</span>}
  </div>;
}
export function TripDialog({item}){
  const {coins,serial}=useStore(s=>s.trip);
  const close=useStore(s=>s.closeInteraction);
  const travel=useStore(s=>s.travel);
  const buy=item.id==='counter',drive=item.id==='garage';
  function depart(explore){
    holdScene();
    travel('confirm');
    if(useStore.getState().trip.phase==='driving'){
      controls.clear();useRide.setState({explore});
    }else releaseScene();
  }
  const Icon=icons[item.id];
  return <TourDialog label={item.action} onDismiss={close} className="vg-booking">
    <div className="p-5">
      <div className="flex items-center justify-between gap-2 text-sm font-medium text-teal-200">
        <span>{item.speaker}</span>
        <div className="flex items-center [&>button]:flex [&>button]:items-center [&>button]:gap-2">
          <SoundButton dialog/>
          <button onClick={close} aria-label="Đóng" className="p-2"><X size={18}/></button>
        </div>
      </div>
      <p className="my-3 text-sm leading-relaxed">{item.description}</p>
      <div className="rounded-2xl bg-amber-50 p-4 text-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-widest">{drive?'Tuyến ven biển':'Vé ngắm vịnh'}</span>
          <span className="font-mono text-sm">{drive?'VT · 01':fareId(serial+Number(buy))}</span>
        </div>
        <h2 className="mt-3 flex items-center gap-2 text-xl font-bold"><Icon size={24}/>{drive?'Xe điện Vĩnh Thực':'Tàu Vĩnh Thực 08'}</h2>
        <p className="mt-1 text-sm">{drive?'Vạn Gia → Bến Hèn → Đầu Đông → Hải đăng':'Cảng Vạn Gia → Vịnh → Cảng Vạn Gia'}</p>
        <div className="mt-4 flex justify-between border-t border-dashed border-slate-400 pt-3 text-sm font-bold">
          <span>{drive?'Tự lái · Có trợ lái':'1 hành khách'}</span>
          <span>{drive?'Miễn phí':buy?FARE+' xu':'Đã thanh toán'}</span>
        </div>
      </div>
      <p className="my-3 text-xs leading-relaxed text-slate-300">
        {drive?'Giữ W để chạy, A/D để lái, S để lùi, phím cách để phanh. Nhấn F ở mỗi bãi để xuống đi bộ. Tuyến mô phỏng rút gọn.':
          buy?'Ví có '+coins+' xu. Vé và xu chỉ dùng trong trò chơi, không có giá trị giao dịch.':
          'Vé dùng một lần. Khi tàu về bến, bạn có thể khám phá đảo bằng xe điện.'}
      </p>
      <button onClick={()=>travel('confirm')} disabled={buy && coins<FARE}
        className="w-full rounded-xl bg-teal-300 p-3 font-bold text-slate-950 hover:bg-teal-200 disabled:opacity-40">
        {buy?'Mua vé · '+FARE+' xu':drive?'Bắt đầu lái':'Lên tàu'}
      </button>
      {drive&&<>
        <button className="mt-2 w-full rounded-xl bg-white/10 p-3 font-bold" onClick={()=>depart('toan-canh-van-gia')}>Toàn cảnh · Cảng Vạn Gia</button>
        <button className="mt-2 w-full rounded-xl bg-white/10 p-3 font-bold" onClick={()=>depart('ben-van-gia')}>Ra bến ca nô đi Mũi Ngọc</button>
        <button className="mt-2 w-full rounded-xl bg-amber-200 p-3 font-bold text-slate-950" onClick={()=>depart('van-gia-ben-hen')}>Xe máy · Dẫn đường tới Bến Hèn</button>
        <button className="mt-2 w-full rounded-xl bg-white/10 p-3 font-bold" onClick={()=>depart('cang-van-gia')}>Xe máy · Khám phá toàn đảo</button>
      </>}
    </div>
  </TourDialog>;
}

const keys={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
const toggleView=()=>useRide.setState(s=>({onboard:!s.onboard}));
function toggleBeach(){
  const {walking,parking,distance,paused}=useRide.getState();
  if(parking || paused || (!walking && !parkingAt(distance)))return;
  controls.clear();
  useRide.setState({parking:walking?'leave':'arrive',walking:false,onboard:false,speed:0,nearTraffic:false});
}
function pause(){
  controls.clear();
  useRide.setState(s=>({paused:!s.paused}));
}
function Pedal({code,label,icon:Icon}){
  const release=()=>controls.delete(code);
  return <button aria-label={label} className="size-12 touch-none justify-center bg-white/10 active:bg-teal-600"
    onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);controls.add(code);}}
    onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}><Icon size={24}/></button>;
}
export function RideHUD({sailing}){
  const travel=useStore(s=>s.travel);
  const {paused,onboard,speed,distance,walking,parking,carDistance,nearTraffic}=useRide();
  useEffect(()=>{
    function key(e){
      const code=keys[e.code]??e.code;
      if(e.type==='keyup'){controls.delete(code);return;}
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      if(code==='KeyV' && !e.repeat)toggleView();
      if(code==='KeyF' && !e.repeat)toggleBeach();
      if(code==='Escape' && !e.repeat)pause();
      if(['KeyW','KeyA','KeyS','KeyD','Space','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(code)){
        e.preventDefault();
        if(!useRide.getState().paused && !useRide.getState().parking)controls.add(code);
      }
    }
    const reset=()=>controls.clear();
    window.addEventListener('keydown',key);
    window.addEventListener('keyup',key);
    window.addEventListener('blur',reset);
    return ()=>{
      window.removeEventListener('keydown',key);
      window.removeEventListener('keyup',key);
      window.removeEventListener('blur',reset);
      if(useStore.getState().trip.phase!=='driving')clearRide();
    };
  },[]);
  const end=distance>=ROAD_END;
  const beach=walking?nearestBeach(distance):parkingAt(distance);
  const next=BEACHES.find(b=>b.station>distance);
  const toGo=Math.ceil((next?.station??ROAD_END)-distance);
  const info=sailing ? distance<CROSSING?'Đang lên tàu':'Về bến sau '+Math.ceil(VOYAGE-distance)+' giây' :
    end?'Đã đến hải đăng':parking?parking==='leave'?(nearTraffic?'Chờ xe đi qua':'Đang nhập làn'):'Đang đỗ xe':
    walking?'Đi bộ · Cách xe '+Math.round(carDistance)+' m':
    nearTraffic?'Trợ lái · Giữ khoảng cách':beach?beach.name:(next?.name??'Hải đăng')+' · '+toGo+' m';
  return <div className="vg-ride pointer-events-none fixed inset-0 z-30 flex select-none flex-col justify-between p-3 text-sm text-white sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="rounded-2xl bg-slate-950/90 px-4 py-3">
        <div className="flex items-center justify-between gap-4 font-bold">
          {sailing?'Vĩnh Thực 08':walking?beach.name:'Xe điện'} <span className="tabular-nums text-teal-200">{Math.round(speed*3.6)} km/h</span>
        </div>
        <p className="my-1 text-xs">{info}</p>
        <div className="h-1 overflow-hidden rounded-lg bg-white/25">
          <div className="h-full bg-teal-300" style={{width:distance*100/(sailing?VOYAGE:ROAD_END)+'%'}}/>
        </div>
      </div>
      <div className="flex gap-1 rounded-2xl bg-slate-950/90 p-1">
        <SoundButton dialog ride/><WeatherButton/>
        <button aria-label="Đổi góc nhìn" title="Đổi góc nhìn (V)" onClick={toggleView} className={onboard?'bg-teal-700':''}><Camera size={18}/></button>
        <button aria-label={paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{paused?<Play size={18}/>:<Pause size={18}/>}</button>
        <button onClick={()=>travel('return')}>Về bến</button>
      </div>
    </div>
    {!sailing&&!parking&&!paused&&<button className="absolute left-3 top-28 bg-slate-950/90 text-xs font-bold text-teal-200" onClick={()=>{
      controls.clear();holdScene();
      useRide.setState({explore:walking?'bai-'+beach.key:end?'hai-dang':'cang-van-gia'});
    }}>{walking?'Bơi và khám phá đảo':'Xe máy · Toàn đảo'}</button>}
    {paused && <button onClick={pause} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/95"><Play size={17}/>Tiếp tục</button>}
    {!sailing && <span className="absolute bottom-0 right-1 bg-slate-950/65 px-1 text-[9px] text-white/90">Tuyến rút gọn · Copernicus DEM · © OpenStreetMap</span>}
    {!paused && !sailing && !parking && <>
      {beach && !parking && <button onClick={toggleBeach}
        className={`absolute whitespace-nowrap bg-teal-300 font-bold text-slate-950 ${walking?'bottom-24 right-3':'bottom-20 left-1/2 -translate-x-1/2'}`}>
        <kbd className="tour-desktop-tip">F</kbd>{walking?'Trở lại xe':'Xuống xe · '+beach.name}
      </button>}
      {end && <button className="absolute left-1/2 top-1/2 -translate-x-1/2 bg-teal-300 font-bold text-slate-950"
        onClick={()=>useStore.getState().setWorldScope('lighthouse')}>Vào tham quan hải đăng</button>}
      <div className="flex items-end justify-between gap-1">
        <div className="flex gap-1 rounded-2xl bg-slate-950/90 p-1">
          <Pedal code="KeyA" label={walking?"Đi trái":"Lái trái"} icon={ChevronLeft}/><Pedal code="KeyD" label={walking?"Đi phải":"Lái phải"} icon={ChevronRight}/>
        </div>
        <p className="hidden rounded-xl bg-slate-950/85 p-2 text-xs sm:block">{walking?'WASD đi bộ · Shift chạy · Kéo để nhìn · V đổi góc':'W / S đi, lùi · A / D lái · Space phanh · V góc nhìn'}</p>
        <div className="flex gap-1 rounded-2xl bg-slate-950/90 p-1">
          {!walking && <Pedal code="Space" label="Phanh" icon={CirclePause}/>}
          <Pedal code="KeyS" label="Lùi" icon={ArrowDown}/><Pedal code="KeyW" label={walking?"Đi tới":"Ga"} icon={ArrowUp}/>
        </div>
      </div>
    </>}
  </div>;
}
