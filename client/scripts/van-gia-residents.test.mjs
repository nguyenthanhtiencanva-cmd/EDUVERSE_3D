import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist} from '../src/world/roam/island.js';
import {populate} from '../src/world/roam/settlement.js';
import {yard,local,routine,floorAt,doorstep,visitVillage} from '../src/world/roam/household.js';
import {overlap,cameraArm} from '../src/world/roam/contact.js';
import {advance,createJourney,toggleBike} from '../src/world/roam/journey.js';
import {disembark,embark} from '../src/world/roam/marine.js';
import {changeVehicle,transferPose} from '../src/world/roam/transfer.js';
import {mineralMap} from '../src/world/roam/surfaces.js';
import {tidalMirror} from '../src/world/roam/reflection.js';

const data=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
populate(land);
function walk(p,n,button){
  const keys=new Set([button]);
  for(let i=0;i<n;i++)advance(p,land,keys,1/60);
}
test('Từ sân vào qua đúng cửa, không xuyên qua bếp, đi ra lại được ở mọi nhà mở',()=>{
  assert.ok(land.homes.length>=80);
  for(const h of land.homes){
    const p=createJourney();
    const yaw=h.yaw+Math.PI;
    Object.assign(p,yard(h,0,4.95),{mode:'foot',yaw,facing:yaw});
    Object.assign(p.bike,yard(h,20,20));
    walk(p,220,'KeyW');
    assert.equal(doorstep(p,land)?.inside,true);
    assert.ok(local(h,p).v> -1.9&&local(h,p).v< -1.4);
    assert.equal(floorAt(h,p,land),h.h+.366*h.size);
    walk(p,160,'KeyS');
    assert.ok(local(h,p).v>3.7);
  }
});
test('Căn Bến Hèn, lối ra và camera không xuyên lại qua cửa khi bước xuống bậc',()=>{
  const p=createJourney();
  visitVillage(p,land,false);
  const {h}=doorstep(p,land);
  const foot=yard(h,0,4.4);
  assert.ok(cameraArm(land,foot.x,foot.z,h.yaw,5.92)<1.3);
  assert.ok(cameraArm(land,p.x,p.z,p.yaw,3.7)>3.4);
  walk(p,135,'KeyW');
  assert.ok(doorstep(p,land).inside);
  visitVillage(p,land,true);
  assert.equal(doorstep(p,land).inside,true);
});
test('Lịch từng hộ lặp qua nửa đêm, đi qua cửa và tránh vật cản trong sân',()=>{
  const clips=new Set();
  for(const h of land.homes){
    let last=routine(h,0);
    for(let i=1;i<=1440;i++){
      const q=routine(h,i/60);
      assert.ok(dist(last,q)<.44);
      assert.ok(!h.parts.some(o=>overlap(q.x,q.z,.19,o)));
      assert.ok(!land.nearby(q).some(o=>o!==h&&overlap(q.x,q.z,.19,o)));
      clips.add(q.clip);
      last=q;
    }
    assert.deepEqual(last,routine(h,0));
  }
  for(const g of ['female','male']){
    const b=readFileSync(new URL('../src/assets/models/resident_'+g+'.glb',import.meta.url));
    const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
    assert.deepEqual(new Set(gltf.animations.map(a=>a.name)),clips);
    assert.ok(gltf.animations.every(a=>a.channels.length>=12));
  }
});
test('Chuyển tư thế xe và ca nô, không lặp phím, khóa ga, Esc dừng và tiếp tục',()=>{
  for(const boat of [false,true]){
    const p=createJourney(boat?'ca-no':undefined),origin={...p};
    const vessel=p.craft;
    const go=()=>boat?disembark(p,land):toggleBike(p,land);
    changeVehicle(p,go);
    assert.ok(dist(transferPose(p),origin)<.001);
    changeVehicle(p,()=>assert.fail('Không nhận lệnh lặp'));
    walk(p,24,'KeyW');
    const mid=transferPose(p);
    assert.ok(mid.lift>0&&mid.ride<1&&mid.ride>0);
    assert.equal(p.speed,0);
    p.paused=true;walk(p,180,'KeyW');assert.deepEqual(transferPose(p),mid);
    p.paused=false;walk(p,72);
    assert.equal(transferPose(p),null);
    assert.equal(p.mode,boat?'swim':'foot');
    if(boat)assert.ok(p.wakes.some(w=>w.strength>.6));
    changeVehicle(p,()=>boat?embark(p,vessel):toggleBike(p,land));
    walk(p,110);
    assert.equal(p.mode,origin.mode);
    assert.ok(dist(p,origin)<.001);
  }
});
test('Bản đồ bề mặt tuyến tính, nhám biến thiên, bộ đệm phản chiếu tùy cấu hình',()=>{
  const map=mineralMap(128),d=map.image.data;
  assert.equal(map.colorSpace,'');
  assert.ok(new Set(d.filter((_,i)=>i%4===2)).size>60);
  map.dispose();
  for(const [quality,size] of [['low',0],['medium',448],['high',768]]){
    const mirror=tidalMirror(quality);
    assert.equal(mirror.uniforms.mirrorMap.value?.image.width??0,size);
    mirror.dispose();
  }
});
