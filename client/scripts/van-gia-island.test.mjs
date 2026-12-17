import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,beaches,port,destinations,dist,route} from '../src/world/roam/island.js';
import {populate} from '../src/world/roam/settlement.js';
import {advance,createJourney,cycle,toggleBike,bearing,navigate} from '../src/world/roam/journey.js';

const data=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
populate(land);
const empty=new Set();
function step(p,seconds,...buttons){
  const keys=new Set(buttons);
  for(let i=0;i<seconds*60;i++)advance(p,land,keys,1/60);
}
test('Tám điểm nối hai chiều, xe đi đủ 56 hành trình mà không dịch chuyển tức thời',()=>{
  for(const a of destinations)for(const b of destinations){
    if(a===b)continue;
    const p=createJourney();
    p.x=p.bike.x=a.stop.x;p.z=p.bike.z=a.stop.z;
    navigate(p,b);
    assert.ok(p.line.length>1);
    const label=a.name+' → '+b.name;
    for(let i=0;i<12500&&p.auto;i++){
      const last={x:p.x,z:p.z};
      advance(p,land,empty,1/30);
      assert.ok(dist(last,p)<.501,label);
      assert.ok(land.height(p.x,p.z)>.74,label);
    }
    assert.ok(dist(p,b.stop)<.001,label);
    assert.equal(p.speed,0);
  }
});
test('Xe tự dẫn nhường quyền lái, phanh rồi xuống, chỉ lên lại khi ở gần',()=>{
  const p=createJourney();
  assert.equal(route(port,beaches[1])[0],port.stop);
  navigate(p,beaches[0]);step(p,1);
  toggleBike(p,land);
  assert.equal(p.mode,'bike');
  step(p,2,'Space');
  assert.equal(p.auto,false);
  assert.equal(p.speed,0);
  toggleBike(p,land);
  assert.equal(p.mode,'foot');
  toggleBike(p,land);
  assert.equal(p.mode,'bike');
});
test('Bơi, lặn và bơi về đúng xe tại hai bãi ở cả triều thấp và triều cao',()=>{
  for(const site of beaches)for(const hour of [5,11]){
    const p=createJourney(site.id,hour);
    toggleBike(p,land);
    assert.equal(p.mode,'foot');
    step(p,9,'KeyW','ShiftLeft');
    assert.equal(p.mode,'swim');
    p.dive=true;step(p,2);
    assert.ok(p.immersion>1.3);
    assert.ok(p.clock.tide-p.immersion>land.height(p.x,p.z)+.7);
    step(p,2,'Space');
    assert.ok(p.immersion<.1);
    p.yaw=bearing(p,p.bike);
    // Xe dừng ở nút đường, quãng bơi và đi bộ về xe tùy theo từng bãi.
    const limit=Math.ceil(10*dist(p,p.bike)/3.3)+20;
    for(let i=0;i<limit&&dist(p,p.bike)>2;i++)step(p,.1,'KeyW','ShiftLeft');
    assert.equal(p.mode,'foot');
    toggleBike(p,land);
    assert.equal(p.mode,'bike');
    assert.equal(dist(p,p.bike),0);
  }
});
test('Đồng hồ qua nửa đêm, triều xuyên ngày và dừng cả chuyển động lẫn thời gian',()=>{
  assert.equal(cycle(24).hour,0);
  assert.equal(cycle(12).day,1);assert.equal(cycle(0).day,0);
  assert.ok(cycle(11).tide>.61 && cycle(17).tide<-.61);
  for(let i=0;i<48;i++)assert.ok(Math.abs(cycle(i).tide-cycle(i+12).tide)<1e-10);
  const p=createJourney();p.paused=true;
  const x=p.x;step(p,2,'KeyW');assert.equal(p.x,x);assert.equal(p.hour,8);
  p.paused=false;p.fast=true;step(p,2);assert.ok(Math.abs(p.hour-10)<.001);
});
test('GLB du khách Meshy có đủ sáu clip trên một bộ xương',()=>{
  const buffer=readFileSync(new URL('../src/assets/models/island_rider.glb',import.meta.url));
  const json=JSON.parse(buffer.subarray(20,20+buffer.readUInt32LE(12)));
  assert.equal(json.skins.length,1);
  assert.deepEqual(json.animations.map(a=>a.name).sort(),['Eat','Idle','Ride','Run','Swim','Walk']);
  for(const clip of json.animations)assert.ok(clip.channels.length>10);
});
