import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { INTERACTABLES } from '../../player/interactions';
import { useStore } from '../../store/useStore';
import { campusGroundAt } from '../campusCollision';
import { MODEL_URLS } from '../models';

const UP = new THREE.Vector3(0, 1, 0);
// Học sinh đứng hoặc đi gần người chơi (dưới 3 m) quay lại vẫy tay chào, mỗi em nhiều nhất một lần mỗi 25 giây.
const WAVE_DIST_SQ = 3 * 3;
const WAVE_SECONDS = 2.0;
const WAVE_COOLDOWN = 25;
// Đá cầu: clip Kick dài 2 giây, chân chạm cầu ở khung 12 (giây 11/24); hai bạn lệch nhau 1 giây.
const KICK_CYCLE = 2.0;
const KICK_CONTACT = 11 / 24;

// Mô hình học sinh (assets/characters/build_vinh_trung_students.py) có 3 vật liệu: MAT_Body (atlas), MAT_Hair (ảnh
// xám nhân màu tóc) và MAT_Backpack (ảnh trắng/xám nhân màu ba lô). Mỗi em chọn màu ba lô, màu tóc, kiểu tóc
// (Student_Hair_0/1) và có đeo khăn quàng hay không (Student_Scarf, chỉ mẫu THCS có) theo `variant`.
const BACKPACK_COLORS = ['#2E73BA', '#DB6D85', '#3E897E', '#425D7B', '#C87A2E', '#6D598E'];
const HAIR_SHADES = ['#2A211D', '#3A2B22', '#1E1815', '#45332A'];
const CULL_DIST_SQ = 70 * 70;

function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function routeHeading(route, fallbackFacing = 0) {
  if (!route || route.length < 2) return fallbackFacing;
  return Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]);
}

/**
 * Tính đúng tọa độ thế giới Three.js [x, y, z] và góc xoay Y cho học sinh ngồi ghế lớp học.
 * Phản ánh chính xác hàm build_classroom_interior trong assets/school/generate_blockout.py.
 */
function classroomSeat(cx, cy, zFloor, roomL, yawBl, colSign, rowIdx, seatSide, { model, clip = 'Sit', tier = 'high', variant = 0 }) {
  const firstRowY = roomL / 2.0 - 2.28;
  const rowPitch = roomL < 7.2 ? 1.26 : 1.38;
  const dy = firstRowY - rowIdx * rowPitch;
  const lx = colSign * 1.18 + seatSide * 0.30;
  // Dịch lùi 2 cm về phía lưng ghế (y hệt render_sit_check trong generate_students_mpfb.py)
  const ly = dy - 0.44 - 0.02;
  const cosY = Math.cos(yawBl);
  const sinY = Math.sin(yawBl);
  const bx = cx + lx * cosY - ly * sinY;
  const by = cy + lx * sinY + ly * cosY;
  // Hướng nhìn +Y local trong Blender quy sang góc Y của Three.js (cả 4 model nhìn +Z khi yaw = 0)
  const facing = Math.atan2(-sinY, -cosY);
  return {
    id: `sit_${Math.round(bx * 10)}_${Math.round(by * 10)}`,
    mode: 'sit',
    model,
    clip,
    tier,
    variant,
    position: [bx, zFloor, -by],
    facing,
  };
}

