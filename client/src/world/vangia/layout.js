import * as THREE from 'three';
import STOP_DATA from '../../education/van-gia-stops.json';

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

// Đổi khóa lưu khi dựng lại cảng theo quy hoạch 2030: các điểm cũ không còn.
const PROGRESS_KEY = 'eduverse-van-gia-stops-2030';

export function readVanGiaProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((id) => VAN_GIA_STOPS.some((stop) => stop.id === id)) : [];
  } catch {
    return [];
  }
}

export function saveVanGiaProgress(ids) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(ids));
  } catch {
    // Không lưu được (chế độ ẩn danh) thì vẫn giữ trong phiên này.
  }
}
