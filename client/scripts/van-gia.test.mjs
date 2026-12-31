import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, Group, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { findNearbyInteraction, INTERACTABLES } from '../src/player/interactions.js';
import { readAvatar } from '../src/player/avatars.js';
import { createAvatarMotion } from '../src/player/avatarMotion.js';
import { clonePlayer } from '../src/player/clonePlayer.js';
import { matchMinhStep, MINH_STRIDE, syncMinhStride } from '../src/player/minhRun.js';
import { slingClips } from '../src/player/slingMotion.js';
import { outfit, slingShell } from '../src/world/vangia/outfit.js';
import { useStore } from '../src/store/useStore.js';
import { FISHING_SPOT, PORT_PEOPLE } from '../src/world/vangia/people.js';
import { PORT_CONVERSATIONS, portSpeaker, withinReach } from '../src/world/vangia/conversations.js';
import places from '../src/education/island-places.json' with { type: 'json' };
import { lonLatToWorld, METERS_PER_UNIT } from '../src/world/geo.js';
import { campusGroundAt, campusCanWalk, campusCameraDistance } from '../src/world/campusCollision.js';
import { buildPortCollision } from '../src/world/vangia/portCollision.js';
import { ENTRIES, UNDER_ROOF } from '../src/world/vangia/hall.js';
import { PASSENGERS, movePassenger, seatPassenger } from '../src/world/vangia/passengers.js';
import { forecast, stepWeather } from '../src/world/vangia/weather.js';
import { spokenLine } from '../src/world/vangia/voice.js';
import { PALMS, coconutTree, terminalDetails, terminalLights } from '../src/world/vangia/detailGeometry.js';
import { attachVesselDetails } from '../src/world/vangia/boatKits.js';
import { addExpression, expressionAt, LANDMARKS } from '../src/world/vangia/expressions.js';
import { createPortMotion, placeShoulder } from '../src/world/vangia/shoulder.js';
import { PORT_LIGHT, atmosphereUniforms, harborTexture, seaHeight } from '../src/world/vangia/atmosphere.js';
import { createPortPose, clearsSpeakers, walkPace } from '../src/world/vangia/behavior.js';
import { dressPort } from '../src/world/vangia/surfaces.js';
import {
  attachVanGiaCart, fromBlender, VAN_GIA_OFFSET, VAN_GIA_SPAWN,
} from '../src/world/vangia/layout.js';
import {
  arrivals, opened, directionTo, guideTarget, nextWaypoint, VAN_GIA_TOUR,
} from '../src/world/vangia/tour.js';

const state = useStore.getState;
const first = VAN_GIA_TOUR[0];
const last = VAN_GIA_TOUR.at(-1);

function enterPort() {
  useStore.setState(useStore.getInitialState(), true);
  state().setWorldScope('vangia');
  const [x, y, z] = VAN_GIA_SPAWN.position;
  state().setPlayerPosition([x, y + 1.4, z], true);
}

test('Vạn Gia có đủ 7 chặng, mỗi chặng gắn với một nội dung và ảnh riêng', () => {
  assert.equal(VAN_GIA_TOUR.length, 7);
  assert.equal(INTERACTABLES.vangia.length, 7);
  for (const key of ['id', 'image', 'stopId']) {
    assert.equal(new Set(VAN_GIA_TOUR.map(({ item }) => item[key])).size, 7);
  }
  for (const { stop, item } of VAN_GIA_TOUR) {
    assert.equal(stop.id, item.stopId);
    assert.ok(item.description && item.actionLabel);
    assert.match(item.image, /^\/images\/van-gia\//);
    const bytes = readFileSync(new URL('../public' + item.image, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  }
});

test('Đi ngang đủ 7 chặng không tự mở bảng hay hội thoại', () => {
  enterPort();
  for (const { stop } of VAN_GIA_TOUR) state().setPlayerPosition([stop.position[0], 1.4, stop.position[1]]);
  assert.equal(state().vanGiaVisited.length, 7);
  assert.deepEqual(state().vanGiaOpened, []);
  assert.equal(state().activeInteraction, null);
  state().setPlayerPosition([-503, 1.4, 78]);
  assert.equal(guideTarget(null, state().vanGiaLastStop, state().vanGiaOpened), last);
  assert.equal(directionTo([-520, 1.4, 78], 0, last.item).distance, 44);
  state().triggerInteraction();
  assert.equal(state().activeInteraction, null);
  state().setPlayerPosition([-478, 1.4, 76]);
  state().triggerInteraction();
  assert.equal(state().activeInteraction.id, last.item.id);
  assert.deepEqual(state().vanGiaOpened, [last.item.id]);
});

test('Chọn đích, đổi góc nhìn, quay lại và xem lại đều giữ đúng tiến độ', () => {
  enterPort();
  state().selectVanGiaTarget(last.item.id);
  assert.equal(guideTarget(state().vanGiaTarget, state().vanGiaLastStop, []), last);
  state().setPlayerPosition([12, -1.1, -31]);
  for (const block of ['orbit', 'list']) {
    if (block === 'orbit') state().setCameraMode('orbit');
    else state().setVanGiaListOpen(true);
    state().triggerInteraction();
    assert.equal(state().activeInteraction, null);
    state().setCameraMode('fps');
  }
  for (let i = 0; i < 2; i++) {
    state().triggerInteraction();
    assert.equal(state().activeInteraction.id, first.item.id);
    state().triggerInteraction();
    assert.equal(state().activeInteraction, null);
    assert.equal(state().vanGiaTarget, last.item.id);
  }
  state().setWorldScope('island');
  state().setWorldScope('vangia');
  assert.equal(state().vanGiaTarget, null);
  assert.deepEqual(state().vanGiaVisited, [first.stop.id]);
  assert.deepEqual(state().vanGiaOpened, [first.item.id]);
  assert.equal(guideTarget(null, null, state().vanGiaOpened), VAN_GIA_TOUR[1]);
});

test('Mỗi tương tác mở đúng một lần, kể cả ngoài tâm vùng dừng', () => {
  enterPort();
  for (const { item } of VAN_GIA_TOUR) {
    state().selectVanGiaTarget(item.id);
    const [x, y, z] = item.position;
    state().setPlayerPosition([x, y + 1.4, z + 1.5]);
    state().triggerInteraction();
    assert.equal(state().activeInteraction.id, item.id);
    assert.equal(state().vanGiaTarget, null);
    state().closeInteraction();
  }
  assert.equal(state().vanGiaVisited.length, 7);
  assert.equal(state().vanGiaOpened.length, 7);
  assert.equal(guideTarget(null, last.stop.id, state().vanGiaOpened), undefined);
  assert.equal(guideTarget(first.item.id, null, state().vanGiaOpened), first);
});

test('Dữ liệu cũ, dữ liệu lỗi và bộ nhớ chỉ đọc đều được xử lý an toàn', (t) => {
  const storage = new Map([['eduverse-van-gia-stops-2030', JSON.stringify([last.stop.id, last.stop.id, 'cu'])]]);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
  } });
  assert.deepEqual(arrivals.read(), [last.stop.id]);
  assert.deepEqual(opened.read(), []);
  opened.add([], last.item.id);
  assert.deepEqual(opened.read(), [last.item.id]);
  storage.set('eduverse-van-gia-opened-v1', 'broken');
  assert.deepEqual(opened.read(), []);
  globalThis.localStorage.setItem = () => { throw new Error('quota'); };
  assert.deepEqual(opened.add([], first.item.id), [first.item.id]);
});

