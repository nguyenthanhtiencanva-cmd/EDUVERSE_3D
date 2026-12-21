import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Vector3} from 'three';
import {terrain,terrace as t,dist,port,metres} from '../src/world/roam/island.js';
import {shoreDistance} from '../src/world/coast2026.js';
import {populate} from '../src/world/roam/settlement.js';
import {yard} from '../src/world/roam/household.js';
import {overlap} from '../src/world/roam/contact.js';
import {createJourney} from '../src/world/roam/journey.js';
import {shoreField} from '../src/world/roam/surf.js';
import {coastView,dronePose,scenicView,dong,lighthouse} from '../src/world/roam/coastLife.js';
import {flash,keeper,dongApron} from '../src/world/roam/eastCoast.js';
import {stationGeometry,seaWall} from '../src/world/roam/eastBuildings.js';
import obs from '../src/education/east-coast-observations.json' with {type:'json'};

const data=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
const items=[...populate(land).values()].flat();
const hits=q=>land.nearby(q).filter(o=>overlap(q.x,q.z,.31,o)).map(o=>o.type);
const ground=q=>land.height(q.x,q.z);
const along=(u,v)=>yard(dong,u,land.dongShore(u)+v);

test('Đầu Đông giữ đường bờ địa lý, có dải cát biến thiên, kè và hai thuyền kéo lên bờ',()=>{
  assert.equal(obs.sandVideo.length,5);
  assert.ok(obs.sandVideo.every(([,rows])=>rows.length===obs.relativeWidths.length));
  for(let u=-98;u<=142;u+=2){
    const q=along(u,0);
    assert.ok(Math.abs(shoreDistance(q.x*metres,q.z*metres)/metres)<.76);
    assert.ok(Math.abs(ground(q))<.24);
    assert.ok(ground(along(u,-dongApron(u)))>1.38);
    assert.ok(ground(along(u,4))<0);
  }
  assert.ok(dongApron(90)>dongApron(-21));
  assert.ok(land.revetment.every(q=>hits(q).includes('revetment')&&ground(q)>.8));
  const skiffs=items.filter(o=>o.type==='skiff'&&dist(o,dong)<90);
  assert.equal(skiffs.length,2);
  for(const boat of skiffs)assert.ok(hits(boat).includes('skiff')&&ground(boat)>.64);
});

test('Sân và nhà trạm khớp tháp, chừa thông lối từ chân cầu thang đến cửa',()=>{
  const at=(u,v)=>({x:t.x-v,z:t.z+u});
  assert.ok(Math.abs(keeper.half*2/(9*land.tower.size)-obs.houseSpan)<1e-6);
  assert.ok(hits(at(keeper.centre,-1)).includes('keeper'));
  assert.ok(hits(at(keeper.centre-t.width/2,7)).includes('stairRail'));
  let prev=ground(at(t.offset,-t.start+.4));
  for(let v=-t.start+.4;v>3.4;v-=.08){
    const q=at(t.offset,v);
    assert.deepEqual(hits(q),[]);
    assert.ok(Math.abs(ground(q)-prev)<.23);
    prev=ground(q);
  }
  assert.ok(Math.abs(prev-t.h)<.01);
  for(const g of [stationGeometry(t),seaWall(land.revetment)]){
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.attributes.color.array.every(Number.isFinite));
    assert.ok(g.attributes.position.count/3<16000);
    g.dispose();
  }
});

test('Flycam dùng đúng đáy biển, khi thoát vẫn đứng trên đất khô gần điểm tham quan',()=>{
  const field=shoreField(land);
  for(const site of [dong,lighthouse]){
    for(const hour of [6,12,19]){
      const id=site===dong?'flycam-dau-dong':'flycam-hai-dang';
      const p=createJourney(id,hour);
      coastView(p,id,land);
      assert.equal(p.flightSite,site);
      assert.ok(p.aerial&&p.scenic&&p.mode==='foot');
      assert.equal(dist(p.bike,site.stop),0);
      assert.ok(ground(p)>.64&&dist(p.line.at(-1),port.stop)<.01);
      assert.deepEqual(hits(p),[]);
      field.update(p);
      const {x,y}=field.uniforms.bottomOrigin.value;
      assert.ok(Math.abs(x+192-site.x)<1&&Math.abs(y+192-site.z)<1);
      const q={x:p.x,z:p.z};
      scenicView(p,false);
      assert.ok(!p.aerial&&!p.scenic&&!p.flightSite);
      assert.equal(dist(p,q),0);
    }
  }
  field.dispose();
});

test('Flycam giữ đỉnh tháp và hai đầu nhà trạm trong khung dọc lẫn ngang',()=>{
  for(const ratio of [390/844,1,1080/680,2]){
    const camera=new PerspectiveCamera(56,ratio,.08,840);
    for(let second=0;second<160;second+=2){
      const {eye,goal}=dronePose({flightSite:lighthouse,flightStart:0},second,ratio);
      camera.position.copy(eye);
      camera.lookAt(goal.x,goal.y,goal.z);
      camera.updateMatrixWorld();
      for(const [x,y,z] of [[0,24*land.tower.size,0],[0,0,-3.78],[-5.46,2.22,keeper.right+3.23],[-1.9,6.24,keeper.right],[-keeper.deck,0,t.offset]]){
        const ndc=new Vector3(t.x+x,t.h+y,t.z+z).project(camera);
        assert.ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&Math.abs(ndc.z)<1);
      }
    }
  }
});

test('GLB giữ màu sơn sau nén và đèn phát ba chớp trong mỗi chu kỳ mô phỏng',()=>{
  const file=readFileSync(new URL('../src/assets/models/dao_hai_dang.glb',import.meta.url));
  const gltf=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(gltf.materials.length,2);
  const primitives=gltf.meshes[0].primitives;
  assert.ok(primitives.every(o=>o.attributes.COLOR_0!=null));
  assert.ok(primitives.reduce((sum,o)=>sum+gltf.accessors[o.indices].count/3,0)<=10000);
  for(const time of [0,10,20]){
    let edges=0,bright=false;
    for(let i=0;i<1000;i++){
      const s=time+i/100;
      const next=flash(s)>.5;
      if(next&&!bright)edges++;
      bright=next;
    }
    assert.equal(edges,3);
  }
});
