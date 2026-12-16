import * as THREE from 'three';
import STOP_DATA from '../../education/van-gia-stops.json' with { type: 'json' };

// Mô hình dựng trong Blender (assets/landmarks/cang_van_gia/build_cang_van_gia.py), 1 đơn vị = 1 m.
// Gốc tọa độ ở điểm bến Vạn Gia thật trên OpenStreetMap; Blender X hướng Đông, Y hướng Bắc (ra biển), mặt bến cao 3,5 m.
// Sau khi xuất glTF và dời xuống 3,5 m: cảnh (x, y, z) = (X Blender, Z Blender - 3,5, -Y Blender),
// tức x hướng Đông, z hướng Nam, mặt bến ở y = 0.
export const VAN_GIA_QUAY = 3.5;
export const VAN_GIA_OFFSET = new THREE.Vector3(0, -VAN_GIA_QUAY, 0);

// Khu vực đi bộ: phao ca nô (phía Bắc) tới đường khu cảng (phía Nam), khu neo đậu tàu cá (phía Tây) tới đường ven bờ (phía Đông).
export const VAN_GIA_BOUNDS = { minX: -560, maxX: 418, minZ: -40, maxZ: 455 };

// Mặt nước và đáy biển không cản đường và không có mặt đất để đứng: đi ra mép bến không có lan can thì dừng lại.
export const VAN_GIA_PASS_THROUGH = /^MAT_(Nuoc_bien|Day_bien|Den_sang|Vach_)/;

// Xuống ca nô ở phao nổi, quay mặt vào bờ (hướng +Z, phía Nam).
export const VAN_GIA_SPAWN = { position: [6, -2.5, -31], yaw: 0, level: 'ground' };

// Đổi tọa độ Blender (mặt bằng) sang cảnh: [x, z] = [X, -Y].
export const fromBlender = (x, y) => [x, -y];

export const VAN_GIA_STOPS = STOP_DATA.stops;
const STOP_RADIUS = 8;

export function nearbyVanGiaStop([x, , z]) {
  return VAN_GIA_STOPS.find((stop) => Math.hypot(stop.position[0] - x, stop.position[1] - z) < STOP_RADIUS) || null;
}

// Xe đẩy bán nước dừa trên quảng trường bến khách, mặt quầy quay về phía Đông (lối từ cầu dẫn vào nhà ga).
// Xe được gắn vào cảnh cảng (VanGiaModel) trước khi dựng lưới va chạm, nên người chơi không đi xuyên qua.
export const VAN_GIA_CART = { position: [-16, 0.05, 9], yaw: Math.PI / 2 };

// Gắn một lần vào cảnh cảng (useGLTF dùng lại cùng một cảnh khi quay lại Vạn Gia).
export function attachVanGiaCart(scene, cart) {
  if (scene.getObjectByName('Xe_day_hang_vg')) return;
  const copy = cart.clone(true);
  copy.name = 'Xe_day_hang_vg';
  copy.position.set(...VAN_GIA_CART.position).sub(scene.position);
  copy.rotation.y = VAN_GIA_CART.yaw;
  copy.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(copy);
}
