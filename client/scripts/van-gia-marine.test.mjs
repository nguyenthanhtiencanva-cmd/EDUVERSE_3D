import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist,beaches} from '../src/world/roam/island.js';
import {advance,bearing,createJourney,turn} from '../src/world/roam/journey.js';
import {clearance,embark,boatNearby,disembark,flotation} from '../src/world/roam/marine.js';
import {overlap,solveContacts} from '../src/world/roam/contact.js';
import {circuit} from '../src/world/roam/circuit.js';
import {populate} from '../src/world/roam/settlement.js';

const data=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
const features=[...populate(land).values()].flat();
const key=new Set(['KeyW']),brake=new Set(['Space']);
const run=(p,n,buttons)=>{for(let i=0;i<n;i++)advance(p,land,buttons,1/60);};

test('Vòng biển dùng chính nút ga và lái, đủ 34 phao từ cả ba điểm neo',()=>{
  for(const idx of [0,1,2]){
    const p=createJourney();
    embark(p,p.boats[idx]);
    assert.ok(clearance(p.craft,land,p.boats,p.craft)>0);
    for(let i=0;i<60*520&&p.mark!=null;i++){
      const error=turn(p.yaw,bearing(p,circuit[p.mark]))-p.craft.steer*.19;
      const buttons=new Set([Math.abs(error)>.85?'Space':'KeyW']);
      if(Math.abs(error)>.02)buttons.add(error>0?'KeyA':'KeyD');
      advance(p,land,buttons,1/60,.24);
      assert.ok(!p.impact);
    }
    assert.equal(p.mark,null);
    assert.equal(p.passed,34);
  }
});
test('Boong nhấp nhô, sóng theo tốc độ, tạm dừng và phanh trước khi xuống nước',()=>{
  const p=createJourney('ca-no'),boat=p.craft;
  const h=flotation(boat,p);
  run(p,210,key);
  assert.notEqual(h.pitch,flotation(boat,p).pitch);
  assert.ok(p.wakes.length>12&&p.wakes.length<=24);
  assert.ok(p.wakes.at(-1).strength>p.wakes[0].strength);
  assert.equal(disembark(p,land),false);
  p.paused=true;
  const snapshot=[p.x,p.z,p.seconds,p.speed,p.wakes.at(-1)];
  run(p,60,brake);
  assert.deepEqual([p.x,p.z,p.seconds,p.speed,p.wakes.at(-1)],snapshot);
  p.paused=false;run(p,180,brake);
  assert.ok(disembark(p,land));
  assert.equal(p.mode,'swim');assert.equal(p.suit,true);
  assert.equal(boatNearby(p),boat);
  p.immersion=1.5;assert.equal(boatNearby(p),null);
  p.immersion=0;embark(p,boat);assert.equal(dist(p,boat),0);
});
test('Lái thẳng vào đảo bị chặn ở mạn, có thể lùi ra khơi',()=>{
  const p=createJourney('ca-no');
  p.yaw=p.craft.yaw=0;
  for(let i=0;i<120&&!p.impact;i++)advance(p,land,key,1/60);
  assert.ok(p.impact);
  assert.ok(clearance(p.craft,land,p.boats,p.craft)>0);
  const z=p.z;
  run(p,90,new Set(['KeyS']));
  assert.ok(p.z<z-1);
});
test('Đổi trang phục, đi bộ và bơi tới đúng ca nô ở cả hai bãi',()=>{
  for(const s of beaches){
    const p=createJourney(s.id),b=p.boats.find(o=>o.name===s.name);
    p.suit=false;
    p.yaw=bearing(p,b);
    const keys=new Set(['KeyW','ShiftLeft']);
    let nearest=Infinity;
    for(let i=0;i<700;i++){
      advance(p,land,keys,1/60);
      assert.equal(overlap(p.x,p.z,.31,b),null);
      nearest=Math.min(nearest,dist(p,b));
      if(nearest<1.6&&dist(p,b)>1.8)break;
    }
    assert.ok(nearest<1.6);
    assert.equal(p.suit,true);
    assert.equal(p.mode,'swim');
    assert.equal(boatNearby(p),b);
    assert.equal(overlap(p.x,p.z,.31,b),null);
  }
});
test('Tường nhà xoay, thân cây và xe đang chạy có vùng tiếp xúc riêng',()=>{
  assert.ok(features.filter(o=>o.type.startsWith('house')).length>150);
  for(const type of ['tree','bamboo','banana','house0','house1','house2','tower']){
    assert.ok(features.some(o=>o.type===type));
  }
  const box={x:0,z:0,width:2,length:5,yaw:Math.PI/2};
  assert.ok(overlap(2.69,0,.31,box));
  assert.equal(overlap(0,1.5,.31,box),null);
  const walker={mode:'foot',x:.57,z:0,facing:-1.57,yaw:-1.57,speed:3,seconds:1};
  solveContacts(walker,[{x:0,z:0,radius:.44}]);
  assert.ok(walker.x>=.75);
  const rider={mode:'bike',x:0,z:-1.8,yaw:0,speed:12,seconds:1,auto:true};
  solveContacts(rider,[{...box,vz:-3}]);
  assert.ok(rider.impact&&rider.speed<1&&rider.z< -1.95&&!rider.auto);
});
test('Trang phục Blender có đủ xương tương ứng với từng nhân vật',()=>{
  function read(name){
    const b=readFileSync(new URL('../src/assets/models/'+name+'.glb',import.meta.url));
    return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  }
  for(const g of ['male','female']){
    const suit=read('swim_'+g),person=read(g==='male'?'tourist':'tourist_female');
    assert.equal(suit.skins.length,1);
    assert.ok(suit.nodes.find(n=>n.name==='Boardshorts'&&n.skin===0));
    const names=m=>m.skins[0].joints.map(i=>m.nodes[i].name);
    assert.deepEqual(names(suit),names(person));
  }
});
