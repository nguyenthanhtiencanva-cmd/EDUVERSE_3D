#!/usr/bin/env node
/**
 * Nén các mô hình nguồn trong assets/web-models/ thành bản phục vụ web trong client/src/assets/models/.
 *   npm run models:compress            # nén tất cả
 *   npm run models:compress -- hai_dang  # chỉ nén các file có tên chứa "hai_dang"
 *
 * Mỗi mô hình: gộp dữ liệu trùng -> (gộp mesh cùng vật liệu nếu có `merge`) -> thu texture -> WebP -> Meshopt.
 * Không dời gốc tọa độ của mô hình, vì code định vị cảnh theo tọa độ gốc.
 * Sau khi gộp, tên mesh không còn; code phân biệt các phần theo tên vật liệu (MAT_*).
 * Vite gắn mã băm nội dung vào tên file khi build, nên trình duyệt cache vĩnh viễn được.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = '@gltf-transform/cli@4.1.1';
const SOURCE = fileURLToPath(new URL('../../assets/web-models/', import.meta.url));
const OUTPUT = fileURLToPath(new URL('../src/assets/models/', import.meta.url));

const MODELS = [
  { source: 'school_campus.glb', output: 'school_campus.glb', texture: 1024, merge: true },
  { source: 'vinh_thuc_island_v3.glb', output: 'vinh_thuc_island.glb' },
  // Địa hình thật, sinh bởi `npm run terrain:build`.
  { source: 'vinh_thuc_terrain.glb', output: 'vinh_thuc_terrain.glb' },
  // Mặt đường, sinh bởi `npm run roadmesh:build`. Không lượng tử hóa (meshopt) để mặt đường không lệch khỏi địa hình.
  { source: 'vinh_thuc_roads.glb', output: 'vinh_thuc_roads.glb', meshopt: false },
  { source: 'hai_dang_vinh_thuc_v2.glb', output: 'hai_dang.glb', texture: 1024 },
  // Du khách nam/nữ dạng bộ đồ lắp ghép (assets/characters/generate_tourist_avatars.py).
  // Bản Meshy cũ (tourist_salomon_glasses.glb) vẫn giữ trong assets/web-models để quay lại khi cần.
  { source: 'player_minh.glb', output: 'player_minh.glb', texture: 2048 },
  { source: 'tourist_male.glb', output: 'tourist.glb', texture: 512 },
  { source: 'tourist_female.glb', output: 'tourist_female.glb', texture: 512 },
  { source: 'student_character.glb', output: 'student.glb' },
  // 4 mẫu học sinh Phân hiệu Vĩnh Trung (assets/characters/build_vinh_trung_students.py). Giữ node Student_Body,
  // Student_Hair_*, Student_Scarf, Student_Backpack và skeleton. Atlas nguồn 1024, nén còn 768 (vùng da 384 điểm ảnh)
  // để 4 mẫu tốn khoảng 19 MB bộ nhớ GPU thay vì 33 MB.
  { source: 'student_primary_boy.glb', output: 'student_primary_boy.glb', texture: 768 },
  { source: 'student_primary_girl.glb', output: 'student_primary_girl.glb', texture: 768 },
  { source: 'student_mid_boy.glb', output: 'student_mid_boy.glb', texture: 768 },
  { source: 'student_mid_girl.glb', output: 'student_mid_girl.glb', texture: 768 },
  // Cô giáo, thầy giáo, bác bảo vệ (assets/characters/build_vinh_trung_staff.py), cùng cách dựng với học sinh.
  { source: 'staff_teacher_female.glb', output: 'staff_teacher_female.glb', texture: 768 },
  { source: 'staff_teacher_male.glb', output: 'staff_teacher_male.glb', texture: 768 },
  { source: 'staff_guard.glb', output: 'staff_guard.glb', texture: 768 },
  // Cảng Vạn Gia 1:1, sinh bởi assets/landmarks/cang_van_gia/build_cang_van_gia.py. Không có texture.
  { source: 'cang_van_gia.glb', output: 'cang_van_gia.glb', merge: true },
  // Thuyền, phao, cờ của cảng: không gộp, vì web cần từng vật thể (theo tên) để cho dập dềnh, bay trong gió.
  { source: 'cang_van_gia_dong.glb', output: 'cang_van_gia_dong.glb' },
  // Người dân Cảng Vạn Gia dựng bằng Meshy (scripts/generate-port-people-meshy.mjs), có Idle + Walk + Run.
  ...['resident_male', 'resident_female', 'market_hoa', 'market_mai'].map(role => ({
    source: role + '.glb', output: role + '.glb', texture: 1024,
  })),
  { source: 'port_ngu_dan.glb', output: 'port_ngu_dan.glb', texture: 1024 },
  // Bác ngư dân ngồi câu ở cầu cá (assets/characters/generate_fisherman_npc.py)
  { source: 'port_ngu_dan_cau_ca.glb', output: 'port_ngu_dan_cau_ca.glb', texture: 512 },
  { source: 'port_ban_hang.glb', output: 'port_ban_hang.glb', texture: 1024 },
  { source: 'port_nhan_vien_ben.glb', output: 'port_nhan_vien_ben.glb', texture: 1024 },
  // Hai hướng dẫn viên Cảng Vạn Gia, dựng từ mẫu Meshy bằng build_vangia_guides.py.
  { source: 'port_guide_cano.glb', output: 'port_guide_cano.glb', texture: 1024 },
  { source: 'port_guide_pha.glb', output: 'port_guide_pha.glb', texture: 1024 },
  // Vai diễn và đạo cụ Meshy sau bước dựng hoạt cảnh trong build_vangia_life.py.
  ...['angler', 'dock', 'guest', 'vendor'].map(role => ({
    source: 'port_life_' + role + '.glb', output: 'port_life_' + role + '.glb',
    texture: ['angler', 'vendor'].includes(role) ? 2048 : 1024,
  })),
  { source: 'port_khach_du_lich.glb', output: 'port_khach_du_lich.glb', texture: 1024 },
  // Đợt thử mô hình 3DLabTools ở Cảng Vạn Gia (assets/props/build_3dlabtools_pilot.py, nguồn ghi trong docs/THIRD_PARTY_ASSETS.md).
  // Cây được vẽ hàng loạt (instancing) nên giữ một mesh; xe đẩy giữ texture 1024 cho chữ trên biển đọc được.
  { source: 'cay_tre.glb', output: 'cay_tre.glb', texture: 512 },
  { source: 'cay_chuoi.glb', output: 'cay_chuoi.glb', texture: 512 },
  { source: 'xe_day_hang.glb', output: 'xe_day_hang.glb', texture: 1024 },
];

const megabytes = (file) => `${(fs.statSync(file).size / 1048576).toFixed(2)} MB`;
const filter = process.argv[2];
fs.mkdirSync(OUTPUT, { recursive: true });

for (const model of MODELS) {
  if (filter && !model.output.includes(filter)) continue;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'eduverse-glb-'));
  let current = path.join(SOURCE, model.source);
  let step = 0;
  const run = (command, ...options) => {
    const next = path.join(temp, `${++step}.glb`);
    const local = process.env.GLTF_TRANSFORM_BIN;
    execFileSync(local || 'npx', [...(local ? [] : ['--yes', CLI]), command, current, next, ...options], { stdio: ['ignore', 'ignore', 'inherit'] });
    current = next;
  };
  try {
    run('dedup');
    // Gộp các mesh tĩnh cùng vật liệu để giảm số lệnh vẽ. Tọa độ thế giới được giữ nguyên.
    if (model.merge) {
      run('flatten');
      run('join');
      run('prune');
    }
    if (model.texture) {
      run('resize', '--width', String(model.texture), '--height', String(model.texture));
      run('webp', '--quality', '82');
    }
    if (model.meshopt !== false) run('meshopt', '--level', 'medium');
    const target = path.join(OUTPUT, model.output);
    fs.copyFileSync(current, target);
    console.log(`${model.source} (${megabytes(path.join(SOURCE, model.source))}) -> ${model.output} (${megabytes(target)})`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
