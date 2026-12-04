import React, { useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import { MODEL_URLS } from '../models';
import { buildCampusCollision } from '../campusCollision';
import { useStore } from '../../store/useStore';
import { VAN_GIA_BOUNDS, VAN_GIA_OFFSET, VAN_GIA_PASS_THROUGH } from './layout';
import { attachVanGiaCart } from './VanGiaProps';

// Mặt nước, đáy biển, đồi, mặt bến, mặt đường, gạch lát, vạch sơn và đèn không cần đổ bóng (chỉ nhận bóng).
const NO_SHADOW_CAST = /^MAT_(Nuoc_bien|Day_bien|Co_doi|Be_tong$|Gach_lat|Mat_duong|Vach_|Den_sang)/;

export function VanGiaModel() {
  const { scene } = useGLTF(MODEL_URLS.vanGia);
  const { scene: cart } = useGLTF(MODEL_URLS.xeDayHang);
  const night = useStore((state) => state.timeOfDay === 'night');

  useEffect(() => {
    scene.position.copy(VAN_GIA_OFFSET);
    // Xe đẩy bán hàng (3DLabTools) gắn vào cảnh trước khi dựng lưới va chạm, để không đi xuyên qua xe.
    attachVanGiaCart(scene, cart);
    scene.traverse((child) => {
      if (!child.isMesh) return;
      const name = child.material?.name || '';
      child.castShadow = !NO_SHADOW_CAST.test(name);
      child.receiveShadow = !/^MAT_(Nuoc_bien|Day_bien)/.test(name);
    });
    return buildCampusCollision(scene, { walkBounds: VAN_GIA_BOUNDS, passThrough: VAN_GIA_PASS_THROUGH });
  }, [scene, cart]);

  // Đèn đường sáng rõ hơn vào ban đêm.
  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && child.material?.name === 'MAT_Den_sang') child.material.emissiveIntensity = night ? 4 : 0.6;
    });
  }, [scene, night]);

  return <primitive object={scene} />;
}