// Danh sách học sinh ngồi trong các phòng học Tầng 1 dễ quan sát từ cửa sổ & hành lang (không đeo ba lô).
const CLASSROOM_STUDENTS = [
  // Phòng A3 (BLD_A Tầng 1, ngay cạnh sảnh chính phía Đông courtyard)
  classroomSeat(19.585, 1.40, 0.30, 8.10, Math.PI, 1, 0, -1, { model: 'studentPrimaryGirl', clip: 'RaiseHand', tier: 'low', variant: 0 }),
  classroomSeat(19.585, 1.40, 0.30, 8.10, Math.PI, 1, 0, 1, { model: 'studentPrimaryBoy', clip: 'Write', tier: 'low', variant: 1 }),
  classroomSeat(19.585, 1.40, 0.30, 8.10, Math.PI, -1, 1, -1, { model: 'studentPrimaryBoy', clip: 'RaiseHand', tier: 'low', variant: 2 }),
  classroomSeat(19.585, 1.40, 0.30, 8.10, Math.PI, -1, 1, 1, { model: 'studentPrimaryGirl', clip: 'Write', tier: 'low', variant: 3 }),

  // Phòng A2 (BLD_A Tầng 1 phía Nam)
  classroomSeat(19.585, -16.25, 0.30, 8.80, Math.PI, 1, 0, -1, { model: 'studentPrimaryBoy', clip: 'Sit', tier: 'medium', variant: 4 }),
  classroomSeat(19.585, -16.25, 0.30, 8.80, Math.PI, 1, 1, 1, { model: 'studentPrimaryGirl', clip: 'RaiseHand', tier: 'medium', variant: 5 }),
  classroomSeat(19.585, -16.25, 0.30, 8.80, Math.PI, -1, 0, 1, { model: 'studentPrimaryGirl', clip: 'Write', tier: 'high', variant: 1 }),
  classroomSeat(19.585, -16.25, 0.30, 8.80, Math.PI, -1, 2, -1, { model: 'studentPrimaryBoy', clip: 'Sit', tier: 'high', variant: 2 }),

  // Phòng A4 (BLD_A Tầng 1 phía Bắc — học sinh THCS)
  classroomSeat(19.585, 10.05, 0.30, 8.80, Math.PI, 1, 0, -1, { model: 'studentMidGirl', clip: 'Sit', tier: 'high', variant: 3 }),
  classroomSeat(19.585, 10.05, 0.30, 8.80, Math.PI, 1, 0, 1, { model: 'studentMidBoy', clip: 'RaiseHand', tier: 'high', variant: 4 }),
  classroomSeat(19.585, 10.05, 0.30, 8.80, Math.PI, -1, 1, 1, { model: 'studentMidGirl', clip: 'Sit', tier: 'high', variant: 0 }),

  // Phòng C2-1 (Tòa C2 Tầng 1 phía Tây — học sinh THCS)
  classroomSeat(-28.945, 7.14, 0.28, 9.50, 0.0, 1, 0, -1, { model: 'studentMidBoy', clip: 'Sit', tier: 'medium', variant: 2 }),
  classroomSeat(-28.945, 7.14, 0.28, 9.50, 0.0, 1, 1, 1, { model: 'studentMidGirl', clip: 'RaiseHand', tier: 'medium', variant: 1 }),
  classroomSeat(-28.945, 7.14, 0.28, 9.50, 0.0, -1, 0, 1, { model: 'studentMidGirl', clip: 'Write', tier: 'high', variant: 5 }),
];

