import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist} from '../src/world/roam/island.js';
import {createJourney} from '../src/world/roam/journey.js';
import {populate} from '../src/world/roam/settlement.js';
import {coastView,hen,dong,shoreWorker} from '../src/world/roam/coastLife.js';
import {local,doorstep} from '../src/world/roam/household.js';
import {overlap} from '../src/world/roam/contact.js';
import {breaker,henWeight} from '../src/world/roam/surf.js';
import {dunePlants,creepers,screwPine} from '../src/world/roam/dunes.js';

const dem=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength));
populate(land);
const clear=q=>land.nearby(q).every(o=>!overlap(q.x,q.z,.35,o));

test('Góc bờ cát ở trên triều, không kẹt và hướng về thuyền gỗ',()=>{
  const boat=land.skiff;
  assert.ok(land.nearby(boat).includes(boat));
  assert.ok(overlap(boat.x,boat.z,.35,boat));
  for(let hour=0;hour<24;hour++){
    const p=createJourney('bo-cat-ben-hen',hour);
    coastView(p,'bo-cat-ben-hen',land);
    assert.ok(p.scenic&&clear(p));
    assert.ok(land.height(p.x,p.z)>p.clock.tide+.25);
    assert.ok(land.height(boat.x,boat.z)>p.clock.tide+.25);
    assert.ok(Math.abs(Math.atan2(boat.x-p.x,boat.z-p.z)-p.yaw)<.2);
  }
});

test('Đứng gần nhà ở góc bờ cát vẫn nhìn thấy cả hai người trông lưới',()=>{
  const p=createJourney('bo-cat-ben-hen',8);
  coastView(p,'bo-cat-ben-hen',land);
  p.room=doorstep(p,land);
  assert.ok(!p.room?.inside);
  for(const i of [0,1]){
    const worker=shoreWorker(land,p,i);
    assert.ok(worker);
    const yaw=Math.atan2(worker.x-p.x,worker.z-p.z);
    assert.ok(Math.abs(yaw-p.yaw)<.7);
    assert.equal(shoreWorker(land,{...p,room:{inside:true}},i),null);
  }
});

test('Ngư dân đi từ giàn lưới ra thuyền rồi về, không xuyên vật cản',()=>{
  const p=createJourney('lang-chai',8);
  coastView(p,'lang-chai',land);
  let prev;
  for(let k=0;k<=240;k++){
    p.seconds=k/10;
    const worker=shoreWorker(land,p,1);
    assert.ok(clear(worker));
    if(prev)assert.ok(dist(worker,prev)<.09);
    if(k===40||k===160){
      assert.ok(worker.net&&worker.clip==='Tend');
      assert.ok(dist(worker,k===40?land.skiff:land.skiff.rack)<1.7);
    }
    if(worker.walking)assert.equal(worker.net,false);
    prev=worker;
  }
});

test('Muống biển và dứa dại không chắn lối xuống bãi hoặc đường xe',()=>{
  const full=dunePlants(land,false),low=dunePlants(land,true);
  assert.ok(full.vines.length>low.vines.length&&low.vines.length>0);
  assert.ok(full.pandanus.length>0);
  for(const q of [...full.vines,...full.pandanus]){
    assert.ok(q.h>=1.26&&land.road(q.x,q.z)>=4.6&&clear(q));
    assert.ok(Math.abs(local(hen,q).u)>=5-1e-6);
  }
  for(const build of [creepers,screwPine]){
    const a=build(true),b=build(false);
    assert.ok(a.attributes.position.count<b.attributes.position.count);
    for(const g of [a,b]){
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      g.dispose();
    }
  }
});

test('Nhiều hàng sóng ở Bến Hèn, hiệu ứng giảm dần và tắt tại Đầu Đông',()=>{
  assert.equal(henWeight(hen.x,hen.z),1);
  assert.equal(henWeight(dong.x,dong.z),0);
  const edge=henWeight(hen.x+85,hen.z);
  assert.ok(edge>0&&edge<1);
  for(let t=0;t<30;t++){
    const line=Array.from({length:211},(_,i)=>breaker(hen.x,hen.z,.4+.02*i,t));
    const peaks=line.filter((v,i)=>v>.1&&v>line[i-1]&&v>line[i+1]);
    assert.ok(peaks.length>=3);
  }
});
