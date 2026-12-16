import { easing } from 'maath';
import { MathUtils, Vector3 } from 'three';

// Vận tốc theo trục thế giới để thả phím, đổi hướng và chuyển từ chạy sang đi không giật.
export function createPortMotion() {
  return {
    vx: 0, vz: 0, dx: 0, dz: 0, sprint: 0, side: 0, radius: 0, height: 0,
    center: new Vector3(), right: new Vector3(), rayStart: new Vector3(), boom: new Vector3(),
  };
}

export function stepPortMotion(m, heading, target, dt, locked) {
  if (locked) {
    m.vx = m.vz = m.dx = m.dz = 0;
    return;
  }
  const speed = heading === null ? 0 : target;
  const rate = speed === 0 ? 18 : 11;
  const alpha = 1 - Math.exp(-rate * dt);
  const vx = speed * Math.sin(heading ?? 0);
  const vz = speed * Math.cos(heading ?? 0);
  // Tích phân vận tốc để quãng đường không thay đổi theo tốc độ khung hình.
  m.dx = vx * dt + (m.vx - vx) * alpha / rate;
  m.dz = vz * dt + (m.vz - vz) * alpha / rate;
  m.vx += (vx - m.vx) * alpha;
  m.vz += (vz - m.vz) * alpha;
  if (speed === 0 && Math.hypot(m.vx, m.vz) < .035) m.vx = m.vz = 0;
}

// Dò tâm và hai mép camera. Thu ngay khi vướng, chỉ làm mượt chiều lùi ra.
export function placeShoulder(m, player, side, aspect, dt, clearance, eye, target) {
  const { yaw, pitch, position, snap } = player;
  const sprint = Math.min(1, Math.max(0, (player.moveSpeed - 2.6) / 2.6));
  const offset = side * Math.min(.58, aspect * .65);
  if (snap) {
    m.side = offset;
    m.sprint = sprint;
    m.height = position.y;
  } else {
    easing.damp(m, 'side', offset, .16, dt);
    easing.damp(m, 'sprint', sprint, .24, dt);
    easing.damp(m, 'height', position.y, .095, dt);
  }
  const narrow = MathUtils.clamp((1.18 - aspect) / .58, 0, 1);
  const distance = Math.max(1.65, player.distance - 2.5) + .68 * m.sprint + narrow * .92;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  m.center.set(position.x, m.height + 1.13 + .08 * m.sprint - narrow * .54, position.z);
  m.right.set(-cos, 0, sin);
  m.boom.set(-sin * Math.cos(pitch), Math.sin(pitch), -cos * Math.cos(pitch))
    .multiplyScalar(distance).addScaledVector(m.right, m.side);
  const length = m.boom.length();
  m.boom.normalize();
  let safe = clearance(m.center, m.boom, length, .15);
  for (let i = -1; i <= 1; i += 2) {
    m.rayStart.copy(m.center).addScaledVector(m.right, i * .16);
    safe = Math.min(safe, clearance(m.rayStart, m.boom, length, .15));
  }
  if (snap || m.radius >= safe) m.radius = safe;
  else m.radius += (safe - m.radius) * (1 - Math.exp(-7 * dt));
  eye.copy(m.center).addScaledVector(m.boom, m.radius);
  target.copy(m.center).addScaledVector(m.right, m.side * m.radius / length);
  // Khi lưng sát tường, nâng tầm nhìn lên khỏi ba lô.
  const close = MathUtils.clamp((1.85 - m.radius) / .85, 0, 1);
  target.y += close * .18;
  return 56 + 7 * m.sprint + close * 10;
}
