import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { Cruise } from './Cruise';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MODEL_URLS } from '../models';
import { campusCameraDistance, campusGroundAt } from '../campusCollision';
import { useStore } from '../../store/useStore';
import { VAN_GIA_OFFSET } from './layout';
import { PORT_PEOPLE } from './people';
import { seaHeight } from './atmosphere';
import { attachVesselDetails } from './boatKits';
import { addExpression } from './expressions';
import { PortAudio, lipMotion } from './PortAudio';
import { Crowd } from './Crowd';
import { createPortPose, walkPace } from './behavior';
import { faceVisitor, PORT_CONVERSATIONS, portSpeaker, withinReach } from './conversations';

// Cảng Vạn Gia "sống": thuyền và phao dập dềnh, cờ bay, phà và ca nô khách ra vào bến,
// mòng biển lượn và người đi lại trên bến. Vật thể động nằm trong cang_van_gia_dong.glb
// (sinh bởi assets/landmarks/cang_van_gia/build_cang_van_gia.py).

const deg = (value) => (value * Math.PI) / 180;

// Tàu chạy theo lịch: tọa độ (x, z) trong cảnh (x = X Blender, z = -Y Blender).
// Hướng tàu đo như trong Blender: góc ngược chiều kim đồng hồ từ trục Đông, mũi tàu theo +X của mô hình.
// Lịch một vòng (giây): chờ ngoài khơi, chạy vào, đậu đón khách, lùi ra, chạy ra khơi, chờ.
function shuttle({ heading0, dockHeading, routeIn, routeBack, routeOut, times }) {
  const [wait, inbound, docked, back, outbound, rest] = times;
  let t = 0;
  const plan = [
    { until: (t += wait), mode: 'wait', at: routeIn[0], heading: heading0 },
    { until: (t += inbound), mode: 'travel', path: routeIn },
    { until: (t += docked), mode: 'wait', at: routeIn[routeIn.length - 1], heading: dockHeading },
    { until: (t += back), mode: 'reverse', path: routeBack, heading: dockHeading },
    { until: (t += outbound), mode: 'travel', path: routeOut },
    { until: (t += rest), mode: 'wait', at: routeOut[routeOut.length - 1], heading: heading0 },
  ];
  return { heading0, plan, cycle: t };
}

const SHUTTLES = {
  // Phà một lưỡi: vào vụng, mũi hướng Nam, hạ lưỡi lên bến nghiêng.
  Pha_Vinh_Thuc_01: shuttle({
    heading0: deg(-100),
    dockHeading: deg(-90),
    routeIn: [[-60, -330], [-82, -160], [-93, -70], [-93, 20]],
    routeBack: [[-93, 20], [-93, -40]],
    routeOut: [[-93, -40], [-50, -190], [-60, -330]],
    times: [8, 70, 40, 16, 55, 8],
  }),
  // Ca nô khách tuyến Mũi Ngọc ↔ Vạn Gia: cập mạn phía Bắc phao nổi.
  Tau_Vinh_Thuc_06: shuttle({
    heading0: deg(200),
    dockHeading: deg(180),
    routeIn: [[140, -380], [60, -110], [22, -47], [0, -38.4]],
    routeBack: [[0, -38.4], [10, -48]],
    routeOut: [[10, -48], [60, -120], [140, -380]],
    times: [6, 34, 24, 6, 30, 6],
  }),
};

function pathLength(path) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return total;
}

function samplePath(path, fraction) {
  let remaining = Math.min(Math.max(fraction, 0), 1) * pathLength(path);
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1];
    const [bx, bz] = path[i];
    const length = Math.hypot(bx - ax, bz - az);
    if (remaining <= length || i === path.length - 1) {
      const t = length > 0 ? Math.min(remaining / length, 1) : 0;
      return [ax + (bx - ax) * t, az + (bz - az) * t];
    }
    remaining -= length;
  }
  return path[path.length - 1];
}

const smooth = (t) => t * t * (3 - 2 * t);
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Vị trí và hướng mong muốn của một tàu tại thời điểm `time` trong vòng.
function shuttleTarget({ plan, heading0 }, time) {
  let start = 0;
  for (const step of plan) {
    if (time < step.until) {
      const fraction = smooth((time - start) / (step.until - start));
      if (step.mode === 'wait') return { position: step.at, heading: step.heading };
      const position = samplePath(step.path, fraction);
      if (step.mode === 'reverse') return { position, heading: step.heading };
      const ahead = samplePath(step.path, Math.min(fraction + 0.02, 1));
      const dx = ahead[0] - position[0];
      const dz = ahead[1] - position[1];
      return { position, heading: Math.hypot(dx, dz) > 1e-3 ? Math.atan2(-dz, dx) : null };
    }
    start = step.until;
  }
  return { position: plan[0].at, heading: heading0 };
}

