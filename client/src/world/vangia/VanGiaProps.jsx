import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_URLS } from '../models';
import { campusCollisionReady, campusGroundAt } from '../campusCollision';
import { useStore } from '../../store/useStore';

// Đợt thử mô hình 3DLabTools ở Cảng Vạn Gia (giấy phép và nguồn: docs/THIRD_PARTY_ASSETS.md).
// Bản web giảm tải bằng assets/props/build_3dlabtools_pilot.py rồi nén bằng `npm run models:compress`.
// Tọa độ [x, z] trong cảnh (mét): x hướng Đông, z hướng Nam, mặt bến ở y = 0.

// Xe đẩy bán nước dừa trên quảng trường bến khách, mặt quầy quay về phía Đông (lối từ cầu dẫn vào nhà ga).
// Xe được gắn vào cảnh cảng (VanGiaModel) trước khi dựng lưới va chạm, nên người chơi không đi xuyên qua.
export const VAN_GIA_CART = { position: [-16, 0.05, 9], yaw: Math.PI / 2 };

// Cây: [x, z, tỉ lệ]. Đặt ngoài lối đi chính, nên không tính va chạm (vẽ hàng loạt, một lệnh vẽ mỗi loại).
const PLANTS = {
  // Chuối sau ki-ốt nước và hai bên nhà ga
  cayChuoi: [[-31, 33, 1], [-36, 35, 0.9], [-38.5, 30, 1.08], [37, 32, 0.95], [40, 36.5, 1.05]],
  // Bụi tre ở góc Tây quảng trường
  cayTre: [[-40, 20, 1], [-42.5, 22.5, 0.9], [-40.5, 24.5, 1.1], [-44.5, 19.5, 0.85], [-43, 26, 1]],
};

// Số giả ngẫu nhiên ổn định theo vị trí, để mỗi cây quay một hướng khác nhau.
const yawOf = (x, z) => ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * Math.PI * 2;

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

function PlantInstances({ url, spots, castShadow }) {
  const { scene } = useGLTF(url);
  const mesh = useRef();
  const placed = useRef(false);
  // Lưới đã lượng tử hóa (meshopt): tỉ lệ và độ dời để giải lượng tử nằm ở node, nên giữ lại ma trận của node.
  const { source, nodeMatrix } = useMemo(() => {
    let found = null;
    scene.updateMatrixWorld(true);
    scene.traverse((child) => {
      if (!found && child.isMesh) found = child;
    });
    return { source: found, nodeMatrix: found ? found.matrixWorld.clone() : new THREE.Matrix4() };
  }, [scene]);

  // Đặt cây khi lưới va chạm của cảng đã dựng, để dò đúng độ cao mặt đất dưới từng gốc.
  useFrame(() => {
    if (placed.current || !mesh.current || !campusCollisionReady()) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, z, size], index) => {
      const ground = campusGroundAt(x, 30, z) ?? 0;
      position.set(x, ground, z);
      rotation.setFromAxisAngle(up, yawOf(x, z));
      scale.setScalar(size);
      mesh.current.setMatrixAt(index, matrix.compose(position, rotation, scale).multiply(nodeMatrix));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
    mesh.current.visible = true;
    placed.current = true;
  });

  if (!source) return null;
  return (
    <instancedMesh
      ref={mesh}
      args={[source.geometry, source.material, spots.length]}
      castShadow={castShadow}
      receiveShadow
      visible={false}
    />
  );
}

export function VanGiaPlants() {
  const lowQuality = useStore((state) => state.quality === 'low');
  return Object.entries(PLANTS).map(([key, spots]) => (
    <PlantInstances key={key} url={MODEL_URLS[key]} spots={spots} castShadow={!lowQuality} />
  ));
}
