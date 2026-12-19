// Chạy node bo-cuc.mjs để tạo lại mô hình minh họa, không dùng làm dữ liệu GIS.
// Bùi Thế Tâm, VinhThucBenHen.jpg, Wikimedia Commons, CC BY-SA 4.0.
// Chuyển thể bằng cách phân lớp cảnh quan và tạo hình học thủ công theo thứ tự trong ảnh.
import {writeFileSync} from 'node:fs';
let seed=257;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const verts=[],colors=[],normals=[];
function tri(a,b,c,color,light=1){
  const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
  const normal=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...normal);
  if(len<1e-8)return;
  const rgb=[16,8,0].map(s=>light*((color>>s&255)/255)**2.2);
  for(const p of [a,b,c]){
    verts.push(...p);colors.push(...rgb);normals.push(...normal.map(t=>t/len));
  }
}
function quad(a,b,c,d,t,l){
  tri(a,b,c,t,l);tri(a,c,d,t,l);
}
// Đơn vị quy ước. Từ trái sang phải khi nhìn dọc bờ về -Z.
const shore=z=>-.91+.43*Math.sin(.32*z+.6)+.13*Math.cos(.56*z);
const green=z=>3.16+.29*Math.cos(.7*z)+.19*Math.sin(1.6*z);
const wet=z=>shore(z)+.68+.12*Math.cos(1.3*z);
const h=(x,z)=>.049*Math.max(0,x-shore(z))+.071*Math.max(0,x-green(z))+.011*Math.cos(z*1.44+x*2);
const point=(x,z)=>[x,h(x,z),z];
const bands=[()=>-6,shore,wet,green,()=>6];
for(let i=0;i<120;i++){
  const z=-10+i/6,n=z+1/6;
  for(let j=0;j<4;j++){
    const a=bands[j],b=bands[j+1];
    const edge=(zz,k)=>point(a(zz)+(b(zz)-a(zz))*k,zz);
    for(let k=0;k<8;k++){
      quad(edge(z,k/8),edge(n,k/8),edge(n,(k+1)/8),edge(z,(k+1)/8),
           [0x43858a,0xb09877,0xe6c690,0x778340][j],.91+.07*rnd()+(j===0?k*.05:0));
    }
  }
  for(const off of [.04,.83,1.94,3.25]){
    if(rnd()<.12)continue;
    const surf=(v,t)=>[shore(v)-off-.11*Math.cos(2*v+off)+t,.026+.018*t,v];
    quad(surf(z,0),surf(z,.03+rnd()*.13),surf(n,.02+rnd()*.16),surf(n,0),0xe7f6ef,.8+rnd()*.18);
  }
}
for(let i=0;i<3650;i++){
  const z=rnd()*19.8-9.9, x=green(z)-.28+rnd()*(6.18-green(z));
  const y=h(x,z)-.008,l=.07+rnd()*.23,a=6.28*rnd(),dx=Math.sin(a),dz=Math.cos(a);
  tri([x-.034*dz,y,z+.034*dx],[x+.13*dx,y+l,z+.13*dz],[x+.034*dz,y,z-.034*dx],
    [0x4c7229,0x8a993b,0x657638,0x586831][i%4],.65+rnd()*.4);
}
for(let i=0;i<560;i++){
  const z=rnd()*19.9-9.95,x=green(z)-1.12+rnd()*.9,y=h(x,z)+.01;
  tri([x,y,z],[x+.028,y+.018,z+.03],[x+.05,y,z],0xffebc3,.6+.4*rnd());
}
const binary=Buffer.concat([verts,normals,colors].map(a=>Buffer.from(new Float32Array(a).buffer)));
const chunk=verts.length*4;
const doc={
  asset:{version:'2.0',generator:'Vĩnh Thực • Bố cục Bến Hèn, tỷ lệ minh họa',
    copyright:'Based on Bùi Thế Tâm, https://commons.wikimedia.org/wiki/File:VinhThucBenHen.jpg • conceptual geometry, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/'},
  scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'Bến Hèn • phác thảo, không phải bản quét'}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],
  materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.9}}],
  buffers:[{byteLength:binary.length}],
  bufferViews:[0,1,2].map(i=>({buffer:0,byteOffset:i*chunk,byteLength:chunk,target:34962})),
  accessors:[0,1,2].map(i=>({bufferView:i,componentType:5126,count:verts.length/3,type:'VEC3'}))
};
const data=new Float32Array(binary.buffer,binary.byteOffset,verts.length);
for(const op of ['min','max'])doc.accessors[0][op]=[0,1,2].map(i=>data.reduce((m,x,j)=>j%3===i?Math[op](m,x):m,data[i]));
const json=Buffer.from(JSON.stringify(doc));
const aligned=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const words=(...values)=>Buffer.from(new Uint32Array(values).buffer);
writeFileSync(new URL('ben-hen-minh-hoa.glb',import.meta.url),Buffer.concat([
  words(0x46546c67,2,28+aligned.length+binary.length,aligned.length,0x4e4f534a),
  aligned,words(binary.length,0x004e4942),binary]));
console.log('Tam giác',verts.length/9,'· byte',28+aligned.length+binary.length);