// Số giả ngẫu nhiên ổn định theo tên, để mỗi thuyền dập dềnh lệch nhịp nhau.
function phaseOf(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return (hash / 9973) * Math.PI * 2;
}

const flagTime = { value: 0 };

// Lá cờ uốn sóng trong shader. Lưới đã lượng tử hóa (KHR_mesh_quantization), nên biên độ tính theo
// khung bao của chính lưới và tỉ lệ của node, không phụ thuộc đơn vị lượng tử.
function makeFlagMaterial(mesh) {
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  const scale = mesh.getWorldScale(new THREE.Vector3());
  const material = mesh.material.clone();
  const flag = new THREE.Vector4(min.x, Math.max(max.x - min.x, 1e-6), 0.22 / Math.max(Math.abs(scale.z), 1e-6), 0);
  material.side = THREE.DoubleSide;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = flagTime;
    shader.uniforms.uFlag = { value: flag };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec4 uFlag;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float flagT = clamp((position.x - uFlag.x) / uFlag.y, 0.0, 1.0);
        transformed.z += sin(flagT * 7.0 - uTime * 4.5) * uFlag.z * flagT;`,
      );
  };
  material.customProgramCacheKey = () => `van-gia-flag-${mesh.name}`;
  mesh.material = material;
}

function Harbor() {
  const sailing=useStore(s=>s.trip.phase==='sailing');
  const { scene } = useGLTF(MODEL_URLS.vanGiaDong);

  // Bọc mỗi vật thể trong một trục quay đặt ở tâm của nó: sau khi lượng tử hóa, gốc của node không còn ở tâm,
  // quay quanh gốc sẽ làm thuyền lắc lệch. Chỉ bọc một lần, vì useGLTF dùng lại cùng một cảnh khi quay lại cảng.
  const items = useMemo(() => {
    if (scene.userData.vanGiaItems) return scene.userData.vanGiaItems;
    scene.position.copy(VAN_GIA_OFFSET);
    scene.updateMatrixWorld(true);
    const list = [];
    for (const node of [...scene.children]) {
      node.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      if (node.name.startsWith('Co_')) {
        node.traverse((child) => child.isMesh && makeFlagMaterial(child));
        continue;
      }
      const center = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
      const pivot = new THREE.Group();
      pivot.name = `pivot_${node.name}`;
      pivot.rotation.order = 'YXZ';
      pivot.position.copy(scene.worldToLocal(center));
      scene.add(pivot);
      pivot.updateMatrixWorld(true);
      pivot.attach(node);
      attachVesselDetails(node,pivot);
      list.push({
        pivot,
        base: pivot.position.clone(),
        phase: phaseOf(node.name),
        kind: SHUTTLES[node.name] ? 'shuttle' : node.name.startsWith('Phao_') ? 'buoy' : 'boat',
        route: SHUTTLES[node.name] || null,
        heading: SHUTTLES[node.name]?.heading0 ?? 0,
      });
    }
    scene.userData.vanGiaItems = list;
    return list;
  }, [scene]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    flagTime.value = t;
    for (const item of items) {
      const { pivot, base, phase, kind, route } = item;
      const speed = kind === 'buoy' ? 1.7 : 1.1;
      const lift = seaHeight(pivot.position.x,pivot.position.z,t) * (kind === 'buoy' ? 1 : .56)
        + Math.sin(t * speed + phase) * (kind === 'buoy' ? .035 : .022);
      pivot.rotation.x = Math.sin(t * speed * 0.8 + phase) * 0.022;
      pivot.rotation.z = Math.sin(t * speed * 0.6 + phase * 1.7) * 0.03;
      if (kind !== 'shuttle') {
        pivot.position.y = base.y + lift;
        continue;
      }
      const target = shuttleTarget(route, t % route.cycle);
      const dx=target.position[0]-pivot.position.x, dz=target.position[1]-pivot.position.z;
      const travelSpeed = Math.hypot(dx,dz) / Math.max(.001,delta);
      pivot.userData.speed = travelSpeed > 18 ? 0 : travelSpeed;
      pivot.userData.course=Math.atan2(dx,dz);
      pivot.position.set(target.position[0], base.y + lift * 0.6, target.position[1]);
      if (target.heading !== null) {
        // Bẻ lái từ từ, tối đa khoảng 30° mỗi giây
        const turn = angleDelta(item.heading, target.heading);
        item.heading += Math.sign(turn) * Math.min(Math.abs(turn), 0.55 * Math.min(delta, 0.1));
        item.heading = Math.atan2(Math.sin(item.heading), Math.cos(item.heading)); // giữ trong (-π, π]
      }
      pivot.rotation.y = item.heading - route.heading0;
    }
  });

  const ship=items.find(i=>i.pivot.name==='pivot_Tau_Vinh_Thuc_08');
  return <>
    <primitive object={scene} />
    {sailing && createPortal(<Cruise ship={ship}/>,ship.pivot)}
  </>;
}

// Mòng biển: một InstancedMesh hình chữ V, vỗ cánh bằng cách co giãn theo chiều đứng. Tọa độ cảnh (đã dời gốc).
const GULLS = [
  { center: [6, -30], radius: 14, height: 10, speed: 0.28, phase: 0 },
  { center: [6, -30], radius: 22, height: 14, speed: -0.2, phase: 2 },
  { center: [-93, -10], radius: 16, height: 11, speed: 0.3, phase: 4 },
  { center: [-300, -20], radius: 18, height: 16, speed: 0.24, phase: 1 },
  { center: [-300, -20], radius: 26, height: 20, speed: -0.18, phase: 3 },
  { center: [-520, 45], radius: 15, height: 9, speed: 0.32, phase: 5 },
  { center: [-520, 45], radius: 21, height: 12, speed: -0.25, phase: 6 },
];

// Hình con mòng biển (đầu chim theo +Z, sải cánh 2 m, lớn hơn chim thật một chút để còn thấy từ xa):
// thân hình thoi, cánh vểnh chữ V rõ để nhìn ngang vẫn thấy dáng, đầu cánh xám đậm để tách khỏi nền trời.
function buildGullGeometry() {
  const WHITE = [0.97, 0.97, 0.97];
  const GREY = [0.62, 0.66, 0.7];
  const TIP = [0.18, 0.2, 0.24];
  const positions = [];
  const colors = [];
  const tri = (a, b, c, color) => {
    positions.push(...a, ...b, ...c);
    colors.push(...color, ...color, ...color);
  };
  for (const side of [1, -1]) {
    const rootLead = [0, 0.02, 0.26];
    const rootTrail = [0, 0.02, -0.2];
    const midLead = [side * 0.68, 0.34, 0.18];
    const midTrail = [side * 0.68, 0.34, -0.14];
    const tip = [side * 1.0, 0.5, -0.04];
    tri(rootLead, rootTrail, midTrail, GREY); // mặt cánh phía trong
    tri(rootLead, midTrail, midLead, GREY);
    tri(midLead, midTrail, tip, TIP); // đầu cánh
  }
  const head = [0, 0.02, 0.6];
  const tail = [0, 0.04, -0.5];
  const ring = [[0, 0.11, 0.1], [0.09, 0, 0.1], [0, -0.09, 0.1], [-0.09, 0, 0.1]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % 4];
    tri(head, a, b, WHITE);
    tri(tail, b, a, WHITE);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function Gulls() {
  const mesh = useRef();
  const geometry = useMemo(() => buildGullGeometry(), []);
  const temp = useMemo(() => ({ matrix: new THREE.Matrix4(), position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), euler: new THREE.Euler(0, 0, 0, 'YXZ'), scale: new THREE.Vector3() }), []);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    GULLS.forEach((gull, i) => {
      const angle = t * gull.speed + gull.phase;
      temp.position.set(
        gull.center[0] + Math.cos(angle) * gull.radius,
        gull.height + Math.sin(t * 0.7 + gull.phase) * 1.2,
        gull.center[1] + Math.sin(angle) * gull.radius,
      );
      // Bay theo tiếp tuyến của vòng lượn (thân chim dọc trục Z), nghiêng cánh vào phía trong vòng
      const vx = -Math.sin(angle) * gull.speed;
      const vz = Math.cos(angle) * gull.speed;
      temp.euler.set(0, Math.atan2(vx, vz), -0.25 * Math.sign(gull.speed));
      temp.quaternion.setFromEuler(temp.euler);
      // Vỗ cánh: co giãn chiều đứng, có lúc âm để cánh đập xuống dưới thân; thỉnh thoảng lướt (cánh gần như yên)
      const glide = Math.sin(t * 0.5 + gull.phase) > 0.4 ? 0.25 : 1;
      const flap = Math.sin(t * 6 + gull.phase * 3) * glide;
      temp.scale.set(1, 0.45 + 0.85 * flap, 1);
      temp.matrix.compose(temp.position, temp.quaternion, temp.scale);
      mesh.current.setMatrixAt(i, temp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, GULLS.length]} frustumCulled={false}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.9} />
    </instancedMesh>
  );
}

// Bù ánh sáng khuếch tán cho gương mặt bị vành mũ che khi nhìn ngược nắng.
// Chỉ áp dụng cho bản sao trong cảnh cảng, cả trên màu đỉnh của áo.
function guideMaterial(base, fill) {
  const material = base.clone();
  if (material.map) {
    material.map.minFilter = THREE.LinearMipmapLinearFilter;
    material.map.anisotropy = 4;
    material.map.needsUpdate = true;
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.harborFill = fill;
    shader.fragmentShader = 'uniform float harborFill;\n' + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 bounce = diffuseColor.rgb * harborFill * (0.38 + 0.62 * saturate(normal.z));
       reflectedLight.indirectDiffuse += max(vec3(0.0), bounce - 0.75 * reflectedLight.directDiffuse);`,
    );
  };
  return material;
}

