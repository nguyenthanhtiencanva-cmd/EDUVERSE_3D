import { MathUtils, Quaternion, Vector3 } from 'three';
import { seaHeight } from './atmosphere.js';

// Hãm bước ở chỗ quay lại và chờ khi có người đứng ngay trên đường đi.
export function walkPace(previous, dt, remaining, turn, along, across) {
  if (along > 0 && along < .9 && Math.abs(across) < .69) return 0;
  const pace = Math.min(1, Math.sqrt(remaining * 2.6)) * Math.max(0, Math.cos(turn));
  return MathUtils.damp(previous,pace,9,dt);
}

export function clearsSpeakers(position, x, z, speakers) {
  for (const id in speakers) {
    const [px,py,pz] = speakers[id].position;
    if (Math.abs(position.y-py) > 1.1) continue;
    const next = (x-px)**2 + (z-pz)**2;
    if (next < .63**2 && next < (position.x-px)**2+(position.z-pz)**2) return false;
  }
  return true;
}

// Hoàn lại tư thế trước khi mixer đọc khung kế tiếp, kể cả khi clip không có keyframe mới.
export function createPortPose(scene, phase, waterOffset = seaHeight) {
  const head = scene.getObjectByName('Head');
  const cork = scene.getObjectByName('Float');
  const base = new Quaternion(), rotation = new Quaternion();
  const anchor = new Vector3(), point = new Vector3(), axis = new Vector3();
  let applied = false, gaze = 0;
  return {
    restore() {
      if (!applied) return;
      if (head) head.quaternion.copy(base);
      if (cork) cork.position.copy(anchor);
      applied = false;
    },
    apply(time,dt,clip,relative,attentive,nod) {
      applied = true;
      if (cork) {
        anchor.copy(cork.position);
        cork.getWorldPosition(point);
        // Cộng sóng vào nhịp cắn câu có sẵn. Đầu dây dùng cùng xương với phao.
        point.y += waterOffset(point.x,point.z,time);
        cork.position.copy(cork.parent.worldToLocal(point));
      }
      if (!head) return;
      base.copy(head.quaternion);
      const rest = clip === 'Idle' || clip === 'Walk';
      const glance = Math.sin(.76*time+phase)*(.08+.08*Math.sin(1.43*time+phase));
      const tracking = MathUtils.clamp(relative,-.49,.49);
      const target = !rest ? 0 : attentive ? tracking : glance;
      gaze = MathUtils.damp(gaze,target,attentive ? 14 : 5,dt);
      head.parent.getWorldQuaternion(rotation).invert();
      axis.set(0,1,0).applyQuaternion(rotation);
      head.quaternion.premultiply(rotation.setFromAxisAngle(axis,gaze));
      if (nod) head.rotateX(nod);
    },
  };
}
