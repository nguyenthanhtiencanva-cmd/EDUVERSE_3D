import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist,port,metres} from '../src/world/roam/island.js';
import {advance,createJourney,navigate,toggleBike,bearing} from '../src/world/roam/journey.js';
import {populate} from '../src/world/roam/settlement.js';
import {beach,end,forks,spine,routeStart,along,guidance} from '../src/world/roam/benHen.js';
import {traffic,stepFleet} from '../src/world/roam/traffic.js';
import {changeVehicle} from '../src/world/roam/transfer.js';

const dem=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength));
const items=[...populate(land).values()].flat();
const idle=new Set(),walk=new Set(['KeyW']);
test('Cùng tim đường hai chiều, đủ biển cảng, biển ngã rẽ và dải phi lao trên nền khô',()=>{
  assert.equal(Math.round(end*metres),5477);
  assert.equal(spine[0],port.stop);assert.equal(spine.at(-1),beach.stop);
  assert.equal(forks.length,2);
  assert.equal(land.signs.length,8);
  for(const dir of [-1,1]){
    const turns=land.signs.filter(o=>o.dir===dir&&o.fork);
    assert.equal(turns.length,2);
    assert.deepEqual(turns.map(o=>o.turn),dir>0?['Phải','Trái']:['Trái','Phải']);
    for(const [i,o] of turns.entries())assert.ok((forks[i]-o.s)*dir>4);
  }
  const grove=items.filter(o=>o.type==='casuarina');
  assert.ok(grove.length>48);
  for(const o of [...land.signs,...grove]){
    assert.ok(o.h>.8&&land.road(o.x,o.z)>3.8);
    assert.ok(land.nearby(o).includes(o));
  }
});
test('Đến bãi rồi đi bộ tới cát và quay lại đúng xe, giữ đồng hồ và tiến độ',()=>{
  const p=createJourney('loi-xuong-bai',11);routeStart(p,'loi-xuong-bai');
  const start=p.hour;
  assert.ok(guidance(p).text.includes('Điểm xuống xe'));
  navigate(p,beach);
  for(let j=0;j<900&&p.auto;j++)advance(p,land,idle,1/60);
  assert.ok(dist(p,beach.stop)<.01);
  const step=()=>{for(let i=0;i<70;i++)advance(p,land,idle,1/60);};
  changeVehicle(p,()=>toggleBike(p,land));step();assert.equal(p.mode,'foot');
  for(const goal of [beach,p.bike]){
    p.yaw=bearing(p,goal);
    for(let j=0;j<600&&dist(p,goal)>1.6;j++)advance(p,land,walk,1/60);
    assert.ok(dist(p,goal)<2);step();
  }
  changeVehicle(p,()=>toggleBike(p,land));step();
  assert.equal(p.mode,'bike');assert.ok(p.hour>start);
  navigate(p,port);assert.equal(p.line.at(-1),port.stop);
});
test('Xe tránh nhau khi mưa, khi trời khô và khi rẽ giữa hai dòng xe',()=>{
  for(const wet of [0,1])for(const t of [0,28,60,105])for(const dir of [1,-1]){
    const p=createJourney(),cars=traffic();
    routeStart(p,dir===1?'van-gia-ben-hen':'ben-hen-van-gia');
    const label=[wet,t,dir].join('/');
    for(let j=0;j<t*15;j++)stepFleet(cars,p,1/15);
    let braking=false;
    for(let j=0;j<4600&&p.auto;j++){
      stepFleet(cars,p,1/30,wet);
      if(cars.some(c=>c.visible&&c.braking))braking=true;
      advance(p,land,idle,1/30,wet);
    }
    assert.ok(braking,label);
    assert.ok(!p.impact&&dist(p,p.target.stop)<.01,label+' tại '+along(p).s);
    assert.ok(!p.auto&&p.speed===0,label);
  }
});
