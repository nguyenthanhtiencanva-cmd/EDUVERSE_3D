import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terrain,dist,terrace,port} from '../src/world/roam/island.js';
import {createJourney} from '../src/world/roam/journey.js';
import {populate} from '../src/world/roam/settlement.js';
import {bather,coastView,fleet,shores,shoreWorker,dong,hen,lighthouse} from '../src/world/roam/coastLife.js';
import {flotilla,clearance} from '../src/world/roam/marine.js';
import {shoreField,swell} from '../src/world/roam/surf.js';

const data=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
const items=[...populate(land).values()].flat();

test('Nhà ngư dân có nội thất và lối vào, hai bãi có rừng chắn gió và người trông lưới ban ngày',()=>{
  const homes=items.filter(o=>o.fisher);
  assert.equal(homes.length,5);
  assert.ok(homes.every(h=>h.parts?.length&&land.homes.includes(h)));
  for(const s of shores){
    assert.ok(homes.some(h=>dist(h,s)<60));
    assert.equal(land.racks.filter(r=>r.shore===s).length,3);
    assert.ok(items.filter(o=>o.type==='casuarina'&&dist(o,s)<100).length>=60);
    const p={...s,clock:{hour:9},seconds:7};
    const a=shoreWorker(land,p,0),b=shoreWorker(land,p,1);
    assert.ok(dist(a,b)>1&&land.height(a.x,a.z)>.62&&land.height(b.x,b.z)>.62);
    p.clock.hour=21;
    assert.equal(shoreWorker(land,p,0),null);
  }
});

test('Khách bơi và lội giữ độ sâu, tách nhau trong một phút ở ba mực nước',()=>{
  for(const s of shores)for(const tide of [-.62,0,.62])for(let j=0;j<240;j++){
    const group=[];
    for(let i=0;i<5;i++){
      const q=bather(land,s,i,j*.25,tide);
      const depth=tide-land.height(q.x,q.z);
      assert.ok(q.swim?depth>1.5&&depth<2.9:depth>.04&&depth<.46);
      assert.ok(group.every(o=>dist(o,q)>1.9));
      assert.ok(Number.isFinite(swell(q.x,q.z,{seconds:j*.25,clock:{tide}},land)));
      group.push(q);
    }
  }
});

test('Trường độ sâu bám địa hình và giữ nguyên dữ liệu khi người chơi di chuyển gần',()=>{
  const field=shoreField(land);
  const map=field.uniforms.bottomMap.value;
  for(const s of shores){
    field.update(s);
    const before=map.version;
    field.update({...s,x:s.x+18});
    assert.equal(map.version,before);
    const p=field.uniforms.bottomOrigin.value;
    const h=land.node(p.x+96,p.y+96);
    assert.ok(Math.abs(h-(map.image.data[96*192+96]/25-6))<.021);
    field.update({...s,z:s.z+43});
    assert.equal(map.version,before+1);
  }
  field.dispose();
});

test('Thuyền neo cản va chạm, các vị trí xuất phát của ca nô vẫn đủ sâu',()=>{
  assert.equal(fleet.length,7);
  for(const boat of fleet){
    assert.ok(land.height(boat.x,boat.z)<-3);
    assert.ok(clearance(boat,land,[],null)<0);
    assert.ok(fleet.every(other=>other===boat||dist(boat,other)>9));
  }
  for(const boat of flotilla())assert.ok(clearance(boat,land,[],boat)>1);
});

test('Lối lên tháp khớp từng bậc và đá ven bờ tập trung ở hai mũi',()=>{
  const t=terrace;
  assert.equal(land.tower.h,t.h);
  for(let i=0;i<t.steps;i++){
    const y=land.height(t.x+t.start+(i+.5)*t.run,t.z+t.offset);
    assert.ok(Math.abs(y-t.base-(i+1)*t.rise)<.001);
  }
  for(const s of [dong,lighthouse])assert.ok(items.filter(o=>o.type==='granite'&&dist(o,s)<100).length>15);
});

test('Các góc xem mới mở trên nền khô, gửi xe đúng bãi và có đường về cảng',()=>{
  for(const id of ['cat-uot','lang-chai','ghenh-da','doi-hai-dang'])for(const hour of [5,11]){
    const p=createJourney(id,hour);
    coastView(p,id,land);
    assert.equal(p.mode,'foot');
    assert.equal(p.target,port);
    const site=id==='doi-hai-dang'?lighthouse:id==='ghenh-da'?dong:hen;
    assert.equal(dist(p.bike,site.stop),0);
    assert.ok(p.line.length>1&&dist(port.stop,p.line.at(-1))<.01);
    assert.ok(land.height(p.x,p.z)>p.clock.tide);
  }
});