function Person({ person, source, animations, castShadow }) {
  const group = useRef();
  const beacon = useRef();
  const dialogue = PORT_CONVERSATIONS[person.id];
  const look = useMemo(() => ({
    target: new THREE.Vector3(), direction: new THREE.Vector3(),
  }), []);
  const { scene, mixer, actions, fill, materials, face } = useMemo(() => {
    const clone = cloneSkinned(source);
    const fill = { value: 0 };
    const materials = [];
    let face;
    const clipMixer = new THREE.AnimationMixer(clone);
    const byName = Object.fromEntries(animations.map((clip) => [clip.name, clipMixer.clipAction(clip)]));
    for (const [name, action] of Object.entries(byName)) {
      if (name === 'Idle' || name === 'Walk') continue;
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.material = guideMaterial(child.material, fill);
      if (child.name.startsWith('Body_')) face = addExpression(child);
      materials.push(child.material);
      // Khung bao tư thế gốc không chứa phao và ngọn cần khi bác giật cần.
      if (child.name === 'Tackle') child.frustumCulled = false;
    });
    return { scene: clone, mixer: clipMixer, actions: byName, fill, materials, face };
  }, [source, animations]);
  const pose = useMemo(() => createPortPose(scene,phaseOf(person.id)), [scene,person.id]);

  // Lệch nhịp giữa các người (không đi đồng loạt)
  const state = useRef({ leg: 0, forward: true, waitUntil: 0, pace: 0, clip: '' });

  useEffect(() => {
    scene.traverse((child) => { if (child.isMesh) child.castShadow = castShadow; });
  }, [scene, castShadow]);

  useEffect(() => () => {
    if (dialogue) useStore.getState().setPortSpeaker(person.id, null);
  }, [dialogue, person.id]);

  useEffect(() => {
    state.current.clip = 'Idle';
    actions.Idle.reset().play();
    mixer.update(0);
    state.current.near = false;
    return () => {
      pose.restore();
      mixer.stopAllAction();
      materials.forEach((material) => material.dispose());
    };
  }, [mixer, materials, actions, pose]);

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.1);
    const s = state.current;
    const position = group.current.position;
    // Trên máy yếu vẫn cho xem đủ nhân vật ở gần, bỏ cập nhật khung xương người ở xa.
    const { cameraMode, playerPosition, playerTeleport, timeOfDay, portSpeakers, setPortSpeaker,
      activeInteraction, vanGiaListOpen } = useStore.getState();
    const dx = playerPosition[0] - position.x;
    const dz = playerPosition[2] - position.z;
    const dist = Math.hypot(dx, dz);
    group.current.visible = castShadow || dist < 65;
    pose.restore();
    if (group.current.visible) mixer.update(dt);
    const play = (name) => {
      if (s.clip === name || !actions[name]) return;
      actions[s.clip]?.fadeOut(0.3);
      const action = actions[name].reset();
      if (s.clip) action.fadeIn(0.3);
      action.play();
      s.clip = name;
    };
    const { route } = person;
    fill.value = timeOfDay === 'night' ? 0.11 : timeOfDay === 'sunset' ? 0.25 : 0.41;
    const now = clock.elapsedTime;
    if (face && dist < 32) {
      const talking = activeInteraction?.id === person.id;
      if (talking && activeInteraction !== s.speech) s.beganSpeaking = now;
      s.speech = talking ? activeInteraction : null;
      face(dt,now,phaseOf(person.id),talking || !!s.near,talking ? now-s.beganSpeaking : -1,
        talking ? lipMotion(person.id) : 0);
    }
    if (!s.started) {
      s.started = true;
      s.waitUntil = now + .8 + phaseOf(person.id)*.3;
      s.nextBite = now + 3;
    }
    if (group.current.visible && dist < 36) {
      const beat = (now - s.spokeAt) / 1.7;
      const nod = s.line?.answer && !s.line.answer.gesture && beat < 1
        ? -.16*Math.sin(beat*Math.PI*2)**2*(1-beat*.5) : 0;
      const relative = angleDelta(group.current.rotation.y, Math.atan2(dx,dz));
      const attentive = cameraMode === 'fps' && dist > .45 && dist < person.radius+2 &&
        !playerTeleport && Math.abs(relative)<1.45 && !actions.Jig;
      pose.apply(now,dt,s.clip,relative,attentive,nod);
    }
    const current = actions[s.clip];
    const finished = current && current.time >= current.getClip().duration - .3;
    if (dialogue) {
      const line = activeInteraction?.id === person.id ? activeInteraction : null;
      if (!line && (dist <= person.radius || !person.speed)) {
        position.y = campusGroundAt(position.x, position.y, position.z) ?? position.y;
      }
      const registered = portSpeakers[person.id];
      const canTalk = cameraMode === 'fps' && !playerTeleport && !vanGiaListOpen &&
        (!activeInteraction || line);
      let near = canTalk && dist <= person.radius &&
        withinReach(playerPosition, [position.x, position.y, position.z], person.radius);
      // Không bắt chuyện xuyên qua vách ki-ốt hoặc dãy hàng ở bến.
      if (near && !line && dist > .8) {
        look.target.copy(position).y += 1.2;
        look.direction.set(dx / dist, 0, dz / dist);
        near = campusCameraDistance(look.target, look.direction, dist) >= dist;
      }
      if (near && (!registered || (!line && position.distanceToSquared(look.target.fromArray(registered.position)) > .0025))) {
        setPortSpeaker(person.id, portSpeaker(person, position));
      } else if (!near && registered) {
        setPortSpeaker(person.id, null);
      }
      beacon.current.visible = !activeInteraction && !near && dist < 24;
      beacon.current.position.y = person.height + .35 + .045 * Math.sin(now * 2.5);
      beacon.current.rotation.y = now * 1.4;
      beacon.current.scale.setScalar(.86);

      // Dừng để khách có thể bấm E. Sau khi chào tạm biệt, chỉ mời lại khi khách đã rời đi.
      if (near && !s.near) s.inviteUntil = now + 7;
      if (s.line && !line) {
        s.inviteUntil = 0;
        s.waitUntil = now;
        s.line = null;
        s.gestureAt = null;
        if (!person.speed) play('Idle');
      }
      if (near || dist > person.radius + .5 || playerTeleport || cameraMode !== 'fps') s.near = near;
      if (line || (near && (!person.speed || now < s.inviteUntil))) {
        s.pace = 0;
        const yaw = line?.facing ?? faceVisitor(playerPosition, [position.x, position.y, position.z], group.current.rotation.y);
        group.current.rotation.y += angleDelta(group.current.rotation.y, yaw) * (1 - Math.exp(-8 * dt));
        if (!line) {
          if (!person.speed && !s.offered) { play(person.clip); s.offered = true; }
          else if (person.speed || finished) play('Idle');
        } else {
          if (line !== s.line) {
            s.line = line;
            s.spokeAt = now;
            const gesture = !line.answer || line.answer.gesture;
            // Hạ tay trước khi phát lại cùng động tác để tránh đổi tư thế đột ngột.
            s.gestureAt = gesture ? now + (s.clip === person.clip ? .32 : 0) : null;
            if (!gesture || s.clip === person.clip) play('Idle');
          }
          if (s.gestureAt !== null && now >= s.gestureAt) {
            play(person.clip);
            s.gestureAt = null;
          } else if (finished) play('Idle');
        }
        return;
      }
      if (!s.near) s.offered = false;
      if (!person.speed) {
        play('Idle');
        group.current.rotation.y += angleDelta(group.current.rotation.y, person.facing) * (1 - Math.exp(-5 * dt));
        return;
      }
    }
    if (route.length === 1) {
      // Hai bán kính tránh chào lặp lại khi người chơi đi dọc ranh giới.
      const near = cameraMode === 'fps' && !playerTeleport &&
        Math.abs(playerPosition[1] - 1.4 - position.y) < 1.5 &&
        dist < person.radius + (s.near ? 3 : 1.5);
      if (near && !s.near) {
        play(actions.Listen ? 'Listen' : person.clip);
        s.nextBite = now + 5;
      } else if (actions.Jig && now >= (s.nextBite ?? 3)) {
        play('Jig');
        s.nextBite = now + 11 + Math.random() * 4;
      } else if (finished || (!near && !actions.Jig)) {
        play('Idle');
      }
      s.near = near;
      // Giữ nguyên hướng ghế và đường dây. Bác chỉ xoay cổ, vai trong clip Listen.
      if (!actions.Jig) {
        const yaw = !near ? person.facing : dist < .35 ? group.current.rotation.y : Math.atan2(dx, dz);
        group.current.rotation.y += angleDelta(group.current.rotation.y, yaw) * (1 - Math.exp(-5 * dt));
      }
    } else if (now < s.waitUntil) {
      if (s.photoYaw !== undefined) {
        const turn = angleDelta(group.current.rotation.y,s.photoYaw);
        group.current.rotation.y += turn*(1-Math.exp(-5*dt));
        if (s.aiming && Math.abs(turn)<.14) {
          play('Photo');
          s.aiming = false;
        }
      }
      if (finished) play('Idle');
    } else {
      s.photoYaw = undefined;
      const next = route[s.forward ? s.leg + 1 : s.leg - 1];
      const tx = next[0] - position.x;
      const tz = next[1] - position.z;
      const distance = Math.hypot(tx,tz);
      const turn = angleDelta(group.current.rotation.y,Math.atan2(tx,tz));
      const sameDeck = cameraMode === 'fps' && !playerTeleport && Math.abs(playerPosition[1]-1.4-position.y)<1.1;
      const along = sameDeck ? (dx*tx + dz*tz)/(distance||1) : -1;
      s.pace = walkPace(s.pace,dt,distance,turn,along,(dx*tz-dz*tx)/(distance||1));
      const step = person.speed * dt * s.pace;
      group.current.rotation.y += turn*(1-Math.exp(-6*dt));
      if (distance <= step) {
        position.x = next[0];
        position.z = next[1];
        s.leg += s.forward ? 1 : -1;
        const end = s.leg === route.length - 1 || s.leg === 0;
        if (end) s.forward = s.leg === 0;
        if (end || (actions.Photo && s.forward)) {
          s.pace = 0;
          s.waitUntil = clock.elapsedTime + person.pause;
          if (actions.Photo) {
            // Dừng ở đầu cầu, xoay người về phía biển trước khi nâng máy ảnh.
            s.photoYaw = s.leg === 0 ? .1 : -2.55;
            s.aiming = true;
            play('Idle');
          } else play(person.clip);
        }
      } else {
        position.x += (tx / distance) * step;
        position.z += (tz / distance) * step;
        play(s.pace < .12 ? 'Idle' : 'Walk');
        actions.Walk.setEffectiveTimeScale(Math.max(.24,s.pace));
      }
    }
    const ground = campusGroundAt(position.x, position.y, position.z);
    if (ground !== null) position.y = ground;
  });

  const [x, z] = person.route[0];
  return (
    <group ref={group} name={'Port_' + person.id}
      position={[x, person.ground ?? 0, z]} rotation-y={person.facing ?? 0}>
      <primitive object={scene} />
      {dialogue && <mesh ref={beacon} visible={false}>
        <octahedronGeometry args={[.105]} />
        <meshBasicMaterial color="#54e5c1" />
      </mesh>}
    </group>
  );
}

function PersonFromModel({ person, castShadow }) {
  const { scene, animations } = useGLTF(MODEL_URLS[person.model]);
  return <Person person={person} source={scene} animations={animations} castShadow={castShadow} />;
}

function People({ lowQuality }) {
  return PORT_PEOPLE.map((person) => <PersonFromModel key={person.id} person={person} castShadow={!lowQuality} />);
}

export function VanGiaLife() {
  const lowQuality = useStore((state) => state.quality === 'low');
  return (
    <>
      <Harbor />
      <PortAudio/>
      {!lowQuality && <Gulls />}
      <People lowQuality={lowQuality} />
      <Crowd/>
    </>
  );
}