// Học sinh đi bộ, chạy chơi & trò chuyện quanh sân trường (lối đi thông thoáng, tránh bồn cây, ghế đá & cột).
const ACTIVE_STUDENTS = [
  // Lối sân chính phía Đông courtyard (gần tầm mắt khi vừa vào trường)
  { id: 'east_mid_boy', mode: 'walk', model: 'studentMidBoy', route: [[6.2, 13.0], [6.2, -9.0], [8.8, -16.5]], speed: 1.25, pause: 3.5, tier: 'low', variant: 3, scale: 1.02 },
  { id: 'east_mid_girl', mode: 'walk', model: 'studentMidGirl', route: [[7.2, 12.6], [7.2, -9.2], [9.8, -16.0]], speed: 1.24, pause: 3.5, tier: 'low', variant: 2, scale: 0.99 },
  { id: 'east_pri_girl', mode: 'walk', model: 'studentPrimaryGirl', route: [[10.5, 22.0], [10.8, 7.5], [11.6, -2.5]], speed: 1.20, pause: 4.0, tier: 'low', variant: 1, scale: 0.98 },
  // Hai bạn đứng trò chuyện trước bậc thềm Tòa A
  { id: 'east_porch_idle', mode: 'walk', model: 'studentMidGirl', route: [[11.6, -5.2]], facing: -2.15, idleClip: 'Talk', tier: 'medium', variant: 0, scale: 1.01 },
  { id: 'east_porch_friend', mode: 'walk', model: 'studentMidBoy', route: [[10.85, -5.69]], facing: 0.99, idleClip: 'Talk', tier: 'medium', variant: 1, scale: 1.0 },

  // Khu vui chơi Ô cỏ 1 (chạy nhảy & xem chơi dọc mép sân bê tông thông thoáng X=-10..-3, Z=+5..+9)
  { id: 'play_run_boy', mode: 'walk', model: 'studentPrimaryBoy', route: [[-3.6, 5.8], [-9.4, 5.8], [-9.4, 8.6], [-3.4, 8.2]], speed: 2.35, pause: 1.4, run: true, tier: 'low', variant: 0, scale: 0.96 },
  { id: 'play_run_girl', mode: 'walk', model: 'studentPrimaryGirl', route: [[-8.6, 8.4], [-3.4, 7.6], [-4.0, 5.6]], speed: 2.25, pause: 1.8, run: true, tier: 'low', variant: 5, scale: 1.01 },
  { id: 'play_watch_boy', mode: 'walk', model: 'studentPrimaryBoy', route: [[-5.8, 5.1]], facing: 0.35, tier: 'medium', variant: 4, scale: 0.99 },

  // Hai bạn đá cầu trên sân cầu lông phía Tây Bắc sân trường (X=-9..-3.3, Z=-18.5..-5.5), quả cầu bay qua lại
  { id: 'shuttle_n', mode: 'kick', model: 'studentMidBoy', position: [-6.2, 0, -13.8], facing: 0, kickOffset: 0, tier: 'medium', variant: 4, scale: 1.03 },
  { id: 'shuttle_s', mode: 'kick', model: 'studentMidGirl', position: [-6.2, 0, -10.6], facing: Math.PI, kickOffset: 1, tier: 'medium', variant: 2, scale: 0.98 },

  // Hành lang Tầng 1 Tòa A (nền cao 0.30m, tâm hành lang X=15.4)
  { id: 'corr_a_girl', mode: 'walk', model: 'studentPrimaryGirl', route: [[15.4, 17.5], [15.4, -12.0]], speed: 1.10, pause: 4.0, baseY: 0.30, tier: 'medium', variant: 1, scale: 1.0 },
  { id: 'corr_a_boy', mode: 'walk', model: 'studentPrimaryBoy', route: [[15.4, -10.5], [15.4, 15.0]], speed: 1.08, pause: 4.5, baseY: 0.30, tier: 'high', variant: 2, scale: 0.97 },
  { id: 'corr_a4_idle', mode: 'walk', model: 'studentMidBoy', route: [[15.4, -8.5]], facing: -Math.PI / 2, baseY: 0.30, tier: 'high', variant: 3, scale: 1.02 },

  // Sân Tây cạnh Tòa C2 & hàng ghế đá (làn trống X=-21..-12)
  { id: 'west_pri_girl', mode: 'walk', model: 'studentPrimaryGirl', route: [[-12.2, -14.5], [-12.2, -3.5], [-12.2, 6.0]], speed: 1.12, pause: 4.0, tier: 'medium', variant: 3, scale: 0.97 },
  // Nhóm ba bạn tiểu học đứng nói chuyện ở sân Tây
  { id: 'chat_west_a', mode: 'walk', model: 'studentPrimaryGirl', route: [[-15.9, 1.6]], facing: 1.75, idleClip: 'Talk', tier: 'high', variant: 2, scale: 0.98 },
  { id: 'chat_west_b', mode: 'walk', model: 'studentPrimaryBoy', route: [[-14.9, 2.2]], facing: -2.6, idleClip: 'Talk', tier: 'high', variant: 3, scale: 1.0 },
  { id: 'chat_west_c', mode: 'walk', model: 'studentPrimaryGirl', route: [[-15.0, 1.0]], facing: -0.6, idleClip: 'Idle', tier: 'high', variant: 4, scale: 1.01 },
  { id: 'west_c2_boy', mode: 'walk', model: 'studentMidBoy', route: [[-21.2, -11.5], [-16.0, -7.5], [-13.2, -10.5]], speed: 1.18, pause: 3.5, tier: 'high', variant: 0, scale: 1.0 },

  // Phía cổng trường tiến vào sân giữa
  { id: 'gate_pri_boy', mode: 'walk', model: 'studentPrimaryBoy', route: [[4.5, 28.0], [5.4, 17.5], [3.8, 10.5]], speed: 1.18, pause: 4.5, tier: 'high', variant: 5, scale: 1.02 },
  { id: 'gate_mid_girl', mode: 'walk', model: 'studentMidGirl', route: [[9.0, 26.5], [11.0, 14.0], [9.5, 5.0]], speed: 1.15, pause: 4.0, tier: 'high', variant: 1, scale: 0.96 },
];

