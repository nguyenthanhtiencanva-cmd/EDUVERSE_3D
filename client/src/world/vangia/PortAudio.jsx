import React, { useEffect } from 'react';
import { create } from 'zustand';
import { Volume2, VolumeX } from 'lucide-react';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../../store/useStore';
import { harborAudio } from './soundscape';
import { createVoice } from './voice';
import { weather } from './weather';

const useSound=create(()=>({status:'off'}));
const setStatus=status=>useSound.setState({status});
let active;
export const islandVoice=()=>active?.voice;
export const lipLevel=id=>active?.voice?.amplitude(id);
export const lipMotion=id=>active?.voice ? active.voice.articulation(id)??0 : undefined;
function closeAudio(){
  const previous=active;
  active=null;
  previous?.voice?.stop();
  if (previous) previous.ctx.close().catch(()=>{});
  setStatus('off');
}

export function SoundButton({dialog=false,ride=false}){
  const status=useSound(s=>s.status);
  useEffect(()=>{
    if (dialog) return;
    const visibility=()=>{
      if (!active) return;
      const {ctx}=active;
      (document.hidden ? ctx.suspend() : ctx.resume()).catch(()=>{
        if(active?.ctx===ctx){closeAudio();setStatus('error');}
      });
    };
    document.addEventListener('visibilitychange',visibility);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      closeAudio();
    };
  },[dialog]);
  async function toggle(){
    if(active){closeAudio();setStatus('off');return;}
    let ctx;
    try {
      ctx=new AudioContext();
      active={ctx};
      setStatus('on');
      await ctx.resume();
      if (ctx===active?.ctx) {
        active.sound=harborAudio(ctx);
        active.voice=createVoice(ctx,active.sound.limiter);
      }
    } catch {
      if (!ctx || ctx===active?.ctx){closeAudio();setStatus('error');}
    }
  }
  const on=status==='on';
  const Icon=on?Volume2:VolumeX;
  const label=(on?'Tắt ':'Bật ')+(dialog&&!ride?'âm thanh và lời thoại':'âm thanh 3D');
  return <button type="button" aria-pressed={on} title={label} aria-label={label} onClick={toggle}
    className={'rounded-xl p-1.5 '+(on?'bg-teal-300 text-slate-950':'hover:bg-white/10 text-slate-100')}>
    <Icon size={17}/>{dialog && <span>{on?'Tắt tiếng':ride?'Bật tiếng':'Nghe thoại'}</span>}
    {status==='error' && <span role="status" className="fixed right-4 top-28 rounded-xl bg-slate-950 p-3 text-xs">Chưa mở được âm thanh. Chạm để thử lại.</span>}
  </button>;
}

export function PortAudio(){
  useFrame(({camera,scene})=>{
    if (!active?.sound || active.ctx.state!=='running') return;
    const s=useStore.getState();
    if(s.trip.phase==='driving'){
      if(active.avatar?.name!=='BeachVisitor' || !active.avatar.parent)
        active.avatar=scene.getObjectByName('BeachVisitor');
    }else if(!active.avatar?.parent || active.avatar.name==='BeachVisitor'){
      active.avatar=scene.getObjectByName('Vinh_Thuc_Tourist');
    }
    if(active.item!==s.activeInteraction){
      active.item=s.activeInteraction;
      active.voice.speak(active.item);
    }
    active.sound.update(camera,scene,active.avatar,s.cameraMode==='fps',s.timeOfDay==='night',!!s.activeInteraction,weather.rain);
  });
  return null;
}
