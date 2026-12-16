import { INTERACTABLES } from '../../player/interactions.js';
import { VAN_GIA_STOPS } from './layout.js';

// Điểm đến là một vùng. Đích chỉ đường là bảng hoặc nhân vật thật trong vùng cảng.
export const VAN_GIA_TOUR = VAN_GIA_STOPS.map((stop) => ({
  stop,
  item: INTERACTABLES.vangia.find((item) => item.stopId === stop.id),
}));

function progress(key, validIds) {
  return {
    read() {
      try {
        const ids = JSON.parse(localStorage.getItem(key));
        return Array.isArray(ids) ? [...new Set(ids.filter((id) => validIds.includes(id)))] : [];
      } catch {
        return [];
      }
    },
    add(ids, id) {
      if (ids.includes(id) || !validIds.includes(id)) return ids;
      const next = [...ids, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Vẫn giữ tiến độ trong phiên nếu trình duyệt từ chối ghi.
      }
      return next;
    },
  };
}

// Giữ nguyên khóa cũ. Chỉ lần mở thực sự mới được tính vào danh sách đã xem.
export const arrivals = progress('eduverse-van-gia-stops-2030', VAN_GIA_STOPS.map((s) => s.id));
export const opened = progress('eduverse-van-gia-opened-v1', INTERACTABLES.vangia.map((i) => i.id));

export function guideTarget(selectedId, lastStopId, viewed) {
  const unread = ({ item }) => !viewed.includes(item.id);
  return VAN_GIA_TOUR.find(({ item }) => item.id === selectedId)
    ?? VAN_GIA_TOUR.find((entry) => entry.stop.id === lastStopId && unread(entry))
    ?? VAN_GIA_TOUR.find(unread);
}

const DIRECTIONS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];

// Các mốc dùng chung cho cả hai chiều. Không hướng người chơi băng qua
// mặt nước, nhà ga, bồn cây hoặc tấm biển chào trên quảng trường.
export function nextWaypoint([x, , z], item) {
  const [tx, , tz] = item.position;
  if (z>26 && z<48 && x>-22 && x<30) {
    if(z>43 && x>=-3.55 && x<11.55) return [x<4?-5:13,44.8,'Vòng qua quầy'];
    if(z>41.1 && x>=11.55 && x<16.4) return [13,38,'Qua quầy vé'];
    const door=x<-.8?-6:x>9?14:5.35;
    if (z>32.2 && (x<-8.4 || x>16.4)) {
      const aisle=[31.5,35.8,39.4,43.4].reduce((a,b)=>Math.abs(b-z)<Math.abs(a-z)?b:a);
      if (Math.abs(z-aisle)>.45) return [x,aisle,'Lối giữa các ghế'];
      return [door,aisle,'Ra cửa sảnh'];
    }
    if(z>30.45) return [door,30,'Lối ra bến'];
    return [door,25.4,'Ra quảng trường'];
  }
  const toPontoon = tz < -26;
  if (z < -26 && toPontoon) return null;
  if (z < -26 && Math.abs(x - 6) > 0.9) return [6, -28, 'Đầu cầu dẫn'];
  if (z < 1) return toPontoon ? [6, -28, 'Xuống phao'] : [6, 3, 'Lên bờ'];

  // Đi dọc lối trống giữa hàng cột đèn (z = 66, 80) và xe chờ phà.
  // Chỉ rẽ vào bảng khi đã tới gần để không cắt ngang các hàng này.
  if (x < -70 && x > -470 && Math.abs(tx - x) > 30) {
    if (z < 73 || z > 76.5) return [x, 74, 'Ra lối đi ven bến'];
    if (tx < -110 && tx > -470) return [tx, 74, 'Dọc bến tổng hợp'];
  }

  // Tránh chân kè ở góc nối giữa bến tổng hợp và cầu cá.
  if (tx < -470 && x <= -80 && x > -470 && z < 75) return [-468, 76, 'Lối ra cầu cá'];
  if (tx > -470 && x < -470 && z < 75) return [-476, 76, 'Lối vào bến'];

  // Đường ven bờ ngoặt về phía Nam ở phía Tây nhà ga.
  if (tx < -60 && x > -60) {
    if (x > 50) return [48, 15, 'Qua biển chào'];
    if (x > 8 || (z < 13 && x > -12)) return [6, 15, 'Qua quảng trường'];
    if (x > -31) return [-32, 16, 'Bên hông nhà ga'];
    if (z < 35) return [-43, 37, 'Đường ven bờ'];
    if (z < 74) return [-57, 76, 'Lối vào bến phà'];
  }
  if (tx >= -60) {
    if (x >= -14 && x < -6 && z > 17 && tx > 0) return [x, 15, 'Ra trước bồn hoa'];
    if (x < -59) return [-57, 76, 'Qua bến phà'];
    if (x < -41 && z > 39) return [-43, 37, 'Đường ven bờ'];
    if (x < -33 || (x < -23 && z > 17)) return [-32, 16, 'Bên hông nhà ga'];
    if (tx < 48 && x > 50) return [48, 15, 'Qua biển chào'];
    if (tx > 50 && x < 47) {
      if (z < 13 && x < 10) return [6, 15, 'Qua quảng trường'];
      return [48, 15, 'Qua biển chào'];
    }
    if (toPontoon) {
      if (Math.abs(x - 6) > 1 && z > 6) return [6, 15, 'Qua quảng trường'];
      if (Math.abs(x - 6) > 0.9) return [6, 3, 'Đầu cầu dẫn'];
      return [6, -28, 'Xuống phao'];
    }
  }
  return null;
}

export function directionTo([x, , z], yaw, item, waypoint = null) {
  const dx = (waypoint?.[0] ?? item.position[0]) - x;
  const dz = (waypoint?.[1] ?? item.position[2]) - z;
  // Camera nhìn +Z khi yaw = 0. Mũi tên trên màn hình quay thuận chiều kim đồng hồ.
  const bearing = Math.atan2(dx, -dz);
  return {
    distance: Math.round(Math.hypot(dx, dz)),
    direction: DIRECTIONS[(Math.round(bearing * 4 / Math.PI) + 8) % 8],
    angle: yaw - Math.atan2(dx, dz),
  };
}
