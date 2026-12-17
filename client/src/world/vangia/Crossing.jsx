import {useLayoutEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';

// Hai canvas khác tỷ lệ. Giữ khung cũ trên màn hình tới khi canvas đích đã vẽ xong.
let active,cover;
export function holdScene(){
  const state=active?.();
  if(!state||cover)return;
  const {gl,scene,camera}=state;
  const shot=document.createElement('canvas'),source=gl.domElement;
  shot.width=source.width;shot.height=source.height;
  Object.assign(shot.style,{position:'fixed',inset:0,width:'100%',height:'100%',zIndex:10000,pointerEvents:'none'});
  try{
    gl.render(scene,camera);
    shot.getContext('2d').drawImage(source,0,0);
  }catch{return;}
  document.body.append(shot);
  cover={shot,source,timeout:setTimeout(()=>{shot.remove();if(cover?.shot===shot)cover=null;},9000)};
}
export function releaseScene(){
  if(!cover)return;
  const {shot,timeout}=cover;cover=null;
  clearTimeout(timeout);
  const fade=shot.animate([{opacity:1},{opacity:0}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:550});
  fade.onfinish=fade.oncancel=()=>shot.remove();
}
export function Crossing(){
  const get=useThree(s=>s.get),frames=useRef(0);
  useLayoutEffect(()=>{
    active=get;
    return ()=>{if(active===get)active=null;};
  },[get]);
  useFrame(({gl})=>{
    if(cover&&cover.source!==gl.domElement&&++frames.current===3)releaseScene();
  });
  return null;
}
