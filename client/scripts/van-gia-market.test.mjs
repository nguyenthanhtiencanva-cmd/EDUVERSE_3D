import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dist,terrain} from '../src/world/roam/island.js';
import {populate} from '../src/world/roam/settlement.js';
import {yard,local,doorstep,routine} from '../src/world/roam/household.js';
import {advance,bearing,createJourney,navigate,toggleBike} from '../src/world/roam/journey.js';
import {answers,intentOf,replyTo} from '../src/world/roam/conversation.js';
import {market,cafe,footGuide,nearbySpeaker,readBook,startLife,stepLife,trade,stamp,tour,nextStop,
  fishingSpots,castLine,spotAt,toggleDoor,storageKey} from '../src/world/roam/islandLife.js';

const b=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
populate(land);
function visit(start='cho-ca'){
  const p=createJourney();
  const saved=new Map();
  p.storage={getItem:key=>saved.get(key),setItem:(key,data)=>saved.set(key,data)};
  startLife(p,start);
  return p;
}
function walk(p,key,seconds){
  const keys=new Set([key]);
  for(let t=0;t<seconds*60;t++)advance(p,land,keys,1/60);
  keys.clear();
  for(let t=0;t<30;t++)advance(p,land,keys,1/60);
}
function catchOne(p){
  const pull=()=>castLine(p,()=>0);
  pull();stepLife(p,2.41);
  assert.equal(p.cast.phase,'bite');
  pull();pull();
  assert.equal(p.cast.pulls,0);
  for(let n=0;n<3;n++){stepLife(p,.41);pull();}
  assert.equal(p.cast,null);
}
test('Nhận dạng câu hỏi có dấu, không dấu, lời xưng hô và câu hỏi nối tiếp',()=>{
  for(const [text,intent] of [
    ['Chị ơi, chỉ giúp em đường lên hải đăng','tower'],['cho em hoi duong den cho','market'],
    ['Kể chuyện làng chài','village'],['Câu cá thế nào?','fish'],['Quán có gì?','food'],
    ['cháo giá bao nhiêu','food'],['chào chú','hello'],['làm sao đánh cá','fish'],
    ['Tôi muốn bán cá','trade'],['giá bitcoin hôm nay','unknown'],['','unknown'],
    ['làm sao để đi đến Bãi Đầu Đông','beach'],['cách đi ca nô','boat'],['đóng cửa','door'],
  ])assert.equal(intentOf(text),intent,text);
  assert.equal(intentOf('Ở đâu?','trade'),'market');
  assert.equal(intentOf('Bao nhiêu?','food'),'food');
  const p=visit();
  p.chat={who:market};
  assert.equal(replyTo('Chị tên gì?',null,p).line,'vendor');
  for(const rising of [true,false]){
    p.clock.rising=rising;
    assert.equal(replyTo('Triều lên hay xuống?',null,p).line,rising?'rising':'falling');
  }
  for(const step of [...tour,null])
    assert.equal(replyTo('Làm gì tiếp?',null,p,step).line,step?.hint||'done');
});
test('Từng câu của người dân có bản ghi nam và nữ đọc được',()=>{
  for(const id of Object.keys(answers))for(const voice of ['NF','NM2']){
    const wav=readFileSync(new URL(`../public/audio/island/${voice}-${id}.wav`,import.meta.url));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.equal(wav.readUInt16LE(22),1);
    assert.ok(wav.length>32000);
  }
});
test('Đi bộ từ chợ tới bãi câu, mang cá về bán, mua tôm và ăn tại quán bên cạnh',()=>{
  const p=visit();
  assert.equal(nearbySpeaker(p),market);
  stamp(p,'meet');
  walk(p,'KeyS',4);
  assert.equal(spotAt(p),fishingSpots[1]);
  catchOne(p);
  walk(p,'KeyS',4);
  assert.equal(nearbySpeaker(p),market);
  p.chat={who:market};
  assert.equal(trade(p,'sell'),'sold');
  assert.equal(trade(p,'sell'),'empty');
  assert.equal(trade(p,'buy'),'shrimp');
  assert.equal(trade(p,'grill'),'unknown');
  p.chat=null;
  walk(p,'KeyD',2.8);
  assert.equal(nearbySpeaker(p),cafe);
  p.chat={who:cafe};
  assert.equal(trade(p,'grill'),'meal');
  assert.equal(trade(p,'grill'),'trade');
  assert.deepEqual(readBook(p.storage),{shells:14,fish:0,shrimp:0,stamps:['meet','catch','sell','meal']});
  assert.equal(nextStop(p).id,'sand');
});
test('Điểm câu Đầu Đông, giật sớm, hết giờ cắn câu, tuột khi cuốn, không tạo cá ảo',()=>{
  const p=visit();
  castLine(p);assert.ok(!p.cast);
  Object.assign(p,{x:fishingSpots[0].x,z:fishingSpots[0].z});
  const pull=()=>castLine(p,()=>0);
  pull();pull();
  pull();stepLife(p,2.5);stepLife(p,2);
  assert.equal(p.cast,null);
  pull();stepLife(p,2.5);pull();stepLife(p,5.1);
  assert.equal(p.cast,null);assert.equal(p.book.fish,0);
  catchOne(p);assert.equal(p.book.fish,1);
});
test('Chỉ ghi dấu khi đi bộ, lưu qua tải lại, thưởng đủ bộ đúng một lần',()=>{
  const p=visit();
  for(const {id} of tour.slice(0,4))stamp(p,id);
  for(const {to} of tour.slice(4)){
    Object.assign(p,{x:to.x,z:to.z,mode:'bike'});
    const due=nextStop(p);
    stepLife(p,.1);assert.equal(nextStop(p),due);
    p.mode='foot';stepLife(p,.1);
  }
  assert.equal(nextStop(p),undefined);
  assert.equal(p.book.shells,38);
  p.book=readBook(p.storage);
  for(const t of tour)stamp(p,t.id);
  assert.equal(readBook(p.storage).shells,38);
});
test('Giỏ hàng không âm khi hết vỏ sò, đọc an toàn nếu bộ nhớ hỏng hoặc bị chặn',()=>{
  const p=visit('quan-an');
  p.chat={who:cafe};
  assert.equal(trade(p,'porridge'),'meal');
  assert.equal(trade(p,'porridge'),'poor');
  p.chat.who=market;
  assert.equal(trade(p,'buy'),'poor');
  assert.equal(p.book.shells,0);
  p.storage.setItem(storageKey,'{');
  assert.equal(readBook(p.storage).shells,8);
  p.storage.setItem=()=>{throw new Error('blocked')};
  stamp(p,'meet');assert.ok(p.noSave);
});
test('Cánh cửa chặn lối ở mỗi nhà, mở lại cho đi qua và không kẹp người ở ngưỡng',()=>{
  assert.ok(land.homes.length>0);
  for(const h of land.homes){
    const p=visit();
    Object.assign(p,yard(h,0,3.38),{yaw:h.yaw+Math.PI,hour:1});
    p.room=doorstep(p,land);
    toggleDoor(p);walk(p,null,.6);
    assert.equal(p.doors.get(h).open,0);
    walk(p,'KeyW',1.1);
    assert.ok(local(h,p).v>2.28);
    p.room=doorstep(p,land);toggleDoor(p);
    walk(p,null,.5);walk(p,'KeyW',.7);
    assert.ok(doorstep(p,land).inside);
    Object.assign(p,yard(h,0,2.26));p.room=doorstep(p,land);
    toggleDoor(p);assert.equal(p.doors.size,0);
  }
});
test('Cửa nhường lối cho chủ nhà, không gọi người đang ngủ',()=>{
  const h=land.homes[0],p=visit();
  Object.assign(p,yard(h,0,3.65));
  p.room=doorstep(p,land);
  toggleDoor(p);
  p.clock.hour=1;stepLife(p,1);
  assert.equal(p.doors.get(h).open,0);
  for(let t=5;t<7;t+=.01){p.clock.hour=t;stepLife(p,.2);if(p.doors.get(h).open===1)break;}
  assert.equal(p.doors.get(h).open,1);
  p.clock.hour=1;Object.assign(p,yard(h,.8,-.9));p.room=doorstep(p,land);
  assert.ok(routine(h,1).resting);
  assert.equal(nearbySpeaker(p),null);
});

test('Theo chỉ dẫn từ quán vòng qua chợ, tới xe, đi Đầu Đông và hải đăng',()=>{
  const p=visit('quan-an');
  const go=goal=>{
    p.yaw=bearing(p,goal);
    walk(p,'KeyW',dist(p,goal)/2.52);
  };
  const empty=new Set();
  for(const task of tour.slice(4)){
    for(let i=0;i<2&&dist(p,p.bike)>3.3;i++)go(footGuide(p,task));
    toggleBike(p,land);
    assert.equal(p.mode,'bike');
    navigate(p,task.site);
    for(let n=0;n<20000&&p.auto;n++)advance(p,land,empty,1/60);
    assert.ok(dist(p,task.site.stop)<2);
    toggleBike(p,land);
    advance(p,land,empty,1/60);
    if(task.id==='sand')go(footGuide(p,task));
    assert.ok(p.book.stamps.includes(task.id));
  }
});
