import { Vector3 } from 'three';
import { detailBuilder } from './detailGeometry.js';

export const ENTRIES=[-6,4,14];
export const ROWS=[34,37.6,41.2];
export const SEATS=[-12,20];
export const UNDER_ROOF=(x,z)=>x>-26 && x<34 && z>22 && z<50;

// GLB ghép nhiều công trình theo vật liệu. Chỉ bỏ tam giác trên mặt trước
// nhà ga đã giải lượng tử, giữ hai tường hồi, tường sau, mái, nền và cột.
export function openFront(scene) {
  scene.updateMatrixWorld(true);
  const edits=[];
  scene.traverse(mesh=>{
    if(!mesh.isMesh || !['MAT_Son_trang','MAT_Kinh'].includes(mesh.material.name))return;
    const {geometry:g}=mesh;
    const p=new Vector3(),attr=g.attributes.position;
    const front=new Uint8Array(attr.count);
    for(let i=0;i<attr.count;i++){
      p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
      front[i]=p.z>27.61 && p.z<28.1 && p.x>-22.12 && p.x<30.12 && p.y<9.62 && p.y>-.12;
    }
    const keep=[], index=g.index.array;
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];
      if(!(front[a] && front[b] && front[c])) keep.push(a,b,c);
    }
    if(keep.length===index.length)return;
    const edited=g.clone();
    edited.setIndex(keep);
    mesh.geometry=edited;
    edits.push(()=>{mesh.geometry=g;edited.dispose();});
  });
  return ()=>edits.forEach(restore=>restore());
}

export function hallBounds(box) {
  const frame='#254c58',wall='#e1dacb';
  let start=-22;
  for(const x of [...ENTRIES,32.5]){
    const end=x-2.5;
    box((start+end)/2,1.5,27.94,end-start,3,.19,frame);
    start=x+2.5;
  }
  box(4,6.25,27.94,52,6.5,.18,frame);
  box(4,.039,38.05,51.85,.09,20.3,'#cfbfaa');
  box(4,5.28,38,51.91,.18,20,wall);
  for(const x of [-21.86,29.86])box(x,2.6,38,.24,5.2,20,wall);
  box(4,2.6,47.74,51.9,5.2,.32,wall);
  for(const x of SEATS) for(const z of ROWS)box(x,.57,z,5.92,1.02,.82,frame);
  box(4,.62,42.4,13.9,1.14,1.36,frame);
  for(const x of [-18,26])for(const z of [31.5,44.6])box(x,.56,z,1.6,1,1.6,wall);
}

// Tách kính để giữ phản chiếu trời và mây theo thời tiết.
export function hallGlass(){
  const {box,finish}=detailBuilder();
  for(const [a,b] of [[-20,-8.5],[-3.5,1.5],[6.5,11.5],[16.5,28]]){
    box((a+b)/2,1.6,27.84,b-a,2.8,.09,'#356274');
  }
  box(4,5.8,27.84,48,5.6,.09,'#356274');
  return finish();
}

