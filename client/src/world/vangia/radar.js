import { nextWaypoint } from './tour.js';

export const RADAR_RANGE = 48;

// Cùng phép quay cho phương Bắc, điểm dừng và hướng đi. Trục +Z trong cảnh hướng Nam.
export function radarPoint([x,,z], yaw, [px,pz], clamp = Infinity) {
  const dx = px - x, dz = pz - z;
  const scale = Math.min(1, clamp / (Math.hypot(dx,dz) || 1));
  return [
    (-Math.cos(yaw)*dx + Math.sin(yaw)*dz) * scale,
    (-Math.sin(yaw)*dx - Math.cos(yaw)*dz) * scale,
  ];
}

// Theo các mốc đang dùng trên thẻ chỉ đường. Dừng khi ra khỏi vùng quan sát.
export function radarRoute(position, item) {
  const [x,,z] = position;
  const path = [[x,z]];
  let current = position;
  for (let i=0; i<12; i++) {
    const step = nextWaypoint(current,item);
    const px = step ? step[0] : item.position[0];
    const pz = step ? step[1] : item.position[2];
    if (path.some(([a,b]) => a === px && b === pz)) break;
    path.push([px,pz]);
    if (!step || Math.hypot(px-x,pz-z) > RADAR_RANGE) break;
    current = [px,0,pz];
  }
  return path;
}

// Ghim mốc lên đúng giao điểm của lộ trình với vành bản đồ, kể cả sau khúc rẽ.
export function radarPin(position, yaw, route, radius = RADAR_RANGE - 10) {
  let [x,z] = [0,0];
  for (const point of route) {
    const [u,v] = radarPoint(position,yaw,point);
    if (Math.hypot(u,v) > radius) {
      const dx = u - x, dz = v - z;
      const a = dx * dx + dz * dz;
      const b = dx * x + dz * z;
      const t = (Math.sqrt(b*b + a*(radius*radius - x*x - z*z)) - b) / a;
      return [x + t * dx, z + t * dz];
    }
    [x,z] = [u,v];
  }
  return [x,z];
}