test('Mũi tên chỉ theo camera và đổi đầu cầu khi qua lại phao', () => {
  const east = { position: [20, 0, 0] };
  assert.equal(directionTo([0, 0, 0], 0, east).angle, -Math.PI / 2);
  assert.equal(directionTo([0, 0, 0], Math.PI / 2, east).angle, 0);
  assert.deepEqual(nextWaypoint(first.item.position, last.item).slice(0, 2), [6, -28]);
  assert.deepEqual(nextWaypoint([6, 0, -12], last.item).slice(0, 2), [6, 3]);
  assert.deepEqual(nextWaypoint([6, 0, -12], first.item).slice(0, 2), [6, -28]);
});

test('Năm mốc tọa độ khớp giữa bản đồ và mặt bằng cảng', () => {
  const port = places.find((p) => p.poiId === 'island-cang-van-gia');
  const [x0, z0] = lonLatToWorld(port.longitude, port.latitude);
  // Mục 2, docs/cang-van-gia/NGHIEN_CUU_CANG_VAN_GIA.md. Chỉ kiểm tra
  // đổi trục và đơn vị theo số liệu làm tròn, không phải độ chính xác khảo sát.
  const controls = [
    [107.94538, 21.39299, 0, 0],
    [107.94286, 21.39213, -262, -95],
    [107.94411, 21.39232, -132, -74],
    [107.94447, 21.39181, -95, -130],
    [107.94719, 21.39286, 187, -14],
  ];
  for (const [lon, lat, east, north] of controls) {
    const [x, z] = lonLatToWorld(lon, lat);
    const [px, pz] = fromBlender(east, north);
    assert.ok(Math.hypot((x - x0) * METERS_PER_UNIT - px, (z - z0) * METERS_PER_UNIT - pz) <= 1);
  }
});

// Đọc lưới Meshopt thực tế. Giữ tên vật liệu để loại nước và vạch sơn như trên web.
async function loadModel(name) {
  const bytes = readFileSync(new URL('../src/assets/models/' + name + '.glb', import.meta.url));
  const length = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, 20 + length));
  doc.buffers[0].uri = 'data:application/octet-stream;base64,' + bytes.subarray(28 + length).toString('base64');
  doc.materials = doc.materials.map(({ name }) => ({ name }));
  delete doc.images;
  delete doc.textures;
  doc.extensionsRequired = (doc.extensionsRequired??[]).filter((ext) => ext !== 'EXT_texture_webp');
  globalThis.ProgressEvent ??= class { constructor(type, options) { Object.assign(this, { type }, options); } };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loader.parseAsync(JSON.stringify(doc), '');
}

async function loadScene(name) {
  return (await loadModel(name)).scene;
}

test('Ba cửa ga đi qua được cả hai chiều, lối bên cạnh, ghế và quầy vẫn có va chạm', async t=>{
  const scene=await loadScene('cang_van_gia');
  scene.position.copy(VAN_GIA_OFFSET);
  t.after(buildPortCollision(scene));
  for(const x of ENTRIES){
    assert.ok(campusCanWalk({x,y:.05,z:25},x,31.5));
    assert.ok(campusCanWalk({x,y:.084,z:31.5},x,25));
    assert.ok(!campusCanWalk({x:x+3,y:.05,z:26},x+3,30));
    assert.ok(Math.abs(campusGroundAt(x,0,32)-.084)<.002);
  }
  assert.ok(!campusCanWalk({x:4,y:.084,z:40},4,42));
  assert.ok(!campusCanWalk({x:-12,y:.084,z:33},-12,34));
  assert.ok(!campusCanWalk({x:13,y:.084,z:47},13,49));
  for(const [model,x,z,,tx,tz] of PASSENGERS){
    if(tx==null)continue;
    assert.ok(campusCanWalk({x,y:.084,z},tx,tz),model+' bị chặn từ '+[x,z]);
  }
});

test('Hành khách nhường người chơi và dừng dưới mái khi trời mưa',()=>{
  for(const route of PASSENGERS){
    const [,x,z,yaw,tx,tz]=route;
    if(z>=22 || tx==null)continue;
    const motion={x,z,yaw,back:true,wait:4,speed:1,pause:3};
    for(let i=0;i<30;i++)movePassenger(motion,route,.05,1,[x,1.4,z+.7]);
    assert.equal(motion.z,z);
    for(let i=0;i<600;i++)movePassenger(motion,route,.05,1,null);
    assert.ok(UNDER_ROOF(motion.x,motion.z));
    assert.ok(Math.hypot(motion.x-tx,motion.z-tz)<.02);
  }
});

test('Đầu gối gập ra trước, bàn chân gần mặt đất khi ngồi trên ghế ga',async()=>{
  for (const name of ['tourist','tourist_female']){
    const {scene,animations}=await loadModel(name);
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(animations.find(a=>a.name==='Idle')).play();
    mixer.update(.1);
    seatPassenger(scene)();
    const at=id=>scene.getObjectByName(id).getWorldPosition(new Vector3());
    for(const side of ['Left','Right']){
      assert.ok(at(side+'Leg').z>at(side+'UpLeg').z+.28);
      assert.ok(Math.abs(at(side+'Foot').y-.08)<.066);
    }
  }
});

test('Thời tiết tuần hoàn, mặt đường ướt dần và khô chậm',()=>{
  assert.equal(forecast('auto',0),0);
  assert.equal(forecast('auto',92),1);
  assert.equal(forecast('auto',165),0);
  const w={cloud:0,rain:0,wet:0};
  for(let i=0;i<100;i++)stepWeather(w,'rain',i*.1,.1);
  assert.ok(w.rain>.99 && w.wet>.94);
  for(let i=0;i<50;i++)stepWeather(w,'clear',i*.1,.1);
  assert.equal(w.rain,0);
  assert.ok(w.wet>.5 && w.wet<.9);
});

