import { Mesh } from 'three';
import { buildCampusCollision } from '../campusCollision.js';
import { VAN_GIA_BOUNDS, VAN_GIA_PASS_THROUGH } from './layout.js';
import { detailBuilder, PALMS } from './detailGeometry.js';
import { hallBounds, openFront, ENTRIES } from './hall.js';
import { PARK } from './trip.js';

// Chỉ đưa thân cây và khung sảnh vào lưới dò va chạm, không dùng lá và các lam mảnh.
export function buildPortCollision(scene) {
  const {box, rod, finish}=detailBuilder();
  for (const [x,z,h] of PALMS) {
    rod([x,0,z],[x,h*5,z],.21*h,'white',.14*h,8);
  }
  hallBounds(box);
  box(PARK[0],1,PARK[2],1.53,2,3.4,'white');
  for (const x of ENTRIES) {
    box(x,3.35,25.23,7.96,.27,5.08,'white');
  }
  for(const x of [-18,26]) box(x,4.36,27.06,4,8.36,.85,'white');
  const mesh = new Mesh(finish());
  const restore=openFront(scene);
  mesh.position.copy(scene.position).negate();
  scene.add(mesh);
  try {
    const release=buildCampusCollision(scene, {walkBounds:VAN_GIA_BOUNDS, passThrough:VAN_GIA_PASS_THROUGH});
    return ()=>{release();restore();};
  } catch (error) {
    restore();
    throw error;
  } finally {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
