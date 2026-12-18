import React,{useEffect,useRef,useState} from 'react';
import {Box3,Group,LoadingManager,Vector3} from 'three';
import {inspectAsset,maxBytes,anchorAt} from './surveyAsset.js';
import './survey.css';

function release(object){
  if(object.dispose){object.dispose();return;}
  const materials=new Set();
  object.traverse(o=>{
    o.geometry?.dispose();
    if(o.material)for(const m of [o.material].flat())materials.add(m);
  });
  for(const m of materials){
    for(const t of Object.values(m))if(t?.isTexture){t.dispose();t.source.data?.close?.();}
    m.dispose();
  }
}

async function load(file){
  if(file.size>maxBytes)throw Error('Giới hạn 80 MiB mỗi tệp.');
  const bytes=await file.arrayBuffer(),kind=inspectAsset(bytes);
  const digest=globalThis.crypto?.subtle&&await crypto.subtle.digest('SHA-256',bytes);
  const key=digest&&'vt-survey-1-'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  let object,bounds;
  try{
    if(kind==='Gaussian'){
      const {SplatMesh}=await import('@sparkjsdev/spark');
      object=new SplatMesh({fileBytes:new Uint8Array(bytes),fileName:'scene.ply'});
      await object.initialized;
      bounds=object.getBoundingBox(true);
    }else{
      const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
      const manager=new LoadingManager().setURLModifier(url=>{
        if(!url.startsWith('blob:'))throw Error('Chỉ nhận tài nguyên nhúng trong GLB.');
        return url;
      });
      object=(await new GLTFLoader(manager).parseAsync(bytes,'')).scene;
      object.traverse(o=>{if(o.isLight||o.isCamera)o.visible=false;});
      bounds=new Box3().setFromObject(object);
    }
    const center=bounds.getCenter(new Vector3()),size=bounds.getSize(new Vector3());
    const extent=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(extent)||extent<1e-6)throw Error('Dữ liệu 3D trống hoặc sai kích thước.');
    const root=new Group();
    root.add(object);
    object.position.sub(center);
    return {kind,root,extent,key,dispose:()=>release(object)};
  }catch(error){if(object)release(object);throw error;}
}

const defaults={distance:6,side:0,height:1.55,width:3,turn:0,tilt:0,roll:0};
const axes=[['width','Cỡ',.25,25,.25],['distance','Xa',1,35,.25],['side','Ngang',-15,15,.1],
  ['height','Cao',-8,12,.05],['turn','Xoay',-180,180,1],['tilt','Nghiêng',-180,180,1],['roll','Lật',-180,180,1]];
const snapshot=p=>({x:p.x,z:p.z,yaw:p.yaw});

export default function Survey({p,land,setPlacement}){
  const [item,setItem]=useState(null),[params,setParams]=useState(defaults);
  const [status,setStatus]=useState('Chọn GLB hoặc Gaussian PLY · tối đa 80 MiB');
  const [busy,setBusy]=useState(false);
  function save(){
    try{
      localStorage.setItem(item.asset.key,JSON.stringify({origin:item.origin,params}));
      setStatus('Đã lưu vị trí trên trình duyệt. Mở lại cùng tệp để khôi phục.');
    }catch{setStatus('Trình duyệt không cho lưu vị trí.');}
  }
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  useEffect(()=>()=>item?.asset.dispose(),[item?.asset]);
  useEffect(()=>{
    if(!item){setPlacement(null);return;}
    const {x,z}=anchorAt(item.origin,params);
    const deg=Math.PI/180;
    setPlacement({object:item.asset.root,position:[x,land.height(x,z)+params.height,z],
      scale:params.width/item.asset.extent,rotation:[params.tilt*deg,params.turn*deg,params.roll*deg,'YXZ']});
  },[item,params,land,setPlacement]);

  async function choose(e){
    const file=e.target.files[0];
    if(!file)return;
    e.target.value='';
    setBusy(true);setStatus('Đang đọc tệp trên thiết bị…');
    try{
      const asset=await load(file);
      if(!mounted.current){asset.dispose();return;}
      let saved=null;
      try{
        const value=asset.key&&JSON.parse(localStorage.getItem(asset.key));
        if(value&&['x','z','yaw'].every(k=>Number.isFinite(value.origin[k])&&Math.abs(value.origin[k])<100000)&&
          axes.every(([k,,min,max])=>Number.isFinite(value.params[k])&&value.params[k]>=min&&value.params[k]<=max))saved=value;
      }catch{/* storage may be disabled */}
      setParams(saved?.params??defaults);setItem({asset,origin:saved?.origin??snapshot(p)});
      setStatus(`${asset.kind} · ${file.name}${saved?' · Đã khôi phục vị trí':''}`);
    }catch(error){setStatus('Không nạp được. '+error.message);}
    finally{if(mounted.current)setBusy(false);}
  }
  return <details className="survey" open onKeyDown={e=>e.stopPropagation()}>
    <summary>Khảo sát 3D</summary>
    <p>Chỉ xem trên máy · Không tải tệp lên mạng</p>
    <label className="pick">Chọn tệp 3D<input type="file" accept=".glb,.ply" disabled={busy} onChange={choose}/></label>
    <output aria-live="polite">{status}</output>
    {item&&<>
      {axes.map(([id,title,min,max,step])=><label className="axis" key={id}>{title}
        <input type="range" min={min} max={max} step={step} value={params[id]}
          onChange={e=>setParams({...params,[id]:Number(e.target.value)})}/>
        <span>{params[id]}{step===1?'°':' m'}</span></label>)}
      <button onClick={()=>{setItem({...item,origin:snapshot(p)});setParams(defaults);}}>Đặt trước mặt</button>
      {item.asset.key&&<button onClick={save}>Lưu vị trí</button>}
      <button disabled={busy} onClick={()=>{setItem(null);setStatus('Đã gỡ khỏi cảnh.');}}>Gỡ</button>
      <p>Vị trí ước lượng · Chưa có va chạm</p>
    </>}
  </details>;
}
