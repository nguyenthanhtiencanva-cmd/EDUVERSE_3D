import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shoreDistance} from '../src/world/coast2026.js';
import {terrain,metres,dist} from '../src/world/roam/island.js';
import {hen,coastView,scenicView} from '../src/world/roam/coastLife.js';
import {apron} from '../src/world/roam/henRelief.js';
import {yard} from '../src/world/roam/household.js';
import {shoreField} from '../src/world/roam/surf.js';
import {populate} from '../src/world/roam/settlement.js';
import {createJourney} from '../src/world/roam/journey.js';
import {overlap} from '../src/world/roam/contact.js';
import {detailBuilder} from '../src/world/vangia/detailGeometry.js';
import {netShed,powerLine,porchScreens} from '../src/world/roam/henBuildings.js';

const dem=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength));
const all=[...populate(land).values()].flat();
const height=q=>land.height(q.x,q.z);
test('231 mặt cắt giữ mốc vệ tinh và dốc thoải liên tục qua vùng triều',()=>{
  const widths=[];
  for(let u=-150;u<=80;u++){
    const v=land.henShore(u),p=yard(hen,u,v);
    assert.ok(Math.abs(shoreDistance(p.x*metres,p.z*metres))<3);
    assert.ok(Math.abs(height(p))<.09);
    widths.push(apron(u));
    for(let i=-5;i<5;i++)assert.ok(height(yard(hen,u,v+i))>height(yard(hen,u,v+i+1)));
  }
  assert.ok(Math.max(...widths)-Math.min(...widths)>4);
});
test('Hai hàng phi lao và cột điện tránh hành lang xe, nhà ngư dân vẫn có nội thất',()=>{
  const trees=all.filter(o=>o.avenue);
  assert.ok(trees.length>=45&&land.poles.length>=4);
  for(const o of [...trees,...land.poles])assert.ok(land.road(o.x,o.z)>4&&o.h>.8);
  assert.equal(land.homes.filter(o=>o.fisher&&dist(o,hen)<80&&o.parts?.length).length,2);
});
test('Cả hai chòi lưới có va chạm, chân tre bám cát, lưới và dây điện hợp lệ',()=>{
  assert.equal(land.sheds.length,2);
  for(const s of land.sheds){
    assert.ok(overlap(s.x,s.z,.32,s));
    for(const u of [-1.72,1.72])for(const v of [-1.12,1.12])
      assert.ok(Math.abs(height(yard(s,u,v))-s.h)<.5);
  }
  const b=detailBuilder();
  netShed(b);porchScreens(b);
  for(const geo of [powerLine(land.poles),b.finish()]){
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    assert.ok(geo.boundingSphere.radius>1);
    geo.dispose();
  }
});
test('Mở các góc ngắm và thoát về đúng vị trí đứng trên bãi',()=>{
  for(const id of ['choi-luoi','duong-phi-lao','flycam-ben-hen']){
    const p=createJourney(id,8);
    coastView(p,id,land);
    assert.ok(p.scenic&&height(p)>.64);
    assert.ok(!land.nearby(p).some(o=>overlap(p.x,p.z,.35,o)));
    assert.equal(!!p.aerial,id==='flycam-ben-hen');
    const {x,z}=p;
    scenicView(p,false);
    assert.ok(!p.aerial&&!p.scenic&&p.x===x&&p.z===z);
  }
});
test('Chuyển flycam mở rộng bản đồ đáy biển và khôi phục độ chi tiết khi đi bộ',()=>{
  const field=shoreField(land),u=field.uniforms,map=u.bottomMap.value;
  for(const aerial of [false,true,false]){
    field.update({...hen,aerial});
    const step=u.bottomSpacing.value,origin=u.bottomOrigin.value;
    assert.equal(step,aerial?2:1);
    assert.equal(u.bottomMap.value,map);
    const floor=land.node(origin.x+91*step,origin.y+93*step);
    assert.ok(Math.abs(map.image.data[93*192+91]/25-6-floor)<.021);
  }
  field.dispose();
});
