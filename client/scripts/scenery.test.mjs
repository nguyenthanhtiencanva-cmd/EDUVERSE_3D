import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist} from '../src/world/roam/island.js';
import {createJourney} from '../src/world/roam/journey.js';
import {coastView,scenicView,hen,dong} from '../src/world/roam/coastLife.js';
import {strandGeometry} from '../src/world/roam/strand.js';

const dem=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength));

test('Góc ngắm Bến Hèn bám bờ khô ở cả hai hướng và các mức triều',()=>{
  for(const hour of [5,8,11,17.6,21]){
    const p=createJourney('ngam-ben-hen',hour);
    const {view,pitch}=p;
    coastView(p,'ngam-ben-hen',land);
    assert.equal(p.mode,'foot');
    assert.ok(land.height(p.x,p.z)-p.clock.tide>.25);
    assert.ok(dist(p.bike,hen.stop)<.1);
    assert.ok((hour<12?1:-1)*Math.sin(p.yaw)>.8);
    assert.equal(p.view,true);
    scenicView(p,true);
    scenicView(p,false);
    assert.equal(p.pitch,pitch);
    assert.equal(p.view,view);
    assert.equal(p.scenic,null);
  }
});

test('Ngắm cảnh không chen vào lúc bơi, đi xe hay đang tương tác',()=>{
  for(const state of [{mode:'swim'},{mode:'bike'},{chat:{}},{transfer:{}},{trip:{}},{paused:true}]){
    const p={mode:'foot',view:false,...state};
    scenicView(p,true);
    assert.ok(!p.scenic&&!p.view);
  }
});

test('Sỏi và vỏ sò sát địa hình ở hai bãi, bản nhẹ giảm số tam giác',()=>{
  for(const site of [hen,dong]){
    const full=strandGeometry(land,site,false),low=strandGeometry(land,site,true);
    const pos=full.attributes.position;
    assert.ok(low.attributes.position.count>0&&low.attributes.position.count<pos.count);
    for(let i=0;i<pos.count;i++){
      const ground=land.height(pos.getX(i),pos.getZ(i));
      assert.ok(Math.abs(pos.getY(i)-ground)<.12);
    }
    full.dispose();
    low.dispose();
  }
});