const TIER_ALLOW = {
  low: new Set(['low']),
  medium: new Set(['low', 'medium']),
  high: new Set(['low', 'medium', 'high']),
};

function cloneMaterialWithTint(child, paletteIdx) {
  if (!child.material) return;
  const packHex = BACKPACK_COLORS[paletteIdx % BACKPACK_COLORS.length];
  const hairHex = HAIR_SHADES[paletteIdx % HAIR_SHADES.length];
  const applyOne = (mat) => {
    if (!mat) return mat;
    if (mat.name === 'MAT_Backpack') {
      const m = mat.clone();
      m.color.set(packHex);
      return m;
    }
    if (mat.name === 'MAT_Hair') {
      const m = mat.clone();
      m.color.set(hairHex);
      return m;
    }
    return mat;
  };
  child.material = Array.isArray(child.material) ? child.material.map(applyOne) : applyOne(child.material);
}

function facingVector(facing) {
  return [Math.sin(facing), Math.cos(facing)];
}

// Điểm chân chạm cầu của một bạn đá cầu: trước mặt 0,30 m, lệch sang chân phải 0,08 m, cao ngang cẳng chân.
function kickPoint(student) {
  const [x, , z] = student.position;
  const [fx, fz] = facingVector(student.facing);
  const s = student.scale ?? 1;
  return new THREE.Vector3(x + fx * 0.3 * s - fz * 0.08 * s, 0.5 * s, z + fz * 0.3 * s + fx * 0.08 * s);
}

