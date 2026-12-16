import { INTERACTABLES } from '../../player/interactions.js';

// Ba nhân vật trên tuyến tham quan dùng chung dữ liệu với bảng tương tác.
function speaker(id, label, title, location, height, clip = 'Welcome', action = 'Vẫy chào') {
  const person = INTERACTABLES.vangia.find(item => item.id === id);
  const { npcModel, portrait, position: [x,y,z], facing, radius } = person;
  return { id, model: npcModel, portrait, route: [[x,z]], ground: y, facing, radius,
    label, title, location, height, clip, action };
}

export const PORT_PEOPLE = [
  speaker('vg-npc-fisher', 'Câu cá', 'Bác ngư dân', 'ngồi câu cá', 1.31, 'Jig', 'Giật cần'),
  speaker('vg-npc-staff', 'Bến ca nô', 'Nhân viên', 'bến ca nô', 1.70),
  speaker('vg-npc-ferry', 'Bến phà', 'Chị điều hành', 'bến phà', 1.56),
  { id: 'portNguDan', model: 'portNguDan', label: 'Cầu cá', title: 'Ngư dân', location: 'mang phao',
    height: 1.65, clip: 'Carry', action: 'Nâng phao', portrait: '/images/van-gia/dock_portrait.webp',
    route: [[-545, 77], [-492, 77]], speed: .85, pause: 6, radius: 3.25,
    meeting: { position: [-544.4, .06, 79.5], yaw: -2.91, pitch: .25 } },
  { id: 'portKhachDuLich', model: 'portKhachDuLich', label: 'Du khách', title: 'Du khách', location: 'vừa lên bờ',
    height: 1.60, clip: 'Photo', action: 'Chụp ảnh', portrait: '/images/van-gia/guest_portrait.webp',
    // Chừa lối giữa cầu dẫn (x = 6) cho người chơi đi thẳng từ phao lên bờ.
    route: [[5.1, -22], [5.1, -1], [4, 14]], speed: 1.02, pause: 5, radius: 3.25,
    meeting: { position: [5.8, -1.82, -19.45], yaw: -2.87, pitch: .33 } },
  { id: 'portBanHang', model: 'portBanHang', label: 'Bán nước', title: 'Chị bán nước', location: 'ở ki-ốt',
    height: 1.56, clip: 'Offer', action: 'Mời dừa', portrait: '/images/van-gia/vendor_portrait.webp',
    route: [[-30, 24.95]], facing: Math.PI, radius: 3,
    meeting: { position: [-30, 0, 22.35], yaw: 0, pitch: .25 } },
];

// Đứng phía trái của bác, trên phần cầu bên trong mép kè. Hướng nhìn từ vai tới cần câu.
const [x,z] = PORT_PEOPLE.find(p => p.id === 'vg-npc-fisher').route[0];
export const FISHING_SPOT = {
  position: [x - 2.85, 0, z - .62], yaw: Math.atan2(2.85, .21), pitch: .42, level: 'ground',
};
