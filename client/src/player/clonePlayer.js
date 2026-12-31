import { Float32BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const hands = new WeakMap();

// Minh's rig ends at the wrists. Bend the four fingers in an arc from
// the knuckles, leaving the thumb, palm, watch and wrist in their bind pose.
// The GLB stores quantized vertices, so work in metres then convert back.
function relaxedHands(mesh) {
  const { geometry, skeleton } = mesh;
  if (hands.has(geometry)) return hands.get(geometry);
  const { position, skinIndex } = geometry.attributes;
  const offsets = new Float32Array(position.count * 3);
  const point = new Vector3();
  for (const sign of [-1,1]) {
    const index = skeleton.bones.findIndex(b => b.name === (sign<0 ? 'RightHand' : 'LeftHand'));
    const joint = skeleton.bones[index];
    const bind = new Matrix4().multiplyMatrices(joint.matrixWorld, skeleton.boneInverses[index]);
    const inverse = bind.clone().invert();
    const wrist = joint.getWorldPosition(new Vector3());
    const along = new Vector3(.42*sign,-.91,0).normalize();
    const inward = new Vector3(-.91*sign,-.42,0).normalize();
    const knuckle = sign<0 ? .096 : .11;
    for (let i=0; i<position.count; i++) {
      if (skinIndex.getX(i) !== index) continue;
      point.fromBufferAttribute(position,i).applyMatrix4(bind).sub(wrist);
      // The little finger starts closer to the wrist. The thumb is on
      // the palm side of the grip, not on the same arc as the fingers.
      const depth = point.dot(inward) + .006;
      const length = point.dot(along) - knuckle + .012 * MathUtils.smoothstep(-point.z,0,.036);
      if (length<=0 || depth>.026) continue;
      const radius = .046;
      point.z = MathUtils.lerp(point.z,.018,.17*MathUtils.smoothstep(length,0,.09));
      const angle = length / radius;
      point.addScaledVector(along, (radius-depth)*Math.sin(angle)-length)
        .addScaledVector(inward, (radius-depth)*(1-Math.cos(angle)))
        .add(wrist).applyMatrix4(inverse);
      offsets[3*i] = point.x-position.getX(i);
      offsets[3*i+1] = point.y-position.getY(i);
      offsets[3*i+2] = point.z-position.getZ(i);
    }
  }
  const result = geometry.clone();
  result.morphTargetsRelative = true;
  result.morphAttributes.position = [new Float32BufferAttribute(offsets,3)];
  hands.set(geometry,result);
  return result;
}

export function clonePlayer(source) {
  const body = clone(source);
  const mesh = body.getObjectByName('Minh');
  if (mesh?.isSkinnedMesh) {
    body.updateMatrixWorld(true);
    mesh.geometry = relaxedHands(mesh);
    mesh.updateMorphTargets();
  }
  return body;
}