function StudentActor({ student, source, animations }) {
  const group = useRef();
  const isSit = student.mode === 'sit';
  const isKick = student.mode === 'kick';
  const isFixed = isSit || isKick;

  const { scene, mixer, actions } = useMemo(() => {
    const clone = cloneSkinned(source);
    const variant = student.variant ?? 0;
    let hairCount = 0;
    clone.traverse((child) => {
      if (child.name.startsWith('Student_Hair_')) hairCount += 1;
    });
    clone.traverse((child) => {
      if (child.name === 'Student_Backpack' && isFixed) {
        child.visible = false;
      }
      if (child.name.startsWith('Student_Hair_')) {
        child.visible = Number(child.name.slice(13)) === variant % Math.max(1, hairCount);
      }
      // Học sinh THCS: phần lớn là đội viên đeo khăn quàng đỏ
      if (child.name === 'Student_Scarf') child.visible = variant % 3 !== 2;
      if (child.isMesh) {
        child.castShadow = !isSit;
        child.receiveShadow = true;
        cloneMaterialWithTint(child, student.variant ?? 0);
      }
    });
    const clipMixer = new THREE.AnimationMixer(clone);
    const byName = Object.fromEntries(animations.map((clip) => [clip.name, clipMixer.clipAction(clip)]));
    return { scene: clone, mixer: clipMixer, actions: byName };
  }, [source, animations, isFixed, isSit, student.variant]);

  const initFacing = isFixed ? (student.facing ?? 0) : routeHeading(student.route, student.facing ?? 0);

  const state = useRef({
    leg: 0,
    forward: true,
    waitUntil: (student.variant ?? 0) * 0.7,
    clip: '',
    facing: initFacing,
    frame: student.variant ?? 0,
    pending: 0,
    waveUntil: 0,
    waveReady: 0,
  });

  // Học sinh ở xa cập nhật hoạt ảnh thưa hơn (cộng dồn thời gian nên nhịp chuyển động không đổi)
  const stepMixer = (distSq, dt) => {
    const s = state.current;
    s.pending += dt;
    s.frame += 1;
    const every = distSq > 900 ? 3 : distSq > 225 ? 2 : 1;
    if (s.frame % every !== 0) return;
    mixer.update(s.pending);
    s.pending = 0;
  };

  useEffect(() => {
    if (!isFixed) return undefined;
    const act = actions[isKick ? 'Kick' : student.clip] || actions.Sit || actions.Idle;
    if (act) {
      act.reset();
      const dur = act.getClip()?.duration || 2;
      act.time = ((student.variant ?? 0) * 0.67) % dur;
      act.play();
      mixer.update(0);
    }
    return () => mixer.stopAllAction();
  }, [actions, mixer, isFixed, isKick, student.clip, student.variant]);

  useEffect(() => {
    if (isFixed) return undefined;
    return () => mixer.stopAllAction();
  }, [mixer, isFixed]);

  useFrame(({ camera, clock }, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.1);
    const pos = group.current.position;
    const distSq = camera.position.distanceToSquared(pos);
    group.current.visible = distSq <= CULL_DIST_SQ;

    if (isSit) {
      if (distSq <= 1600) stepMixer(distSq, dt);
      return;
    }
    if (isKick) {
      // Đặt thẳng thời điểm của clip theo đồng hồ chung để hai bạn và quả cầu luôn khớp nhịp
      const act = actions.Kick;
      if (act && distSq <= 2600) {
        act.time = (((clock.elapsedTime - (student.kickOffset ?? 0)) % KICK_CYCLE) + KICK_CYCLE) % KICK_CYCLE;
        mixer.update(0);
      }
      return;
    }

    const s = state.current;
    const now = clock.elapsedTime;
    // Kiểm tra cả isRunning: dọn dẹp của React (StrictMode, nạp lại nóng) có thể đã dừng action đang ghi trong s.clip
    const play = (name) => {
      if (!actions[name] || (s.clip === name && actions[name].isRunning())) return;
      if (s.clip !== name) actions[s.clip]?.fadeOut(0.28);
      actions[name].reset().fadeIn(0.28).play();
      s.clip = name;
    };
    const turnTo = (yaw, rate = 10) => {
      s.facing += angleDelta(s.facing, yaw) * (1 - Math.exp(-rate * dt));
      group.current.quaternion.setFromAxisAngle(UP, s.facing);
    };

    const { route } = student;
    const playerPos = useStore.getState().playerPosition;
    const pdx = playerPos[0] - pos.x;
    const pdz = playerPos[2] - pos.z;
    const playerDistSq = pdx * pdx + pdz * pdz;
    const blockedByPlayer = route.length > 1 && playerDistSq < 2.56;

    // Người chơi lại gần: dừng lại, quay sang và vẫy tay chào (không áp dụng khi đang chạy chơi)
    if (!student.run && playerDistSq < WAVE_DIST_SQ && now >= s.waveReady && Math.abs(playerPos[1] - 1.4 - pos.y) < 1.2) {
      s.waveUntil = now + WAVE_SECONDS;
      s.waveReady = now + WAVE_COOLDOWN;
    }

    if (now < s.waveUntil) {
      turnTo(Math.atan2(pdx, pdz), 8);
      play('Wave');
    } else if (route.length === 1) {
      // Đứng yên: quay dần về hướng ban đầu (sau khi vẫy chào) và chơi clip đứng riêng (Idle, Talk)
      turnTo(student.facing ?? s.facing, 3);
      play(student.idleClip || 'Idle');
    } else if (now < s.waitUntil || blockedByPlayer) {
      play('Idle');
    } else {
      const next = route[s.forward ? s.leg + 1 : s.leg - 1];
      const dx = next[0] - pos.x;
      const dz = next[1] - pos.z;
      const distance = Math.hypot(dx, dz);
      const step = (student.speed || 1.15) * dt;
      if (distance <= step) {
        pos.x = next[0];
        pos.z = next[1];
        s.leg += s.forward ? 1 : -1;
        if (s.leg === route.length - 1 || s.leg === 0) {
          s.forward = s.leg === 0;
          s.waitUntil = now + (student.pause ?? 3);
        }
      } else {
        const yaw = Math.atan2(dx, dz);
        const turn = angleDelta(s.facing, yaw);
        turnTo(yaw);
        // Xoay xong mới bước thẳng để học sinh không trượt ngang hoặc giật lùi khi quay đầu
        const moveScale = Math.max(0, Math.cos(turn));
        if (moveScale > 0.25) {
          const move = Math.min(distance, step * moveScale);
          pos.x += (dx / distance) * move;
          pos.z += (dz / distance) * move;
        }
        play(student.run ? 'Run' : 'Walk');
      }
    }

    const ground = campusGroundAt(pos.x, pos.y + 0.6, pos.z);
    if (ground !== null && Math.abs(ground - pos.y) < 0.85) {
      pos.y = ground;
    }

    if (distSq <= 2600) stepMixer(distSq, dt);
  });

  const initPos = isFixed ? student.position : [student.route[0][0], student.baseY ?? 0, student.route[0][1]];
  const scale = isSit ? 1 : (student.scale ?? 1);
  return (
    <group ref={group} name={student.id} position={initPos} rotation-y={initFacing} scale={scale}>
      {/* Phôi MPFB2 dựng nhìn +Y trong Blender (tương ứng -Z trong glTF), xoay 180° sang +Z để khớp hướng di chuyển & ghế ngồi */}
      <group rotation-y={Math.PI}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

function StudentFromModel({ student }) {
  const { scene, animations } = useGLTF(MODEL_URLS[student.model]);
  return <StudentActor student={student} source={scene} animations={animations} />;
}

// Quả cầu đá (đế cao su đỏ + chùm lông trắng) bay theo đường parabol giữa chân hai bạn đá cầu.
function Shuttlecock({ a, b }) {
  const ref = useRef();
  const from = useMemo(() => kickPoint(a), [a]);
  const to = useMemo(() => kickPoint(b), [b]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3(), dir: new THREE.Vector3() }), []);
  const DOWN = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useFrame(({ camera, clock }) => {
    const obj = ref.current;
    if (!obj) return;
    obj.visible = camera.position.distanceToSquared(from) < 2600;
    if (!obj.visible) return;
    const at = (t) => {
      const u = ((((t - KICK_CONTACT - (a.kickOffset ?? 0)) % KICK_CYCLE) + KICK_CYCLE) % KICK_CYCLE);
      const forward = u < KICK_CYCLE / 2;
      const k = (forward ? u : u - KICK_CYCLE / 2) / (KICK_CYCLE / 2);
      const [p0, p1] = forward ? [from, to] : [to, from];
      return [p0, p1, k];
    };
    const place = (out, t) => {
      const [p0, p1, k] = at(t);
      out.lerpVectors(p0, p1, k);
      out.y += 4 * 1.5 * k * (1 - k);
      return out;
    };
    const t = clock.elapsedTime;
    place(tmp.p, t);
    place(tmp.q, t + 0.02);
    obj.position.copy(tmp.p);
    // Đế cao su bay trước, chùm lông phía sau
    tmp.dir.subVectors(tmp.q, tmp.p);
    if (tmp.dir.lengthSq() > 1e-8) obj.quaternion.setFromUnitVectors(DOWN, tmp.dir.normalize());
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <sphereGeometry args={[0.016, 10, 8]} />
        <meshStandardMaterial name="MAT_ShuttleBase" color="#C8302A" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.012, 0.08, 10, 1, true]} />
        <meshStandardMaterial name="MAT_ShuttleFeather" color="#F4F1EA" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// NPC có hội thoại [E] (cô giáo, thầy giáo, bác bảo vệ): vị trí, hướng lấy từ interactions.js (một nguồn tọa độ).