test('Lời chào và câu trả lời của sáu nhân vật có 12 tệp WAV phát được',()=>{
  const lines=INTERACTABLES.vangia.map(spokenLine).filter(Boolean);
  for(const [id,dialogue] of Object.entries(PORT_CONVERSATIONS)){
    for(const answer of [null,...dialogue.choices]){
      const line=spokenLine({id,scope:'vangia',kind:'npc',dialogue,answer});
      assert.equal(line.text,answer?.reply??dialogue.greeting);
      lines.push(line);
    }
  }
  assert.equal(new Set(lines.map(l=>l.url)).size,12);
  for(const {url} of lines){
    const data=readFileSync(new URL('../public'+url,import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WAVE');
    const start=data.indexOf('data')+8;
    assert.ok(start>8 && data.length-start>44100);
    assert.ok(data.subarray(start).some(v=>v>0));
  }
});

test('Nhà ga, đèn và dừa có đủ màu, pháp tuyến, bản nhẹ giảm số đỉnh', () => {
  const tree = coconutTree(), low = coconutTree(true);
  assert.ok(low.attributes.position.count < tree.attributes.position.count / 2);
  for (const g of [tree, low, terminalDetails(), terminalLights()]) {
    assert.ok(g.boundingSphere.radius > 0);
    for (const name of ['position', 'normal', 'color']) {
      assert.equal(g.attributes[name].count, g.attributes.position.count);
      assert.ok(g.attributes[name].array.every(Number.isFinite));
    }
    g.dispose();
  }
});

test('Phụ kiện của 8 tàu cá và 3 tàu khách chuyển động cùng thân tàu', async () => {
  const scene = await loadScene('cang_van_gia_dong');
  let count = 0;
  for (const node of [...scene.children]) {
    const pivot = new Group();
    pivot.add(node);
    attachVesselDetails(node, pivot);
    const fittings = pivot.getObjectByName('Fittings_' + node.name);
    if (!fittings) continue;
    count++;
    pivot.rotation.set(.03, .87, -.02);
    pivot.position.set(10, 1, -3);
    const hull = new Box3().setFromObject(node);
    const detail = new Box3().setFromObject(fittings);
    assert.ok(hull.intersectsBox(detail), node.name);
    assert.ok(fittings.quaternion.equals(node.quaternion));
  }
  assert.equal(count, 11);
});

test('Sáu khuôn mặt có mốc riêng, chớp mắt và kết thúc nhịp nói', async () => {
  const state = new Vector3();
  expressionAt(state, .09, 0, false);
  assert.deepEqual(state.toArray(), [1,.12,0]);
  expressionAt(state, .4, 0, true, .06);
  assert.ok(state.x === 0 && state.y > .5 && state.z > .5);
  expressionAt(state, .4, 0, true, 2.8);
  assert.equal(state.z, 0);
  assert.equal(Object.keys(LANDMARKS).length, 6);
  for (const key of Object.keys(LANDMARKS)) {
    const role = key.slice(5);
    const model = await loadScene((['cano','pha'].includes(role) ? 'port_guide_' : 'port_life_') + role);
    const body = model.getObjectByName(key);
    assert.equal(typeof addExpression(body), 'function');
    const [eye, mouth, separation, depth] = LANDMARKS[key];
    const attr = body.geometry.attributes.position;
    for (const [x,y] of [[-separation,eye], [separation,eye], [0,mouth]]) {
      let closest = Infinity;
      for (let i = 0; i < attr.count; i++) {
        if (attr.getZ(i) > depth) closest = Math.min(closest, Math.hypot(attr.getX(i)-x, attr.getY(i)-y));
      }
      assert.ok(closest < .025, key + ' lệch mốc ' + y);
    }
  }
});

test('Mỗi người ở cảng có mẫu riêng, hai hướng dẫn viên chào bằng tay và giữ chân trên mặt bến', async () => {
  const people = INTERACTABLES.vangia.filter((item) => item.kind === 'npc');
  assert.equal(new Set(people.map(item => item.npcModel)).size, 3);
  for (const [role, model, side, height] of [
    ['cano', 'portGuideCano', 'RightHand', 1.7], ['pha', 'portGuidePha', 'LeftHand', 1.56],
  ]) {
    const person = people.find((item) => item.npcModel === model);
    assert.equal(person.portrait, '/images/van-gia/' + role + '_portrait.webp');
    const image = readFileSync(new URL('../public' + person.portrait, import.meta.url));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
    const { scene, animations } = await loadModel('port_guide_' + role);
    const skins = [];
    scene.traverse(child => { if (child.isSkinnedMesh) skins.push(child); });
    assert.equal(skins.length, 2);
    assert.ok(skins.some(mesh => mesh.geometry.hasAttribute('color')));
    assert.ok(skins.reduce((n, mesh) => n + mesh.geometry.index.count / 3, 0) <= 15000);
    for (const mesh of skins) {
      assert.equal(mesh.skeleton.bones.length, 24);
      const weights = mesh.geometry.attributes.skinWeight;
      assert.equal(weights.itemSize, 4);
      for (let i = 0; i < weights.count; i++) {
        const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
        assert.ok(Math.abs(sum - 1) < 0.01, role + ' sai trọng số tại đỉnh ' + i);
      }
    }
    const mixer = new AnimationMixer(scene);
    const pose = (clip, time) => {
      mixer.stopAllAction();
      mixer.clipAction(animations.find((a) => a.name === clip)).play();
      mixer.setTime(time);
      scene.updateMatrixWorld(true);
      return scene.getObjectByName(side).getWorldPosition(new Vector3());
    };
    const resting = pose('Idle', 0);
    const bounds = new Box3().setFromObject(scene, true);
    assert.ok(Math.abs(bounds.min.y) < .015 && Math.abs(bounds.max.y - height) < .02);
    const foot = scene.getObjectByName('LeftFoot').getWorldPosition(new Vector3());
    const raised = pose('Welcome', 1.2);
    assert.ok(raised.y > resting.y + .40);
    assert.ok(foot.distanceTo(scene.getObjectByName('LeftFoot').getWorldPosition(new Vector3())) < .005);
  }
});

test('Ra cầu cá ghi nhận đúng khu neo đậu và chỉ tính đã xem khi trò chuyện', () => {
  useStore.setState(useStore.getInitialState(), true);
  state().setWorldScope('vangia');
  const [x,y,z] = FISHING_SPOT.position;
  state().setPlayerPosition([x,y+1.4,z], true);
  assert.deepEqual(state().vanGiaVisited, [last.stop.id]);
  assert.deepEqual(state().vanGiaOpened, []);
  assert.equal(guideTarget(null, state().vanGiaLastStop, []), last);
  state().triggerInteraction();
  assert.equal(state().activeInteraction.id, 'vg-npc-fisher');
  assert.deepEqual(state().vanGiaOpened, [last.item.id]);
});

const residents = PORT_PEOPLE.filter(person => PORT_CONVERSATIONS[person.id]);

test('Ba cuộc gặp có lời đáp riêng, đóng và hỏi lại không làm thay đổi bảy chặng', () => {
  assert.deepEqual(residents.map(p => p.clip).sort(), ['Carry','Offer','Photo']);
  enterPort();
  state().selectVanGiaTarget(last.item.id);
  for (const person of residents) {
    const [x,z] = person.route[0];
    const [px,py,pz] = person.meeting.position;
    state().setPlayerPosition([px,py+1.4,pz]);
    const { vanGiaVisited, vanGiaOpened, vanGiaTarget } = state();
    const item = portSpeaker(person,new Vector3(x,py,z));
    state().setPortSpeaker(person.id,item);
    assert.equal(findNearbyInteraction(state()),item);
    assert.equal(state().activeInteraction,null);
    state().triggerInteraction();
    assert.equal(state().activeInteraction.id,person.id);
    assert.ok(item.dialogue.greeting.length > 24);
    assert.equal(item.dialogue.choices.length,2);
    assert.equal(item.dialogue.choices.filter(c => c.gesture).length,1);
    assert.equal(state().activeInteraction.facing, Math.atan2(px-x,pz-z));
    for (const index of [1,0,0,1]) {
      const before = state().activeInteraction;
      state().replyToSpeaker(index);
      assert.notEqual(state().activeInteraction,before);
      assert.equal(state().activeInteraction.answer,item.dialogue.choices[index]);
      assert.ok(state().activeInteraction.answer.reply);
    }
    state().triggerInteraction();
    assert.equal(state().activeInteraction,null);
    state().triggerInteraction();
    assert.equal(state().activeInteraction.answer,undefined);
    state().closeInteraction();
    assert.deepEqual(state().vanGiaVisited,vanGiaVisited);
    assert.deepEqual(state().vanGiaOpened,vanGiaOpened);
    assert.equal(state().vanGiaTarget,vanGiaTarget);
    state().setPortSpeaker(person.id,null);
  }
});

test('Vị trí trò chuyện theo chân người đi bộ, chặn tương tác ở xa, khác tầng và khi đổi cảnh', () => {
  enterPort();
  const guest = residents.find(p => p.clip === 'Photo');
  state().setPlayerPosition([6,1.4,3]);
  const publish = (y,z) => state().setPortSpeaker(guest.id,portSpeaker(guest,new Vector3(6,y,z)));
  publish(-2,-22);
  assert.equal(findNearbyInteraction(state()),null);
  publish(-2,4);
  assert.equal(findNearbyInteraction(state()),null);
  publish(0,4);
  assert.equal(findNearbyInteraction(state()).id,guest.id);
  state().setVanGiaListOpen(true);
  state().triggerInteraction();
  assert.equal(state().activeInteraction,null);
  state().setVanGiaListOpen(false);
  assert.equal(findNearbyInteraction({ ...state(), playerTeleport: VAN_GIA_SPAWN }),null);
  assert.equal(findNearbyInteraction({ ...state(), cameraMode: 'orbit' }),null);
  publish(0,9);
  state().triggerInteraction();
  assert.equal(state().activeInteraction,null);
  publish(0,5);
  state().triggerInteraction();
  assert.deepEqual(state().activeInteraction.position,[6,0,5]);
  state().setCameraMode('orbit');
  assert.equal(state().activeInteraction,null);
  state().setWorldScope('island');
  assert.deepEqual(state().portSpeakers,{});
});

async function portActor(role) {
  const { scene, animations } = await loadModel('port_life_' + role);
  const mixer = new AnimationMixer(scene);
  const node = name => scene.getObjectByName(name);
  const point = name => node(name).getWorldPosition(new Vector3());
  const pose = (name, fraction) => {
    const clip = animations.find(a => a.name === name);
    assert.ok(clip, role + ' thiếu ' + name);
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration * fraction);
    scene.updateMatrixWorld(true);
  };
  let triangles = 0;
  scene.traverse(o => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  assert.ok(triangles < 15000);
  pose('Idle', 0);
  const bounds = () => new Box3().setFromObject(node('Body_' + role), true);
  assert.ok(Math.abs(bounds().min.y) < .005);
  return { scene, node, point, pose, bounds };
}

test('Hai nhân vật Meshy mới giữ đủ lớp PBR và trọng số khung xương sau nén web',async()=>{
  for(const role of ['angler','vendor']){
    const file=readFileSync(new URL('../src/assets/models/port_life_'+role+'.glb',import.meta.url));
    const doc=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
    const material=doc.materials.find(m=>m.name==='MAT_Body_'+role);
    const {baseColorTexture,metallicRoughnessTexture}=material.pbrMetallicRoughness;
    for(const t of [baseColorTexture,metallicRoughnessTexture,material.normalTexture]){
      const index=doc.textures[t.index].extensions.EXT_texture_webp.source;
      assert.equal(doc.images[index].mimeType,'image/webp');
    }
    const model=await loadScene('port_life_'+role);
    const body=model.getObjectByName('Body_'+role);
    const weights=body.geometry.attributes.skinWeight;
    assert.equal(weights.itemSize,4);
    for(let i=0;i<weights.count;i++){
      const total=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
      assert.ok(Math.abs(total-1)<.015);
    }
  }
});

test('Phao của bác ngư dân theo mặt nước và trở về vị trí gốc sau mỗi khung hình',async()=>{
  const {scene,pose,point}=await portActor('angler');
  const deck=1.298;
  scene.position.set(7.86,deck,.61);
  scene.rotation.y=Math.PI-.28;
  for(const tide of [-.62,.62]){
    const correction=createPortPose(scene,1,()=>3.5-deck+tide);
    for(const t of [.01,.225,.47,.85]){
      pose('Jig',t);
      const rest=point('Float');
      correction.apply(t,.016,'Jig',0,false,0);
      assert.ok(Math.abs(point('Float').y-tide)<.19);
      correction.restore();
      assert.ok(point('Float').distanceTo(rest)<1e-5);
    }
  }
});

test('Hướng sáng trên mặt nước và nguồn sáng chính trùng nhau ở cả ba buổi', () => {
  const noise = harborTexture();
  assert.equal(noise.image.data.length, 256*256*4);
  for (const time of ['day','sunset','night']) {
    const u = atmosphereUniforms(noise,time);
    assert.ok(u.sunDir.value.distanceTo(new Vector3(...PORT_LIGHT[time].direction).normalize()) < 1e-6);
    assert.equal(u.night.value, Number(time === 'night'));
    assert.equal(u.dusk.value, Number(time === 'sunset'));
  }
  noise.dispose();
});

test('Vật liệu mới giữ nguyên tên, vị trí và lưới, trả lại bản gốc khi rời cảng', async () => {
  const scene = await loadScene('cang_van_gia');
  const nodes = [];
  scene.traverse(m=>{if (m.isMesh) nodes.push([m,m.material,m.geometry]);});
  const restore = dressPort(scene,{});
  for (const name of ['MAT_Kinh','MAT_Da_ke','MAT_Thep','MAT_Gach_lat','MAT_Be_tong']) {
    const [mesh, original, geometry] = nodes.find(([,m])=>m.name===name);
    assert.equal(mesh.material.name,name);
    assert.notEqual(mesh.material,original);
    assert.equal(mesh.geometry,geometry);
    assert.ok(mesh.material.roughness>0 && mesh.material.roughness<1);
  }
  restore();
  for (const [mesh,original] of nodes) assert.equal(mesh.material,original);
});

test('Phao bám sóng trong lúc giật cần, ghế, tay và đầu cần giữ nguyên tư thế', async () => {
  const {scene,point,pose} = await portActor('angler');
  const overlay = createPortPose(scene,1);
  for (const fraction of [.01,.225,.475,.8]) {
    pose('Jig',fraction);
    const origin = point('Float');
    const fixed = ['Deck','Tip','RightHand'].map(n=>[n,point(n)]);
    const t = 6*fraction;
    overlay.apply(t,1/60,'Jig',0,false,0);
    assert.ok(Math.abs(point('Float').y-origin.y-seaHeight(origin.x,origin.z,t)) < .0001);
    for (const [name,pos] of fixed) assert.ok(point(name).distanceTo(pos)<.0001);
    overlay.restore();
    assert.ok(point('Float').distanceTo(origin)<.0001);
  }
});

test('Du khách nhìn về phía người chơi có giới hạn, hoàn lại tư thế trước khung kế', async () => {
  const {scene} = await loadModel('port_life_guest');
  const overlay = createPortPose(scene,1);
  const head = scene.getObjectByName('Head'), base = head.quaternion.clone().normalize();
  for (let frame=0;frame<100;frame++) {
    overlay.apply(frame/60,1/60,'Idle',1,true,0);
    const yaw = head.quaternion.clone().normalize().angleTo(base);
    assert.ok(yaw > .01 && yaw < .5);
    overlay.restore();
    assert.ok(head.quaternion.clone().normalize().angleTo(base)<.0001);
  }
});

test('Khách đi bộ nhường lối, tránh chen qua người đứng trên cùng mặt bến', () => {
  assert.equal(walkPace(1,.05,6,0,.8,.15),0);
  assert.ok(walkPace(0,.05,6,0,.8,.9)>0);
  assert.ok(walkPace(1,.05,.1,0,4,0)<1);
  assert.equal(walkPace(0,.05,6,Math.PI,4,0),0);
  const speakers = {guest:{position:[5,0,2]}};
  assert.equal(clearsSpeakers({x:5,y:0,z:1.3},5,1.49,speakers),false);
  assert.equal(clearsSpeakers({x:5,y:0,z:1.7},5,1.49,speakers),true);
  assert.equal(clearsSpeakers({x:5,y:2,z:1.3},5,1.49,speakers),true);
});

test('Ngư dân ngồi vững, phao chìm trước khi giật, tay bám cần và hai đầu dây theo đúng khớp', async () => {
  const { node, point, pose, bounds } = await portActor('angler');
  assert.ok(bounds().max.y < 1.32 && node('CatchBasket'));
  const fixed = ['Hips','LeftFoot','RightFoot','Deck','CatchBasket'].map(name => [name,point(name)]);
  const rest = point('Tip');
  assert.ok(Math.abs(point('Float').y + 3.5) < .03);
  pose('Jig', .225);
  assert.ok(point('Float').y < -3.58);
  pose('Jig', .475);
  assert.ok(point('Tip').y - rest.y > .7 && point('Float').y > -3.42);
  const tackle = node('Tackle');
  for (const clip of ['Idle','Jig','Listen']) {
    for (const t of [0,.22,.405,.47,.68,.99]) {
      pose(clip,t);
      for (const [name,p] of fixed) assert.ok(point(name).distanceTo(p) < .002, name);
      assert.ok(Math.abs(point('RightHand').distanceTo(point('Rod'))-.088) < .006);
      const tip = point('Tip'), cork = point('Float');
      // Một cạnh thật của dây phải nối ngọn cần với phao sau khi biến dạng lưới.
      const vertices = Array.from({ length: tackle.geometry.attributes.position.count }, (_,i) =>
        tackle.getVertexPosition(i, new Vector3()).applyMatrix4(tackle.matrixWorld));
      const index = tackle.geometry.index.array;
      assert.ok(index.some((a,i) => {
        const b = index[i % 3 === 2 ? i-2 : i+1];
        return vertices[a].distanceTo(tip) < .009 && vertices[b].distanceTo(cork) < .1;
      }));
    }
  }
  pose('Idle', 0);
  const head = node('Head').quaternion.clone();
  pose('Listen', .5);
  assert.ok(node('Head').quaternion.angleTo(head) > .3);
});

test('Sáu ảnh và mô hình riêng, người trên bến nâng phao, mời dừa và đưa máy ảnh lên mắt', async () => {
  for (const key of ['model','portrait','id']) assert.equal(new Set(PORT_PEOPLE.map(p => p[key])).size, 6);
  for (const p of PORT_PEOPLE) {
    const image = readFileSync(new URL('../public' + p.portrait, import.meta.url));
    assert.equal(image.toString('ascii',8,12),'WEBP');
  }
  for (const [role,prop,axis,min] of [['dock','LifeRing','y',.17],['guest','CameraBox','y',.35],['vendor','Coconut','z',.17]]) {
    const p = PORT_PEOPLE.find(p => p.portrait.endsWith('/' + role + '_portrait.webp'));
    const { point, pose, bounds } = await portActor(role);
    const resting = point(prop), hand = point('LeftHand'), foot = point('LeftFoot');
    assert.ok(Math.abs(bounds().max.y - p.height) < .015);
    pose(p.clip,.5);
    assert.ok(point(prop)[axis] - resting[axis] > min);
    assert.ok(point('LeftHand')[axis] - hand[axis] > min - .06);
    assert.ok(point('LeftFoot').distanceTo(foot)<.002);
    if (p.speed) {
      pose('Walk',0);
      const start = point('LeftFoot');
      pose('Walk',.5);
      assert.ok(Math.abs(point('LeftFoot').y - start.y) > .07);
      for (let i=0; i<24; i++) {
        pose('Walk',i/24);
        assert.ok(Math.abs(bounds().min.y) < .013);
      }
    }
  }
});

function followGuide(x, y, z, item) {
  const p = { x, z, y: campusGroundAt(x, y, z) };
  assert.notEqual(p.y, null);
  for (let step = 0; step < 3500; step++) {
    const pos = [p.x, p.y + 1.4, p.z];
    const active = findNearbyInteraction({ worldScope: 'vangia', cameraMode: 'fps', playerPosition: pos });
    if (active === item) return p;
    const { angle } = directionTo(pos, 0, item, nextWaypoint(pos, item));
    const nx = p.x - 0.2 * Math.sin(angle);
    const nz = p.z + 0.2 * Math.cos(angle);
    assert.ok(campusCanWalk(p, nx, nz),
      [x, z] + ' → ' + item.id + ' bị chặn ở ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1));
    p.y = campusGroundAt(nx, p.y, nz);
    p.x = nx;
    p.z = nz;
  }
  assert.fail([x, z] + ' → ' + item.id + ' không tới đích sau 700 m');
}

test('Theo chỉ dẫn hai chiều qua cầu và toàn cảng, không đi xuyên xe hoặc rơi xuống biển', async (t) => {
  const scene = await loadScene('cang_van_gia');
  scene.position.copy(VAN_GIA_OFFSET);
  attachVanGiaCart(scene, await loadScene('xe_day_hang'));
  t.after(buildPortCollision(scene));
  for(const [x,z] of PALMS) {
    assert.notEqual(campusGroundAt(x,.3,z),null, 'Gốc dừa nằm ngoài bờ '+[x,z]);
    assert.equal(campusCanWalk({x:x-1,y:0,z},x,z),false);
  }
  // Quay lưng về mặt nhà ga. Thử cả hai vai sát tường trên chính GLB đã nén.
  const eye = new Vector3();
  for (const side of [-1, 1]) {
    const position = new Vector3(-18,0,26.7);
    const player = { position, yaw: Math.PI, pitch: .22, snap: true, moveSpeed: 0, distance: 5.5 };
    placeShoulder(createPortMotion(), player, side, 1.6, 1/60, campusCameraDistance, eye, new Vector3());
    assert.ok(eye.z > position.z && eye.z < 28, 'Camera xuyên mặt nhà ga');
  }
  const [fx, fy, fz] = FISHING_SPOT.position;
  assert.ok(Math.abs(campusGroundAt(fx,fy,fz) - fy) < .05);
  for (const { meeting, route, radius, id } of residents) {
    const [x,y,z] = meeting.position;
    const floor = campusGroundAt(x,y,z);
    assert.ok(floor !== null && Math.abs(y-floor) < .1, id + ' không ở mặt bến');
    const [px,pz] = route[0];
    assert.ok(withinReach([x,floor+1.4,z],[px,campusGroundAt(px,0,pz),pz],radius));
    assert.ok(campusCanWalk({x,y:floor,z},px,pz), id + ' bị chắn tại điểm gặp');
  }
  for (const { route, ground = 0, model } of PORT_PEOPLE) {
    if (model === 'portKhachDuLich') {
      for (const [x,z] of route) {
        if (z < 0) assert.ok(x <= VAN_GIA_SPAWN.position[0] - .8, 'Du khách chắn giữa cầu dẫn');
      }
    }
    let [x,z] = route[0];
    let y = campusGroundAt(x,ground,z);
    assert.notEqual(y, null);
    if (model === 'portBanHang') assert.ok(Math.abs(y) < .08);
    for (const [tx,tz] of route.slice(1)) {
      for (let n = Math.ceil(Math.hypot(tx-x,tz-z)/.15); n > 0; n--) {
        const nx = x+(tx-x)/n, nz = z+(tz-z)/n;
        assert.ok(campusCanWalk({ x,y,z },nx,nz), model + ' bị chặn');
        const height = campusGroundAt(nx,y,nz);
        assert.ok(Math.abs(height-y) < .21, model + ' hụt chân');
        x = nx;
        z = nz;
        y = height;
      }
    }
  }
  assert.equal(campusCanWalk({ x: 6, y: -2.5, z: -35.8 }, 6, -36.8), false);
  assert.equal(campusCanWalk({ x: -13, y: 0, z: 9 }, -16, 9), false);
  for (const { stop, item: start } of VAN_GIA_TOUR) {
    for (const { item } of VAN_GIA_TOUR) {
      // Thử từ tâm đến đích cùng chặng, hoặc từ bảng và nhân vật của chặng khác.
      const [x, z] = start === item ? stop.position : [start.position[0], start.position[2]];
      followGuide(x, start.position[1], z, item);
    }
  }

  // Đổi hướng ngay khi có nút E, chưa đi hết khoảng cách tới bảng hoặc nhân vật.
  let [x, y, z] = VAN_GIA_SPAWN.position;
  for (const { item } of [...VAN_GIA_TOUR, ...VAN_GIA_TOUR.slice(0, -1).reverse()]) {
    ({ x, y, z } = followGuide(x, y, z, item));
  }

  // Khởi hành lệch trục lối đi, cạnh bồn hoa, xe chờ phà và cột đèn.
  for (const [sx, sz, id] of [
    [-10, 19.4, 'vg-board-control'], [-76.2, 78.2, 'vg-board-yard'],
    [-80, 71.6, 'vg-board-berth'], [-291.1, 66, 'vg-npc-ferry'],
    [-242.2, 82.2, 'vg-npc-fisher'], [-243.8, 83.8, 'vg-npc-staff'],
  ]) {
    followGuide(sx, 0, sz, INTERACTABLES.vangia.find((item) => item.id === id));
  }
});

test('Chọn nhân vật ưu tiên liên kết, nhớ lựa chọn cũ và hỗ trợ chế độ riêng tư', () => {
  const resolve = (search, saved) => readAvatar({ location: { search }, localStorage: { getItem: () => saved } }).id;
  assert.equal(resolve('', null), 'minh');
  assert.equal(resolve('', 'bad json'), 'minh');
  assert.equal(resolve('', '{"gender":"female"}'), 'female');
  assert.equal(resolve('', '{"gender":"male"}'), 'male');
  assert.equal(resolve('', '{"id":"minh","gender":"male"}'), 'minh');
  assert.equal(resolve('?avatar=nu', '{"id":"minh"}'), 'female');
  assert.equal(resolve('?avatar=nam', null), 'male');
  assert.equal(resolve('?avatar=minh', '{"gender":"female"}'), 'minh');
  const original = state();
  try {
    state().setAvatar('female');
    assert.equal(state().avatarGender, 'female');
    state().setAvatar('minh');
    assert.equal(state().avatarId, 'minh');
    assert.equal(state().avatarGender, 'male');
    state().setAvatar('invalid');
    assert.equal(state().avatarId, 'minh');
  } finally {
    useStore.setState(original, true);
  }
});

test('Minh đi bộ sát sườn, vung tay đối chân cả khi đeo và cất ba lô',async()=>{
  const {scene,animations}=await loadModel('player_minh');
  const original=animations.find(c=>c.name==='Walk');
  const before=original.clone();
  for(const packed of [true,false]){
    const body=clonePlayer(scene);
    const clip=slingClips(animations,scene,packed).find(c=>c.name==='Walk');
    assert.equal(clip.duration,before.duration);
    for(const track of before.tracks){
      if(!/Shoulder|Arm|Hand/.test(track.name))
        assert.deepEqual(clip.tracks.find(t=>t.name===track.name).values,track.values);
    }
    const mixer=new AnimationMixer(body);
    mixer.clipAction(clip).play();
    const at=name=>body.getObjectByName(name).getWorldPosition(new Vector3());
    const last={};
    for(let i=0;i<=96;i++){
      mixer.setTime(clip.duration*i/96);
      const hips=at('Hips');
      for(const side of ['Left','Right']){
        const shoulder=at(side+'Arm'),elbow=at(side+'ForeArm'),wrist=at(side+'Hand');
        const width=Math.abs(wrist.x-hips.x);
        assert.ok(width>.15&&width<.27,side+' wrist '+width);
        assert.ok(Math.abs(elbow.x-shoulder.x)<.055);
        assert.ok(shoulder.y>elbow.y&&elbow.y>wrist.y);
        const angle=shoulder.sub(elbow).angleTo(wrist.clone().sub(elbow));
        assert.ok(angle>2.55&&angle<3.04,side+' elbow '+angle);
        const step=at(side+'Foot').z-hips.z;
        if(Math.abs(step)>.28)assert.ok((wrist.z-hips.z)*Math.sign(step)<-.075);
        if(last[side])assert.ok(last[side].distanceTo(wrist)<.03,side+' frame '+i);
        last[side]=wrist;
      }
    }
    mixer.stopAllAction();
    assert.equal(body.getObjectByName('Minh').morphTargetInfluences[0],0);
  }
  original.tracks.forEach((track,i)=>assert.deepEqual(track.values,before.tracks[i].values));
});

test('Minh chạy có nhịp chống, bay, đánh tay đối chân và không giật khi lặp',async()=>{
  const {scene:source,animations}=await loadModel('player_minh');
  const body=clonePlayer(source),mesh=body.getObjectByName('Minh');
  const run=pack=>slingClips(animations,source,pack).find(c=>c.name==='Run');
  const clip=run(true);
  assert.equal(run(false),clip);
  assert.notEqual(mesh.geometry,source.getObjectByName('Minh').geometry);
  for(const track of clip.tracks){
    const size=track.getValueSize();
    assert.ok(track.values.every(Number.isFinite),track.name);
    assert.deepEqual(track.values.slice(0,size),track.values.slice(-size),track.name);
  }
  const mixer=new AnimationMixer(body);
  const at=name=>body.getObjectByName(name).getWorldPosition(new Vector3());
  const v=new Vector3(),feet={Left:[],Right:[]};
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.getVertexPosition(i,v);
    if(v.y<.13)feet[v.x<0?'Right':'Left'].push(i);
  }
  const motion=createAvatarMotion(body);
  mixer.clipAction(clip).play();
  const anchors={};
  let high=0,low=Infinity,flight=0;
  for(let i=0;i<120;i++){
    motion.restore();
    mixer.setTime(i*clip.duration/120);
    motion.update({dt:clip.duration/120,groundAt:()=>0,moving:true,runWeight:1});
    body.updateMatrixWorld(true);
    assert.equal(mesh.morphTargetInfluences[0],1);
    const h=at('Head').y;
    high=Math.max(high,h);low=Math.min(low,h);
    let floor=Infinity;
    for(const side of ['Right','Left']){
      const p=(i+(side==='Left'?60:0))%120/120;
      const shoulder=at(side+'Arm'),elbow=at(side+'ForeArm'),ankle=at(side+'Foot');
      assert.ok(shoulder.y-elbow.y>.15 && Math.abs(shoulder.x-elbow.x)<.13);
      const angle=shoulder.sub(elbow).angleTo(at(side+'Hand').sub(elbow));
      assert.ok(angle>1 && angle<1.95);
      const knee=at(side+'Leg');
      assert.ok(at(side+'UpLeg').sub(knee).angleTo(ankle.clone().sub(knee))<2.98);
      let sole=Infinity;
      for(const k of feet[side])sole=Math.min(sole,mesh.getVertexPosition(k,v).y);
      floor=Math.min(floor,sole);
      assert.ok(sole>-.003,side+' sole '+sole);
      if(p<=.2)assert.ok(sole<.013,side+' contact '+sole);
      if(p===0){
        assert.ok(at(side+'Hand').z+.14<at((side==='Right'?'Left':'Right')+'Hand').z);
        anchors[side]=ankle.z;
      }
      if(p<=.15)assert.ok(Math.abs(ankle.z+MINH_STRIDE*p-anchors[side])<.006);
    }
    if(floor>.035)flight++;
  }
  assert.ok(high-low>.045&&high-low<.09);
  assert.ok(flight>20&&flight<60);
  mixer.stopAllAction();
  assert.equal(mesh.morphTargetInfluences[0],0);
});

test('Nhịp bước chạy của Minh theo quãng đường, giữ cùng chân trụ khi đổi tốc độ',async()=>{
  const {scene,animations}=await loadModel('player_minh');
  const mixer=new AnimationMixer(clonePlayer(scene));
  const clips=slingClips(animations,scene);
  const action=name=>mixer.clipAction(clips.find(c=>c.name===name)).play();
  const walk=action('Walk'),run=action('Run');
  const phase=a=>a.time/a.getClip().duration;
  walk.time=.94*walk.getClip().duration;
  matchMinhStep(walk,run);
  assert.ok(Math.abs(phase(run)-.07)<1e-6);
  matchMinhStep(run,walk);
  assert.ok(Math.abs(phase(walk)-.94)<1e-6);
  for(const [speed,weight] of [[3,.2],[4,.8],[4.8,1],[5.4,1],[3.6,.6],[2.52,0]]){
    walk.setEffectiveTimeScale(1.27).setEffectiveWeight(1-weight);
    run.setEffectiveWeight(weight);
    syncMinhStride(walk,run,speed,weight);
    const start=phase(run);
    mixer.update(.1);
    assert.ok(Math.abs(phase(run)-(phase(walk)+.13)%1)<1e-6);
    if(weight===1)assert.ok(Math.abs((phase(run)-start+1)%1*MINH_STRIDE-speed*.1)<1e-6);
    // Relaxed fingers on the walk close further as the run blends in.
    const grip=.38*(1-weight)+weight;
    assert.ok(Math.abs(mixer.getRoot().getObjectByName('Minh').morphTargetInfluences[0]-grip)<1e-6);
  }
});

test('Minh giữ vật liệu đi biển gốc khi đeo và cất ba lô một quai', async () => {
  const {scene,animations}=await loadModel('player_minh');
  scene.position.set(7,1,-4);
  scene.rotation.y=.6;
  scene.updateMatrixWorld(true);
  const model=scene.getObjectByName('Minh'),original=model.material;
  assert.equal(original.name,'MAT_Minh');
  const remove=outfit(scene,'pack');
  assert.equal(model.material,original);
  const bag=scene.getObjectByName('VanGia_pack');
  assert.ok(bag.isSkinnedMesh);
  assert.notEqual(bag.material,original);
  remove();
  assert.equal(model.material,original);
  assert.equal(scene.getObjectByName('VanGia_pack'),undefined);
  const travel=slingClips(animations,scene);
  animations.forEach((clip,i)=>{
    if(clip.name==='Walk'||clip.name==='Run'){
      const arm=c=>c.tracks.find(t=>t.name==='RightArm.quaternion').values;
      assert.notDeepEqual(arm(travel[i]),arm(clip));
      assert.equal(clip.duration,travel[i].duration);
    }else assert.equal(travel[i],clip);
  });
});

test('Khuỷu và cánh tay phải tránh thân ba lô ở cả bước đi và chạy',async()=>{
  const {scene:source,animations}=await loadModel('player_minh');
  const scene=clonePlayer(source);
  const body=scene.getObjectByName('Minh'),spine=scene.getObjectByName('Spine02');
  scene.updateMatrixWorld(true);
  const mixer=new AnimationMixer(scene),rest=spine.matrixWorld.clone();
  const {skinIndex,skinWeight}=body.geometry.attributes;
  const {tilt,x,y,panels}=slingShell;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  function insidePack(p){
    const u=(p.x-x)*c+(p.y-y)*s,v=(p.y-y)*c-(p.x-x)*s;
    return panels.some(([a,b,z,w,h,d,r])=>Math.hypot(
      Math.max(0,Math.abs(u-a)-w/2+r),
      Math.max(0,Math.abs(v-b)-h/2+r),
      Math.max(0,Math.abs(p.z-z)-d/2+r))<r);
  }
  const armPoints=[];
  for(let i=0;i<skinIndex.count;i++){
    for(let k=0;k<4;k++){
      const bone=body.skeleton.bones[skinIndex.getComponent(i,k)];
      if(skinWeight.getComponent(i,k)>.53 && ['RightArm','RightForeArm'].includes(bone.name))armPoints.push(i);
    }
  }
  assert.ok(armPoints.length>20);
  for(const clip of slingClips(animations,scene).filter(c=>['Walk','Run'].includes(c.name))){
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    for(let j=0;j<32;j++){
      mixer.setTime(clip.duration*j/32);
      scene.updateMatrixWorld(true);
      const frame=rest.clone().multiply(spine.matrixWorld.clone().invert());
      const vertex=new Vector3();
      for(const i of armPoints){
        body.getVertexPosition(i,vertex).applyMatrix4(frame);
        assert.ok(!insidePack(vertex),clip.name+' frame '+j+' vertex '+i);
      }
    }
  }
});

test('Minh khoác ba lô bên phải, quai ôm vai và ngực khi di chuyển', async () => {
  const {scene:template,animations:source}=await loadModel('player_minh');
  const scene=clonePlayer(template);
  const body=scene.getObjectByName('Minh');
  const animations=slingClips(source,scene);
  const mixer=new AnimationMixer(scene);
  const remove=outfit(scene,'pack');
  const bag=scene.getObjectByName('VanGia_pack');
  assert.equal(bag.skeleton,body.skeleton);
  scene.updateMatrixWorld(true);
  const centre=new Box3().setFromObject(bag,true).getCenter(new Vector3());
  assert.ok(centre.x<-.045 && centre.x>-.10 && centre.z<0);
  const spine=bag.parent;
  const rest=new Map([spine,...['LeftShoulder','RightShoulder'].map(n=>scene.getObjectByName(n))]
    .map(b=>[b,b.matrixWorld.clone().invert()]));
  const ray=new Raycaster();
  // Compare the right strap with the shirt underneath it and leave the left shoulder bare.
  for(const name of ['Idle','Walk','Run']){
    mixer.stopAllAction();
    const clip=animations.find(a=>a.name===name);
    mixer.clipAction(clip).play();
    for(const phase of [0,.25,.5,.75]){
      mixer.setTime(phase*clip.duration);
      scene.updateMatrixWorld(true);
      const frame=spine.matrixWorld.clone().multiply(rest.get(spine));
      for(const side of [-1,1]){
        const shoulder=scene.getObjectByName(side>0?'LeftShoulder':'RightShoulder');
        const raised=shoulder.matrixWorld.clone().multiply(rest.get(shoulder));
        for(const [origin,dir,weight] of [
          [[side*.104,1.433,-.058],[0,-1,0],.71],
          [[side*.10,1.244,.083],[0,0,-1],.33],
        ]){
          const at=new Vector3(...origin).applyMatrix4(frame).lerp(new Vector3(...origin).applyMatrix4(raised),weight);
          const direction=new Vector3(...dir).transformDirection(frame);
          ray.set(at.addScaledVector(direction,-.07),direction);
          const shirt=ray.intersectObject(body,false)[0];
          const strap=ray.intersectObject(bag,false)[0];
          assert.ok(shirt);
          if(side>0){
            assert.ok(!strap || strap.distance>shirt.distance+.03);
            continue;
          }
          const offset=shirt.distance-strap?.distance;
          assert.ok(offset>.001 && offset<.025, name+' '+phase+' '+side+' '+offset);
        }
      }
    }
  }
  remove();
});

test('Minh có đủ chuyển động, tiếp đất, chạm tay lái và quạt tay luân phiên', async () => {
  const {scene, animations} = await loadModel('player_minh');
  const actor = scene.getObjectByName('Minh');
  assert.ok(actor.isSkinnedMesh && actor.geometry.index.count / 3 <= 18000);
  assert.ok(createAvatarMotion(scene)?.legs.every(leg => leg.points.length));
  const mixer = new AnimationMixer(scene);
  const at = id => scene.getObjectByName(id).getWorldPosition(new Vector3());
  const play = name => {
    const clip = animations.find(a => a.name === name);
    assert.ok(clip && clip.duration > .5, name);
    for (const track of clip.tracks) assert.ok(track.values.every(Number.isFinite), track.name);
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(0);
    return clip.duration;
  };
  play('Idle');
  assert.ok(Math.abs(at('Hips').y-.94) < .025);
  for (const role of ['pack', 'vest']) {
    const remove = outfit(scene,role);
    assert.equal(scene.getObjectByName('VanGia_'+role).parent.name,'Spine02');
    remove();
    assert.equal(scene.getObjectByName('VanGia_'+role), undefined);
  }
  for (const name of ['Walk','Run']) {
    const duration = play(name);
    for (let i = 0; i < 32; i++) {
      mixer.setTime(i*duration/32);
      scene.updateMatrixWorld(true);
      actor.skeleton.update();
      const low = new Box3().setFromObject(actor,true).min.y;
      assert.ok(low > -.012 && low < (name === 'Walk' ? .013 : .15), name+' '+i+' '+low);
    }
  }
  play('Ride');
  for (const side of ['Left','Right']) {
    const hand = at(side+'Hand');
    const grip = new Vector3(side === 'Left' ? .297 : -.297,1.078,.38);
    assert.ok(hand.add(new Vector3(0,-.037,-.159)).distanceTo(grip)<.11);
  }
  play('Sit');
  assert.ok(Math.abs(at('Hips').y-.602)<.01 && at('LeftLeg').z>at('LeftUpLeg').z+.3);
  const meal = play('Eat'), low = at('RightHand').y;
  mixer.setTime(meal*.5);
  assert.ok(at('RightHand').y>low+.09 && at('Hips').y>.91);
  const stroke = play('Crawl');
  assert.ok(at('LeftHand').y-at('RightHand').y>.75);
  mixer.setTime(stroke*.5);
  assert.ok(at('RightHand').y-at('LeftHand').y>.75);
  play('Tread');
  assert.ok(at('LeftHand').x-at('RightHand').x>.8);
});

test('Hành khách, lái tàu và người chơi ngồi cùng cao độ dù khung xương khác tỉ lệ',async()=>{
  for(const name of ['player_minh','tourist_female','island_rider','resident_male','resident_female']){
    const {scene,animations}=await loadModel(name);
    const mixer=new AnimationMixer(scene);
    const clip=animations.find(c=>c.name==='Sit');
    const pose=seatPassenger(scene);
    mixer.clipAction(clip??animations.find(c=>c.name==='Idle')).play();
    const at=id=>scene.getObjectByName(id).getWorldPosition(new Vector3());
    for(let j=0;j<16;j++){
      mixer.update(1/24);
      if(!clip)pose(1);
      assert.ok(Math.abs(at('Hips').y-.605)<.036,name);
      for(const side of ['Left','Right']){
        assert.ok(at(side+'Leg').z-at(side+'UpLeg').z>.256,name);
        assert.ok(at(side+'Foot').y>-.01&&at(side+'Foot').y<.24,name);
      }
    }
  }
});
