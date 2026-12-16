import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {terrain,dist} from '../src/world/roam/island.js';
import {createJourney,advance,cycle} from '../src/world/roam/journey.js';
import {nightOpen,nightMarket,market,trade,startLife,nearbySpeaker} from '../src/world/roam/islandLife.js';
import {atGreen,crewAction,berth} from '../src/world/roam/fishery.js';
import {shoals,schoolAnchor,fishPose} from '../src/world/roam/shoals.js';
import {answerFor,lineFor} from '../src/world/roam/localTalk.js';
import {createVoice,speechParts} from '../src/world/vangia/voice.js';

const bytes=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
function player(id,hour=20,save=new Map()){
  const p=createJourney(id,hour);
  p.storage={getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)};
  startLife(p,id);
  return p;
}
function drive(p,key,frames=1,done=()=>false,dem=land){
  const keys=new Set(key);
  for(let i=0;i<frames&&!done();i++)advance(p,dem,keys,1/60);
}
test('Lái tay từ bến, quay mũi sau phân loại và chỉ thanh toán một mẻ',()=>{
  const save=new Map(),p=player('lai-tau',8,save);
  assert.ok(p.trip.manual);
  drive(p,[],65);assert.equal(dist(p,berth),0);
  drive(p,['KeyW'],1120,()=>p.trip.phase==='ready');
  assert.equal(p.trip.phase,'ready');assert.ok(dist(p,p.trip.goal)<9);
  const pull=()=>crewAction(p,'KeyK');
  pull();drive(p,[],211);
  for(let i=1;i<=4;i++){
    drive(p,[],140,()=>atGreen(p.trip)&&!p.trip.cool);
    pull();assert.equal(p.trip.pulls,i);
  }
  pull();crewAction(p,'KeyN');assert.equal(p.trip.phase,'turn');
  drive(p,['KeyW'],1400,()=>!p.trip);
  assert.equal(p.trip,null);assert.ok(p.haul.waiting);
  const q=player('lai-tau',20,save);
  assert.equal(nearbySpeaker(q),market);
  q.chat={who:market};
  assert.equal(trade(q,'deliver'),'delivered');
  assert.equal(trade(q,'deliver'),'unknown');
  assert.equal(player('cho-dem',20,save).book.shells,32);
});
test('Đổi lái, phanh, chặn nước nông, chặn ca nô và kết thúc sớm',()=>{
  const p=player('lai-tau');
  const yaw=p.yaw;
  drive(p,['KeyA','KeyW'],48);assert.ok(p.yaw>yaw);
  const speed=p.trip.speed;
  drive(p,['Space'],70);assert.ok(p.trip.speed<speed*.05);
  const anchor={x:p.x,z:p.z};
  drive(p,['KeyW'],90,()=>false,{height:()=>-.3});
  assert.equal(dist(anchor,p),0);
  p.boats.push(anchor);
  drive(p,['KeyW'],90);assert.equal(dist(anchor,p),0);
  crewAction(p,'Escape');assert.equal(p.trip,null);assert.equal(p.haul.waiting,false);
});
test('Chợ đêm theo giờ, mua bán và lưu giỏ đúng người, đúng giá',()=>{
  const save=new Map(),p=player('cho-dem',17.99,save);
  assert.equal(nearbySpeaker(p),null);
  p.clock=cycle(18);assert.ok(nightOpen(p));assert.equal(nearbySpeaker(p),nightMarket);
  p.chat={who:nightMarket};assert.equal(trade(p,'sell'),'empty');
  assert.equal(answerFor(p,'Giá mực nướng?').line,'night');
  assert.match(lineFor({line:'night'}),/tám vỏ/);
  assert.equal(trade(p,'squid'),'nightMeal');assert.equal(trade(p,'squid'),'poor');
  p.book.fish=1;
  assert.equal(trade(p,'sell'),'nightSale');
  assert.equal(p.book.shells,15);assert.equal(p.book.fish,0);
  p.clock=cycle(23);assert.ok(!nightOpen(p));assert.equal(trade(p,'squid'),'closed');
  assert.equal(player('cho-dem',19,save).book.shells,15);
});
test('Đàn cá ở giữa mặt triều và đáy, né người bơi và bỏ vùng cạn',()=>{
  const p=player('ran-ca',8);
  assert.equal(p.mode,'swim');
  for(const [k,s] of shoals.entries()){
    const site=schoolAnchor(p,k);
    for(let i=0;i<s.count;i++){
      p.seconds=i*.48;p.clock=cycle(i+.5);
      const q=fishPose(p,land,site,k,i);
      assert.ok(q&&Number.isFinite(q.yaw));
      assert.ok(q.y<p.clock.tide-.4&&q.y>land.height(q.x,q.z)+.39);
      assert.equal(fishPose(p,{height:()=>1},site,k,i),null);
      const swimmer={...p,x:q.x+.2,z:q.z};
      assert.ok(dist(swimmer,fishPose(swimmer,land,site,k,i))>1.2);
    }
  }
});
test('Bốn lưới Meshy độc lập có xương đầu, chuyển động và bộ đệm hình học khác nhau',()=>{
  const hashes=new Set();
  for(const id of ['resident_male','resident_female','market_hoa','market_mai']){
    const data=readFileSync(new URL('../src/assets/models/'+id+'.glb',import.meta.url));
    const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
    assert.ok(gltf.nodes.some(n=>n.name==='Body_'+id)&&gltf.nodes.some(n=>n.name==='Head'));
    assert.ok(['Walk','Idle','Cook'].every(clip=>gltf.animations.some(a=>a.name===clip)));
    const body=gltf.nodes.find(n=>n.name==='Body_'+id);
    const mesh=gltf.meshes[body.mesh].primitives[0];
    const view=gltf.bufferViews[gltf.accessors[mesh.attributes.POSITION].bufferView];
    const buffer=view.extensions?.EXT_meshopt_compression||view;
    const start=28+data.readUInt32LE(12)+(buffer.byteOffset||0);
    hashes.add(createHash('sha256').update(data.subarray(start,start+buffer.byteLength)).digest('hex'));
  }
  assert.equal(hashes.size,4);
});
test('Lời mới chia câu và phát theo thứ tự, bỏ đoạn cũ khi rời lời thoại',async t=>{
  const message='Chào bạn! '+('Mời bạn ghé chợ đêm. ').repeat(8).trim();
  assert.equal(speechParts(message).join(' '),message);
  assert.ok(speechParts('đảo '.repeat(100)).every(s=>s.length<=126));
  const starts=[],requests=[];let stopped=0;
  t.mock.method(globalThis,'fetch',async(url,o)=>{
    assert.equal(url,'http://127.0.0.1:18472/speak');
    requests.push(JSON.parse(o.body));
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  });
  const ctx={currentTime:1,createAnalyser:()=>({connect:n=>n,frequencyBinCount:16}),
    createGain:()=>({gain:{},connect(){}}),decodeAudioData:async()=>({duration:2}),
    createBufferSource:()=>({connect(){},start(at){starts.push(at);},stop(){stopped++;}})};
  const voice=createVoice(ctx,{});
  await voice.speak({scope:'island',speaker:'NF',id:'NF-night',liveText:'Chào thầy. Mời thầy ghé chợ!'});
  assert.equal(requests[1].speaker,'NF');assert.equal(requests[1].text,'Mời thầy ghé chợ!');
  assert.equal(starts.length,2);assert.ok(starts[1]>3);
  await voice.stop();assert.equal(stopped,2);assert.equal(voice.articulation('NF-night'),null);
});
test('Khi mất máy chủ, câu ở chợ phát bản có sẵn và câu do AI tạo không đọc nhầm bản ghi',async t=>{
  const files=[];
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('/speak'))return {ok:false,status:503};
    files.push(url);
    const data=readFileSync(new URL('../public'+url,import.meta.url));
    assert.equal(data.toString('ascii',0,4),'RIFF');assert.ok(data.length>32000);
    return {ok:true,arrayBuffer:async()=>data};
  });
  t.mock.method(console,'warn',()=>{});
  const ctx={currentTime:0,createAnalyser:()=>({connect:n=>n,frequencyBinCount:16}),
    createGain:()=>({gain:{},connect(){}}),decodeAudioData:async()=>({duration:1}),
    createBufferSource:()=>({connect(){},start(){},stop(){}})};
  const voice=createVoice(ctx,{});
  for(const id of ['NF-nightMeal','NF-night','NF-nightSale','NF-closed','NF-delivered','NF-offshore','NM2-offshore','NM2-night']){
    await voice.speak({id,scope:'island',speaker:id.split('-')[0],recorded:true,liveText:'Chào bạn!'});
    assert.equal(files.at(-1),'/audio/island/'+id+'.wav');
  }
  let muted=false;
  await voice.speak({id:'NF-night',scope:'island',speaker:'NF',liveText:'Câu mới.',onUnavailable:()=>{muted=true;}});
  assert.ok(muted);assert.equal(files.length,8);
});