// Bình thường đứng yên (thầy giáo luân phiên chỉ bảng và giảng bài); khi người chơi lại gần thì quay sang,
// vẫy tay chào rồi trò chuyện; người chơi đi xa thì quay về hướng cũ.
const STAFF_NPCS = INTERACTABLES.campus.filter((item) => item.npcModel);
const NPC_NEAR_SQ = 3.5 * 3.5;

function StaffActor({ npc, source, animations, castShadow }) {
  const group = useRef();
  const { scene, mixer, actions } = useMemo(() => {
    const clone = cloneSkinned(source);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = castShadow;
        child.receiveShadow = true;
      }
    });
    const clipMixer = new THREE.AnimationMixer(clone);
    const byName = Object.fromEntries(animations.map((clip) => [clip.name, clipMixer.clipAction(clip)]));
    return { scene: clone, mixer: clipMixer, actions: byName };
  }, [source, animations, castShadow]);

  const state = useRef({ clip: '', facing: npc.facing ?? 0, near: false, waveUntil: 0, loopSwitch: 0, loopIdx: 0, snapped: false });

  useEffect(() => () => mixer.stopAllAction(), [mixer]);

  useFrame(({ camera, clock }, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.1);
    const pos = group.current.position;
    const s = state.current;
    if (!s.snapped) {
      const ground = campusGroundAt(npc.position[0], npc.position[1] + 0.6, npc.position[2]);
      if (ground !== null && Math.abs(ground - npc.position[1]) < 0.4) pos.y = ground;
      s.snapped = true;
    }
    const distSq = camera.position.distanceToSquared(pos);
    group.current.visible = distSq <= CULL_DIST_SQ;
    if (!group.current.visible) return;

    const now = clock.elapsedTime;
    const play = (name) => {
      if (!actions[name] || (s.clip === name && actions[name].isRunning())) return;
      if (s.clip !== name) actions[s.clip]?.fadeOut(0.3);
      actions[name].reset().fadeIn(0.3).play();
      s.clip = name;
    };
    const turnTo = (yaw, rate) => {
      s.facing += angleDelta(s.facing, yaw) * (1 - Math.exp(-rate * dt));
      group.current.quaternion.setFromAxisAngle(UP, s.facing);
    };

    const playerPos = useStore.getState().playerPosition;
    const pdx = playerPos[0] - pos.x;
    const pdz = playerPos[2] - pos.z;
    const near = pdx * pdx + pdz * pdz < NPC_NEAR_SQ && Math.abs(playerPos[1] - 1.4 - pos.y) < 1.5;
    if (near && !s.near) s.waveUntil = now + WAVE_SECONDS;
    s.near = near;

    if (near) {
      turnTo(Math.atan2(pdx, pdz), 6);
      play(now < s.waveUntil ? 'Wave' : 'Talk');
    } else {
      turnTo(npc.facing ?? 0, 3);
      if (npc.npcClip) {
        // Luân phiên clip riêng (chỉ bảng) và giảng bài, mỗi lượt đúng một vòng clip
        const loop = [npc.npcClip, 'Talk'];
        if (now >= s.loopSwitch || !loop.includes(s.clip)) {
          const name = loop[s.loopIdx % loop.length];
          s.loopIdx += 1;
          play(name);
          s.loopSwitch = now + (actions[name]?.getClip().duration || 4);
        }
      } else {
        play('Idle');
      }
    }
    mixer.update(dt);
  });

  return (
    <group ref={group} name={npc.id} position={npc.position} rotation-y={npc.facing ?? 0}>
      <group rotation-y={Math.PI}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

function StaffFromModel({ npc, castShadow }) {
  const { scene, animations } = useGLTF(MODEL_URLS[npc.npcModel]);
  return <StaffActor npc={npc} source={scene} animations={animations} castShadow={castShadow} />;
}

export function CampusLife() {
  const quality = useStore((state) => state.quality);
  const allowed = TIER_ALLOW[quality] || TIER_ALLOW.medium;
  const active = useMemo(
    () => [...CLASSROOM_STUDENTS, ...ACTIVE_STUDENTS].filter((s) => allowed.has(s.tier)),
    [allowed],
  );
  const kickers = active.filter((s) => s.mode === 'kick');
  return (
    <>
      {active.map((student) => <StudentFromModel key={student.id} student={student} />)}
      {kickers.length === 2 && <Shuttlecock a={kickers[0]} b={kickers[1]} />}
      {/* NPC có hội thoại luôn hiện (cả ở chất lượng Thấp) để [E] không nói chuyện với khoảng trống */}
      {STAFF_NPCS.map((npc) => <StaffFromModel key={npc.id} npc={npc} castShadow={quality !== 'low'} />)}
    </>
  );
}
