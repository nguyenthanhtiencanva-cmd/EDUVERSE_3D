import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { createPortMotion, placeShoulder, stepPortMotion } from '../src/world/vangia/shoulder.js';
import { radarPin, radarPoint, radarRoute } from '../src/world/vangia/radar.js';
import { VAN_GIA_TOUR, nextWaypoint } from '../src/world/vangia/tour.js';

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' ≠ ' + expected);
}

test('Đi, chạy, đổi hướng và thả phím cho quãng đường tương đương ở 30, 60 và 120 Hz', () => {
  const trace = hz => {
    const m = createPortMotion();
    let x = 0, z = 0;
    function advance(heading, speed) {
      for (let i = 0; i < hz; i++) {
        stepPortMotion(m, heading, speed, 1 / hz, false);
        x += m.dx;
        z += m.dz;
      }
    }
    advance(0, 2.6);
    near(m.vz, 2.6, .001);
    advance(Math.PI / 2, 5.2);
    near(m.vx, 5.2, .001);
    const before = x;
    advance(null, 0);
    near(x - before, 5.2 / 18, .003);
    assert.equal(m.vx, 0);
    return [x, z];
  };
  const reference = trace(60);
  for (const hz of [30, 120]) trace(hz).forEach((v,i) => near(v, reference[i], .001));
});

test('Mở hội thoại hoặc danh sách khi đang chạy thì dừng ngay, không trượt tiếp', () => {
  const m = createPortMotion();
  stepPortMotion(m, Math.PI / 4, 5.2, .05, false);
  assert.ok(m.dx > 0 && m.dz > 0);
  stepPortMotion(m, Math.PI / 4, 5.2, .05, true);
  assert.deepEqual([m.dx,m.dz,m.vx,m.vz], [0,0,0,0]);
});

const free = (origin, direction, length) => length;
function rig() {
  const m = createPortMotion(), eye = new Vector3(), target = new Vector3();
  const player = { yaw: 0, pitch: .22, position: new Vector3(6,-2.5,-31),
    distance: 5.5, snap: true, moveSpeed: 0 };
  const frame = (side, test = free) => {
    const fov = placeShoulder(m, player, side, 1.6, 1 / 60, test, eye, target);
    player.snap = false;
    return fov;
  };
  return { m, player, eye, target, frame };
}

test('Đổi vai liên tục giữ hướng nhìn, mở góc từ 56 lên 63 độ khi chạy', () => {
  const { m, player, eye, target, frame } = rig();
  near(frame(1), 56);
  near(eye.x, 6 - .58);
  near(eye.x, target.x);
  const distance = m.radius;
  player.moveSpeed = 5.2;
  const first = frame(-1);
  assert.ok(eye.x < 6 && first > 56 && first < 63);
  for (let i = 0; i < 90; i++) frame(-1);
  near(frame(-1), 63, .01);
  near(eye.x, 6 + .58, .002);
  near(eye.x, target.x);
  assert.ok(m.radius > distance + .6);
});

test('Va mép trái hoặc phải đều kéo camera sát ngay, trở lại từ từ', () => {
  for (const sign of [-1,1]) {
    const { m, eye, frame } = rig();
    frame(1);
    const distance = m.radius;
    frame(1, (origin, dir, length) => (origin.x - 6) * sign > .1 ? .55 : length);
    near(eye.distanceTo(m.center), .55);
    frame(1);
    assert.ok(m.radius > .55 && m.radius < distance / 2);
  }
});

test('Bản đồ quay theo camera, hướng đi luôn ở trên và phương Bắc đổi theo góc quay', () => {
  const position = [6,-1.1,-31];
  for (const yaw of [0, Math.PI / 2, Math.PI, -.45]) {
    const [x,y] = radarPoint(position, yaw, [6 + 10*Math.sin(yaw), -31 + 10*Math.cos(yaw)]);
    near(x, 0);
    near(y, -10);
    const [nx,ny] = radarPoint(position, yaw, [6,-32]);
    near(nx, -Math.sin(yaw));
    near(ny, Math.cos(yaw));
  }
  const pin = radarPin([0,0,0],0,[[0,0],[0,30],[80,30]]);
  near(Math.hypot(...pin),38);
  near(pin[1],-30);
  assert.ok(pin[0] < 0);
});

test('Đường vàng theo đúng mốc trên thẻ chỉ hướng của 7 chặng, kể cả hai chiều qua cầu', () => {
  const spawn = [6,-1.1,-31];
  assert.deepEqual(radarRoute(spawn,VAN_GIA_TOUR[1].item)[1], [6,3]);
  for (const pos of [spawn, ...VAN_GIA_TOUR.map(({item}) => item.position)]) {
    for (const {item} of VAN_GIA_TOUR) {
      const path = radarRoute(pos,item);
      const step = nextWaypoint(pos,item);
      if (step) assert.deepEqual(path[1],step.slice(0,2));
      assert.equal(new Set(path.map(p => p.join(','))).size,path.length);
      assert.ok(Math.hypot(...radarPin(pos,.54,path)) <= 38.001);
    }
  }
});
