import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {terrain,dist} from '../src/world/roam/island.js';
import {createJourney,advance} from '../src/world/roam/journey.js';
import {cafe,market,trade,sitDown,startLife,spotAt,nearbySpeaker} from '../src/world/roam/islandLife.js';
import {atGreen,canBoard,castOff,crewAction,boatAt,mooring} from '../src/world/roam/fishery.js';
import {clearance} from '../src/world/roam/marine.js';
import {yard} from '../src/world/roam/household.js';
import {portraits} from '../src/world/roam/portrait.js';
import {askLocal,promptFor,answerFor} from '../src/world/roam/localTalk.js';

function player(start,save=new Map()){
  const p=createJourney();
  p.storage={getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)};
  startLife(p,start);
  return p;
}
const bytes=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const keys=new Set(['KeyW']);
function tick(p,n=1){for(let i=0;i<n;i++)advance(p,land,keys,1/60);}
function until(p,ok){
  for(let i=0;i<1100;i++){
    if(ok())return;
    tick(p);
  }
  assert.fail('Quá thời gian chờ');
}
const pull=p=>crewAction(p,'KeyK');

test('84 hồ sơ gương mặt riêng cho các hộ và hai chủ quầy',()=>{
  assert.equal(new Set(portraits.map(x=>JSON.stringify(x.shape))).size,84);
  assert.ok(portraits.every(x=>[...x.shape,...x.tone].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)));
});
test('Tàu không mắc cạn trên tuyến, ca nô tránh tàu đang neo',()=>{
  for(let i=0;i<=100;i++){
    const b=boatAt(i/100);
    for(const x of [-2,0,2])for(const z of [-5,0,5.5]){
      const q=yard(b,x,z);
      assert.ok(land.height(q.x,q.z)<-1.5);
    }
  }
  assert.ok(clearance(mooring,land,[],null)<0);
});
test('Chuyến biển chỉ bắt đầu ở Bến Hèn, có thể về sớm và không được thưởng',()=>{
  const p=player('cho-ca');
  castOff(p);assert.ok(!p.trip);
  startLife(p,'cau-ca');assert.ok(canBoard(p));
  castOff(p);tick(p,90);
  assert.equal(spotAt(p),null);assert.equal(nearbySpeaker(p),null);
  const old=p.trip.at;
  p.paused=true;tick(p,60);assert.equal(p.trip.at,old);
  p.paused=false;crewAction(p,'Escape');
  until(p,()=>!p.trip);
  assert.equal(p.haul.waiting,false);
  assert.equal(p.book.shells,8);assert.ok(canBoard(p));
});
test('Kéo đúng bốn nhịp, thả cá nhỏ, cập bờ, tải lại và giao mẻ cá một lần',()=>{
  const save=new Map(),p=player('nghe-ca',save);
  pull(p);assert.equal(p.trip.phase,'out');
  until(p,()=>p.trip.phase==='ready');pull(p);
  until(p,()=>p.trip.phase==='haul');pull(p);
  assert.ok(p.trip.slack);assert.equal(p.trip.pulls,0);
  for(let i=1;i<=4;i++){
    until(p,()=>atGreen(p.trip)&&!p.trip.cool);pull(p);
    assert.equal(p.trip.pulls,i);
    if(i<4){pull(p);assert.equal(p.trip.pulls,i);}
  }
  assert.equal(p.trip.phase,'sort');
  crewAction(p,'KeyN');assert.equal(p.trip.phase,'sort');
  pull(p);assert.equal(p.trip.phase,'loaded');
  crewAction(p,'KeyN');until(p,()=>!p.trip);
  assert.ok(p.haul.waiting);assert.ok(!canBoard(p));
  const q=player('nghe-ca',save);
  assert.equal(nearbySpeaker(q),market);
  q.chat={who:cafe};assert.equal(trade(q,'deliver'),'unknown');
  q.chat={who:market};assert.equal(trade(q,'deliver'),'delivered');
  assert.equal(trade(q,'deliver'),'unknown');
  const after=player('cau-ca',save);
  assert.equal(after.book.shells,32);assert.equal(after.haul.done,1);assert.ok(canBoard(after));
});
test('Bữa ăn khóa di chuyển, đóng hội thoại và chỉ tính tiền một lần',()=>{
  const p=player('quan-an'),start={x:p.x,z:p.z};
  p.chat={who:cafe};assert.equal(trade(p,'porridge'),'meal');
  sitDown(p,'porridge');assert.equal(p.chat,null);tick(p,100);
  assert.ok(p.meal);assert.equal(nearbySpeaker(p),null);
  assert.equal(dist(p,start),0);assert.equal(p.book.shells,0);
  until(p,()=>!p.meal);assert.equal(nearbySpeaker(p),cafe);
});
test('Hội thoại chỉ gửi ngữ cảnh cần thiết tới máy, giới hạn lịch sử, xử lý lỗi',async()=>{
  const p=player('cho-ca');
  p.chat={who:market,history:[['a','1'],['b','2'],['c','3']]};
  assert.equal(answerFor(p,'Mình ra khơi ở đâu?').line,'offshore');
  const prompt=promptFor(p,'Chào chị');
  assert.deepEqual(prompt.previous,[['b','2'],['c','3']]);
  assert.equal(prompt.name,'Chị Mận');assert.ok(!('storage' in prompt));
  const reply=await askLocal(p,'Chào chị',undefined,async(url,r)=>{
    assert.equal(new URL(url).hostname,'127.0.0.1');
    assert.equal(r.credentials,'omit');assert.deepEqual(JSON.parse(r.body),prompt);
    return {ok:true,json:async()=>({text:'Chào bạn!'})};
  });
  assert.equal(reply,'Chào bạn!');
  await assert.rejects(()=>askLocal(p,'?',undefined,async()=>({ok:false})));
  await assert.rejects(()=>askLocal(p,'?',undefined,async()=>({ok:true,json:async()=>({text:' '})})));
});
