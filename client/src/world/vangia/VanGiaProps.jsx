import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_URLS } from '../models';
import { Palms } from './PortDetails';
import { campusCollisionReady, campusGroundAt } from '../campusCollision';
import { useStore } from '../../store/useStore';

// Đợt thử mô hình 3DLabTools ở Cảng Vạn Gia (giấy phép và nguồn: docs/THIRD_PARTY_ASSETS.md).
// Bản web giảm tải bằng assets/props/build_3dlabtools_pilot.py rồi nén bằng `npm run models:compress`.
// Tọa độ [x, z] trong cảnh (mét): x hướng Đông, z hướng Nam, mặt bến ở y = 0.

// Cây: [x, z, tỉ lệ]. Đặt ngoài lối đi chính, nên không tính va chạm (vẽ hàng loạt, một lệnh vẽ mỗi loại).
const PLANTS = {
  // Chuối sau ki-ốt nước và hai bên nhà ga
  cayChuoi: [[-31, 33, 1], [-36, 35, 0.9], [-38.5, 30, 1.08], [37, 32, 0.95], [40, 36.5, 1.05]],
  // Bụi tre ở góc Tây quảng trường
  cayTre: [[-40, 20, 1], [-42.5, 22.5, 0.9], [-40.5, 24.5, 1.1], [-44.5, 19.5, 0.85], [-43, 26, 1]],
};

// Số giả ngẫu nhiên ổn định theo vị trí, để mỗi cây quay một hướng khác nhau.
const yawOf = (x, z) => ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * Math.PI * 2;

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

// Tán cây và hoa trong bốn bồn của nhà ga. Các cụm lá dùng chung một lưới.
function Planters({low}) {
  const ref = useRef();
  const count = low ? 100 : 320;
  React.useLayoutEffect(()=>{
    const part = new THREE.Object3D();
    const tint = new THREE.Color();
    let seed = 279;
    const rng = () => (seed = seed*16807%2147483647)/2147483647;
    let n = 0;
    for (const x of [-26,-8,22,42]) {
      for (let i=0;i<count;i++) {
        const a = i*2.39996, height = rng()*1.43-.43;
        const width = Math.sqrt(1-height*height);
        const radius = 1.36 + rng()*.21;
        part.position.set(x+Math.sin(a)*width*radius,1.45+height*radius,20+Math.cos(a)*width*radius);
        part.rotation.set(rng(),a,rng());
        const flower = i%9===0;
        const r = flower ? .093 : (low ? .44 : .32)*(.62+rng()*.67);
        part.scale.set(r,.79*r,r*1.23);
        part.updateMatrix();
        ref.current.setMatrixAt(n,part.matrix);
        tint.set(flower ? (i%2 ? '#ee7381' : '#ffd375') : '#4b7436');
        tint.offsetHSL((rng()-.5)*.042,0,.11*height+(rng()-.5)*.09);
        ref.current.setColorAt(n++,tint);
      }
    }
    ref.current.computeBoundingSphere();
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  },[count,low]);
  return <instancedMesh ref={ref} args={[undefined,undefined,count*4]} receiveShadow castShadow={!low}>
    <icosahedronGeometry args={[1,0]}/>
    <meshStandardMaterial roughness={.94}/>
  </instancedMesh>;
}

export function VanGiaPlants() {
  const lowQuality = useStore((state) => state.quality === 'low');
  return <><Palms low={lowQuality}/><Planters low={lowQuality}/>{Object.entries(PLANTS).map(([key, spots]) => (
    <PlantInstances key={key} url={MODEL_URLS[key]} spots={spots} castShadow={!lowQuality} />
  ))}</>;
}
