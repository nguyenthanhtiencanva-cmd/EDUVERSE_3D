import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FARE, STOPS, tripItem, tripSpawn, tripStep, INITIAL_TRIP } from '../src/world/vangia/trip.js';
import { newDrive, road, driveStep, VOYAGE, ROAD_END, voyageAt } from '../src/world/vangia/ride.js';
import { PORT_VOICES, spokenLine } from '../src/world/vangia/voice.js';
import { useStore } from '../src/store/useStore.js';

const start={worldScope:'vangia',cameraMode:'fps',playerPosition:[6,-1.1,-31],trip:INITIAL_TRIP};
const at=phase=>({...start,trip:{...INITIAL_TRIP,phase},playerPosition:tripSpawn(phase).playerPosition});

test('Quầy chỉ bán tại chỗ, không trừ xu khi hủy, không nhận yêu cầu sai bước',()=>{
  assert.equal(tripStep(start,'visit').playerTeleport.position[2],STOPS.counter.position[2]);
  const s={...at('counter'),activeInteraction:tripItem('counter')};
  for(const invalid of [{worldScope:'campus'},{cameraMode:'orbit'},{vanGiaListOpen:true},
    {trip:{...INITIAL_TRIP,coins:FARE-1}},{activeInteraction:null},{activeInteraction:tripItem('dock')},
    {playerPosition:[4,1.5,43.2]},{playerTeleport:{}},{playerPosition:start.playerPosition}]){
    assert.deepEqual(tripStep({...s,...invalid},'confirm'),{});
  }
  const result=tripStep(s,'confirm');
  assert.equal(result.trip.coins,INITIAL_TRIP.coins-FARE);
  assert.equal(result.trip.serial,1);
  assert.equal(result.trip.phase,'dock');
  assert.deepEqual(tripStep({...s,...result},'confirm'),{});
  assert.deepEqual(tripStep({...s,...result,activeInteraction:tripItem('dock')},'confirm'),{});
});

test('Mua, soát vé, trả tàu, lái xe và chuyển sang hải đăng trong một phiên',()=>{
  const state=useStore.getState;
  state().setWorldScope('vangia');
  const visit=phase=>{
    state().setPlayerPosition(tripSpawn(phase).playerPosition,true);
    state().travel('visit');
    assert.equal(state().activeInteraction.id,phase);
  };
  visit('counter');
  state().closeInteraction();
  assert.deepEqual(state().trip,INITIAL_TRIP);
  visit('counter');
  state().travel('confirm');
  visit('dock');
  state().travel('confirm');
  assert.equal(state().trip.phase,'sailing');
  state().travel('return');
  assert.equal(state().trip.phase,'garage');
  assert.deepEqual(state().playerTeleport.position,STOPS.dock.position);
  visit('garage');
  state().travel('confirm');
  assert.equal(state().trip.phase,'driving');
  state().setWorldScope('lighthouse');
  assert.equal(state().trip.phase,'garage');
  state().setWorldScope('vangia');
  state().setPlayerPosition(start.playerPosition,true);
  state().travel('repeat');
  assert.equal(state().trip.phase,'counter');
  assert.equal(state().trip.coins,INITIAL_TRIP.coins-FARE);
});

test('Tàu rời và cập cùng mạn, dừng đúng bến, không chạy lên cầu',()=>{
  for(const t of [0,2.8,VOYAGE,VOYAGE+1]){
    const {x,z,speed,yaw}=voyageAt(t);
    assert.ok(Math.hypot(x,z,speed,yaw)<.001);
  }
  for(let t=0;t<VOYAGE;t+=.1){
    const {z,speed}=voyageAt(t);
    assert.ok(z<=.01 && speed>=0 && speed<19);
  }
});

test('Xe có quán tính, lùi, phanh, trợ lái và giới hạn mặt đường',()=>{
  const car=newDrive();
  const run=(seconds,...keys)=>{
    const held=new Set(keys);
    for(let i=0;i<60*seconds;i++){
      driveStep(car,held,1/60);
      assert.ok(Math.abs(car.offset)<=2.86);
      assert.ok(road(car.s,car.offset).every(Number.isFinite));
    }
  };
  run(4,'KeyW');const top=car.speed;
  run(.2);assert.ok(car.speed>0 && car.speed<top);
  run(2,'Space');assert.equal(car.speed,0);
  const before=car.s;
  run(1,'KeyS');assert.ok(car.s<before);
  run(3,'KeyW','KeyA');assert.ok(car.offset<0);
  run(3,'KeyW','KeyD');assert.ok(car.offset>0);
  run(80,'KeyW');assert.equal(car.s,ROAD_END);
  assert.equal(car.speed,0);
});

test('Giọng Việt dùng năm mã người đọc, bao gồm quầy vé, thuyền trưởng và xe điện',()=>{
  assert.equal(new Set(Object.values(PORT_VOICES)).size,5);
  assert.notEqual(PORT_VOICES.portNguDan,PORT_VOICES.portBanHang);
  for(const phase of Object.keys(STOPS)){
    const {url,speaker}=spokenLine(tripItem(phase));
    assert.ok(speaker);
    const data=readFileSync(new URL('../public'+url,import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WAVE');
    assert.equal(data.readUInt32LE(24),24000);
    assert.ok(data.length>48000);
  }
});