export function hallShell(){
  const {box,rod,finish}=detailBuilder();
  const paper='#e1dbce',trim='#164352',oak='#bc7946';
  for(const x of [-21,29])box(x,4.75,27.97,2,9.5,.2,paper);
  for(const x of [-21.87,29.87])box(x,2.61,38,.24,5.2,20,paper);
  box(4,2.61,47.74,51.9,5.2,.32,paper);
  box(4,5.28,38,51.9,.18,20,paper);
  box(4,8.95,27.94,48,1.1,.2,paper);
  box(4,4.6,27.8,48,.36,.38,paper);
  for(const [a,b] of [[-20,-8.5],[-3.5,1.5],[6.5,11.5],[16.5,28]]){
    box((a+b)/2,.14,27.94,b-a,.28,.24,trim);
    for(let x=a;x<b;x+=2.4)box(x,1.6,27.87,.092,2.88,.28,trim);
  }
  for(let x=-20;x<=28;x+=3) box(x,5.7,27.82,.11,5.55,.24,paper);
  for(const x of ENTRIES){
    box(x,3.04,27.85,5.35,.26,.68,trim);
    for(const side of [-1,1])box(x+side*2.55,1.5,27.8,.16,3,.54,trim);
  }
  // Trần nan gỗ, dầm ngang và mảng gỗ sau quầy.
  for(let i=0;i<123;i++)box(-21.6+i*.42,5.04,37.92,.21,.31,19.84,i%3===0?'#754127':'#93542f');
  for(const side of [-1,1]){
    const x=4+25.65*side;
    box(x,.41,38,.19,.65,19.45,trim);
    box(x,4.36,38,.19,.43,19.45,trim);
    for(let i=0;i<41;i++)box(x,2.4,28.67+i*.46,.11,3.45,.083,oak);
    box(x-side*.11,2.44,38,.24,2.78,10.67,trim);
  }
  for(const z of [29,35,41,46.8])box(4,4.82,z,51.8,.23,.42,trim);
  for(let i=0;i<77;i++) box(-5.5+i*.25,2.42,47.36,.207,4.73,.39,i%4===0?'#995731':oak);
  for(const x of [-14,22]){
    box(x,1.98,47.46,12.5,3.78,.16,trim);
    for(let j=-6;j<=6;j++)box(x+j*.92,1.88,47.29,.05,3.6,.16,oak);
  }
  // Ghế băng kim loại với lưng tựa, chân và tay vịn rời.
  for(const x of SEATS)for(const z of ROWS) {
    box(x,.39,z,5.8,.102,.14,'#455e64');
    for(let i=-4;i<=4;i++){
      const a=x+i*.65, tint=i===0?'#d69543':i%2?'#127c88':'#1b6675';
      box(a,.54,z,.59,.095,.56,tint);
      box(a,.87,z-.27,.59,.56,.08,tint);
      box(a,1.15,z-.27,.59,.036,.09,'#b7cdc6');
      if(i%2===0)for(const s of [-1,1]){
        box(a+s*.307,.64,z,.035,.47,.04,'#8a999b');
        box(a+s*.307,.85,z,.047,.043,.42,trim);
      }
    }
    for(const s of [-2.38,0,2.38]){
      box(x+s,.25,z,.14,.4,.13,trim);
      box(x+s,.118,z,.21,.057,.74,trim);
    }
  }
  for(const x of [-18,26])for(const z of [31.5,44.6]){
    box(x,.54,z,1.61,.91,1.61,paper);
    box(x,.99,z,1.55,.06,1.55,'#644a34');
    for(let i=0;i<36;i++){
      const a=i*2.4,r=.45+.34*Math.sin(i*7);
      rod([x,1,z],[x+r*Math.sin(a),1.45+.86*(i%7)/7,z+r*Math.cos(a)],.102,
        ['#446d42','#578445','#799441'][i%3],.006,5);
    }
  }
  box(4,.61,42.4,13.9,1.06,1.32,trim);
  box(4,1.16,42.4,14.02,.105,1.45,paper);
  for(let j=0;j<80;j++)box(-2.85+j*.173,.61,41.716,.12,.84,.08,oak);
  for(const x of [-.4,4,8.4]){
    box(x+.86,1.32,42.4,.095,.23,.106,trim);
    box(x+.86,1.49,42.37,.58,.34,.063,'#162d35');
    box(x+.86,1.49,42.334,.5,.27,.016,'#327789');
    box(x-1.43,1.4,41.99,.34,.36,.095,trim);
    box(x,3.43,42.36,4.27,.91,.17,trim);
    for(const s of [-1,1])rod([x+s*1.72,3.84,42.36],[x+s*1.72,5.2,42.36],.019,trim);
  }
  return finish();
}

export function hallLamps(){
  const {box,finish}=detailBuilder();
  for(let i=0;i<16;i++)for (const z of [31.9,38.1,44]){
    box(-19.65+3.15*i,4.82,z,.174,.085,4.58,'#fff6d3');
  }
  box(4,1.087,41.656,13.93,.043,.061,'#ffd67f');
  for(const side of [-1,1])box(4+25.41*side,4.09,38,.06,.074,19.4,'#ffe8b2');
  return finish();
}
