import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  INTERACTABLES,
  findNearbyInteraction,
  getInteractablesForScope,
} from '../src/player/interactions.js';
import { firstPersonHeading, stepSpeed } from '../src/player/thirdPersonMovement.js';
import { LIGHTHOUSE_WORLD, TOWER, getSpiralPose } from '../src/world/lighthouse/layout.js';
import VAN_GIA_DATA from '../src/education/van-gia-stops.json' with { type: 'json' };

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('firstPersonHeading steers directly relative to camera view', () => {
  assert.equal(firstPersonHeading(0, 0, 0), null);
  assert.ok(Math.abs(firstPersonHeading(1.2, 1, 0) - 1.2) < 1e-6);
  assert.ok(Math.abs(Math.abs(firstPersonHeading(0, -1, 0)) - Math.PI) < 1e-6);
  assert.ok(Math.abs(firstPersonHeading(0, 0, 1) - -Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(firstPersonHeading(0, 0, -1) - Math.PI / 2) < 1e-6);
});

test('stepSpeed smoothly accelerates and decelerates without overshooting', () => {
  const accel = stepSpeed(0, 5.2, 0.016);
  assert.ok(accel > 0 && accel < 5.2);
  const decel = stepSpeed(5.2, 0, 0.016);
  assert.ok(decel < 5.2 && decel > 0);
  assert.equal(stepSpeed(2.59, 2.6, 0.016), 2.6);
});

test('lighthouse spawn immediately finds the hill-stairs intro board and ignores orbit mode', () => {
  const [x, y, z] = LIGHTHOUSE_WORLD.spawn.position;
  const near = findNearbyInteraction({
    worldScope: 'lighthouse',
    cameraMode: 'fps',
    lighthouseLevel: 'ground',
    playerPosition: [x, y + 1.4, z],
  });
  assert.equal(near?.id, 'lh-board-stairs');
  assert.equal(near?.kind, 'board');

  const orbitNear = findNearbyInteraction({
    worldScope: 'lighthouse',
    cameraMode: 'orbit',
    lighthouseLevel: 'ground',
    playerPosition: [x, y + 1.4, z],
  });
  assert.equal(orbitNear, null);
});

test('lighthouse spiral door prioritizes stairs interaction on ground and balcony', () => {
  const groundDoor = getSpiralPose(0);
  const up = findNearbyInteraction({
    worldScope: 'lighthouse',
    cameraMode: 'fps',
    lighthouseLevel: 'ground',
    playerPosition: [groundDoor.x, groundDoor.y + 1.4, groundDoor.z],
  });
  assert.equal(up?.kind, 'stairs');

  const balconyDoor = getSpiralPose(1);
  const down = findNearbyInteraction({
    worldScope: 'lighthouse',
    cameraMode: 'fps',
    lighthouseLevel: 'balcony',
    playerPosition: [balconyDoor.x, balconyDoor.y + 1.4, balconyDoor.z],
  });
  assert.equal(down?.kind, 'stairs');

  // Standing at balcony viewpoint away from spiral door finds balcony board
  const viewSpot = findNearbyInteraction({
    worldScope: 'lighthouse',
    cameraMode: 'fps',
    lighthouseLevel: 'balcony',
    playerPosition: [TOWER.x, TOWER.balconyY + 1.4, TOWER.z + 1.55],
  });
  assert.equal(viewSpot?.id, 'lh-board-balcony');
});

test('vangia and campus interactables match NPCs/boards and reference real public images', () => {
  const vgFisher = findNearbyInteraction({
    worldScope: 'vangia',
    cameraMode: 'fps',
    playerPosition: [-476.0, 1.4, 76.0],
  });
  assert.equal(vgFisher?.id, 'vg-npc-fisher');
  assert.equal(vgFisher?.kind, 'npc');

  // Mỗi NPC có hội thoại phải có mô hình người đặt đúng tại điểm [E] (VanGiaLife dựng từ npcModel + position)
  for (const item of INTERACTABLES.vangia.filter((i) => i.kind === 'npc')) {
    assert.ok(item.npcModel, `${item.id} thiếu npcModel`);
    const near = findNearbyInteraction({ worldScope: 'vangia', cameraMode: 'fps', playerPosition: [item.position[0] + 1.5, 1.4, item.position[2] + 1.5] });
    assert.equal(near?.id, item.id);
  }

  // Mỗi điểm [E] ở Cảng Vạn Gia gắn với một điểm tham quan có thật trong van-gia-stops.json
  const vgStops = new Set(VAN_GIA_DATA.stops.map((stop) => stop.id));
  for (const item of INTERACTABLES.vangia) assert.ok(vgStops.has(item.stopId), `${item.id} -> ${item.stopId}`);

  const cpPlay = findNearbyInteraction({
    worldScope: 'campus',
    cameraMode: 'fps',
    playerPosition: [-1.0, 1.4, 5.2],
  });
  assert.equal(cpPlay?.id, 'cp-board-playground');
  assert.equal(cpPlay?.kind, 'board');

  // NPC ở trường (cô giáo, thầy giáo, bác bảo vệ): CampusLife đặt người tại `position`; đứng trước mặt NPC 1,2 m
  // thì [E] phải chọn đúng NPC đó, không bị bảng giới thiệu gần đó giành mất.
  const campusNpcs = INTERACTABLES.campus.filter((i) => i.kind === 'npc');
  assert.ok(campusNpcs.length >= 3, 'trường cần ít nhất 3 NPC có hội thoại');
  for (const item of campusNpcs) {
    assert.ok(item.npcModel && item.speaker, `${item.id} thiếu npcModel hoặc speaker`);
    const [x, y, z] = item.position;
    const f = item.facing ?? 0;
    const near = findNearbyInteraction({
      worldScope: 'campus',
      cameraMode: 'fps',
      playerPosition: [x + Math.sin(f) * 1.2, y + 1.4, z + Math.cos(f) * 1.2],
    });
    assert.equal(near?.id, item.id);
  }

  // Verify every scene has interactables and every referenced image file exists on disk
  for (const scope of ['lighthouse', 'vangia', 'campus']) {
    const items = INTERACTABLES[scope];
    assert.ok(items.length >= 4, `${scope} should have at least 4 interactables`);
    for (const item of items) {
      assert.ok(item.image?.startsWith('/images/'), `${item.id} must have a /images/ path`);
      const diskPath = path.join(ROOT, 'public', item.image);
      assert.ok(fs.existsSync(diskPath), `Missing image asset for ${item.id}: ${diskPath}`);
    }
  }
  assert.ok(getInteractablesForScope('lighthouse', 'balcony').every((i) => i.level === 'balcony'));
});
