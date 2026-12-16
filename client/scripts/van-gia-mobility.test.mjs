import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEACHES, ROAD_END, beachPoint, parkingAt, road, roadY, shoreAt, SHADE } from '../src/world/vangia/islandTerrain.js';
import { advanceFleet, assistTraffic, beginParking, fleet, mergeClear, newWalker, parkStep, walkStep } from '../src/world/vangia/mobility.js';
import { driveStep,newDrive } from '../src/world/vangia/ride.js';
import { speechShape } from '../src/world/vangia/voice.js';
import places from '../src/education/island-places.json' with {type:'json'};
import coast from '../src/education/van-gia-coast.json' with {type:'json'};
import meta from '../public/terrain/vinh-thuc.json' with {type:'json'};

test('Hai bãi dùng đúng mốc đã lưu và nội suy cao độ từ lưới Copernicus',()=>{
  const grid=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
  assert.equal(coast.samples.length,ROAD_END/coast.step+1);
  for(const b of BEACHES){
    const p=places.find(x=>x.name===b.name);
    assert.deepEqual(b.point,[p.longitude,p.latitude]);
    const x=(p.longitude-meta.west)*3600,y=(meta.north-p.latitude)*3600;
    let h=0;
    for(const i of [Math.floor(x),Math.ceil(x)])for(const j of [Math.floor(y),Math.ceil(y)]){
      h+=grid.readFloatLE(4*(i+j*meta.width))*(1-Math.abs(x-i))*(1-Math.abs(y-j));
    }
    assert.ok(Math.abs(h-b.height)<.01);
    assert.ok(new Set(b.shore).size>10);
    assert.equal(parkingAt(b.station),b);
    for(let s=b.station-66;s<=b.station+66;s++){
      assert.equal(beachPoint(s,7)[1],roadY(s));
      assert.equal(beachPoint(s,shoreAt(s))[1],-3.5);
      assert.ok(shoreAt(s)>25);
    }
  }
  for(let s=0;s<=ROAD_END;s+=.5){
    assert.ok(road(s).every(Number.isFinite));
    assert.ok(Math.abs(roadY(s+1)-roadY(s))<.112);
  }
});

test('Xe hai chiều giữ khoảng cách, nhường xe đứng yên và đi tiếp sau khi dừng',()=>{
  const car=newDrive(),cars=fleet();
  const gas=new Set(['KeyW']),brake=new Set(['Space']);
  let waited=false,passed=false;
  for(let i=0;i<7800;i++){
    const dt=1/60,wet=i>1800 ? .5 : 0;
    advanceFleet(cars,car,dt,wet);
    driveStep(car,i>=600&&i<2040?brake:gas,dt,wet);
    assistTraffic(car,cars,dt);
    for(const v of cars){
      if(Math.abs(car.offset-1.77*v.dir)<1.94)assert.ok(Math.abs(car.s-v.s)>5);
      if(i<2040 && v.dir===1 && v.brake)waited=true;
      if(v.dir<0 && Math.abs(car.s-v.s)<1)passed=true;
    }
  }
  assert.ok(waited && passed);
  assert.equal(car.s,ROAD_END);
});

test('Đỗ ngoài làn, đi bộ, không vượt qua ghế và mép nước, trở lại đúng lý trình',()=>{
  assert.equal(beginParking(newDrive()),null);
  for(const site of BEACHES){
    const car={...newDrive(),s:site.station-8,speed:10};
    const park=beginParking(car);
    for(let i=0;i<90;i++)parkStep(car,park,1/60,false);
    assert.equal(car.offset,5.16);
    assert.equal(car.speed,0);
    const walker=newWalker(car.s);
    const keys=new Set(['KeyW','ShiftLeft']);
    for(let i=0;i<1200;i++)walkStep(walker,site,keys,1/60,0);
    assert.ok(walker.w>25 && walker.w<=shoreAt(walker.s)-2.75);
    const ob=SHADE.find(v=>Math.abs(v.s-site.station)<32);
    const chair={...newWalker(ob.s),w:ob.w-2};
    for(let i=0;i<130;i++)walkStep(chair,site,keys,1/60,0);
    assert.ok(chair.w<ob.w);
    assert.equal(car.s,site.station);
    assert.equal(mergeClear(car.s,[{s:car.s-10,dir:1}]),false);
    assert.equal(mergeClear(car.s,[{s:car.s-10,dir:-1}]),true);
    const back={to:car.s,seconds:0};
    for(let i=0;i<90;i++)parkStep(car,back,1/60,true);
    assert.equal(car.s,site.station+6.5);
    assert.equal(car.offset,1.56);
  }
});

test('Cùng biên độ, các dải âm cho khẩu hình khác nhau, im lặng thì khép miệng',()=>{
  const samples=new Float32Array(512).fill(.095);
  const bins=new Float32Array(256).fill(-110);
  const pose=bin=>{
    bins.fill(-110);
    bins[bin]=-15;
    return speechShape(samples,bins,48000,{});
  };
  const bass=pose(4),mid=pose(19),fricative=pose(58);
  assert.ok(bass.round>mid.round && mid.spread>bass.spread && bass.open>fricative.open);
  samples.fill(0);
  assert.deepEqual(pose(10),{open:0,round:0,spread:0});
});
