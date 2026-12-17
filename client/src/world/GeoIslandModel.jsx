import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { GEO_EXTENT, VERTICAL_EXAGGERATION, lonLatToWorld } from './geo';
import { MODEL_URLS } from './models';
import { GEO_TERRAIN_NAME, groundAt } from './geoCamera';
import { GeoClouds, Landmark, LANDMARK_HEIGHT } from './GeoLandmarks';
import { ISLAND_POI_LIST } from '../education/poiData';
import PLACES from '../education/island-places.json';
import { GeoPin } from '../ui/GeoPin';
import { GeoRoads } from './GeoRoads';
import { GeoTrees } from './GeoTrees';
import { GeoHouses } from './GeoHouses';
import surfaceUrl from '../assets/terrain/vinh-thuc-2026.webp?url';
import surfaceGrid from '../education/island-shore-2026.json';
import satelliteUrl from '../assets/terrain/vinh-thuc-satellite.jpg?url';
import { layoutLabels, pinLabelWidths, textWidth } from './labelLayout';

const SEA_STYLE_URL = '/terrain/vinh-thuc-style.png';

// Tọa độ địa danh nằm trong island-places.json. Trường `confidence` cho biết độ tin cậy:
// confirmed (đã xác nhận), osm (có tên trên OpenStreetMap), osm-unnamed (đối tượng OSM chưa đặt tên),
// estimated (quy đổi từ sa bàn cũ, chờ thầy cô đối chiếu thực địa).
const BACKGROUND_LABELS = [
  { name: 'Đảo Vĩnh Thực', longitude: 107.955, latitude: 21.392, large: true },
  { name: 'Trà Cổ', longitude: 107.995, latitude: 21.452 },
  // Đầu tuyến phà phía đất liền theo OpenStreetMap; thầy xác nhận đây là bến Mũi Ngọc.
  { name: 'Bến Mũi Ngọc', longitude: 107.96556, latitude: 21.43522 },
  { name: 'Đảo Cái Chiên', longitude: 107.79, latitude: 21.335 },
  { name: 'Vịnh Bắc Bộ', longitude: 108.03, latitude: 21.32, sea: true },
];

const SECONDARY_PIN_RANGE = 130;
const FAR_SEA_COLOR = '#bfe3ea';
const FAR_SEA_LINEAR = new THREE.Color(FAR_SEA_COLOR);

// Hòa mép ảnh biển vào màu biển xa, để không còn đường thẳng ở rìa vùng dữ liệu.
function fadeSeaEdges(shader) {
  shader.uniforms.farSeaColor = { value: FAR_SEA_LINEAR };
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 farSeaColor;')
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float geoEdge = min(min(vMapUv.x, 1.0 - vMapUv.x), min(vMapUv.y, 1.0 - vMapUv.y));
      diffuseColor.rgb = mix(farSeaColor, diffuseColor.rgb, smoothstep(0.0, 0.12, geoEdge));`,
    );
}
const scratch = new THREE.Vector3();

const [WEST_X, NORTH_Z] = lonLatToWorld(GEO_EXTENT.west, GEO_EXTENT.north);
const [EAST_X, SOUTH_Z] = lonLatToWorld(GEO_EXTENT.east, GEO_EXTENT.south);
const SEA_SIZE = [EAST_X - WEST_X, SOUTH_Z - NORTH_Z];
const SEA_CENTER = [(WEST_X + EAST_X) / 2, (NORTH_Z + SOUTH_Z) / 2];

export function GeoIslandModel() {
  const { scene } = useGLTF(MODEL_URLS.terrain);
  const [satellite, seaStyle, surface] = useTexture([satelliteUrl, SEA_STYLE_URL, surfaceUrl]);
  const setActivePOI = useStore((state) => state.setActivePOI);
  const activePOI = useStore((state) => state.activePOI);
  const quality = useStore((state) => state.quality);
  const [nearby, setNearby] = useState('');
  const timer = useRef(0);
  const [layout, setLayout] = useState({});
  const layoutKey = useRef('');

  const terrain = useMemo(() => {
    const mesh = scene.getObjectByProperty('isMesh', true);
    mesh.geometry.computeVertexNormals();
    satellite.flipY = false; // UV của địa hình theo quy ước glTF: v = 0 ở mép Bắc
    satellite.colorSpace = THREE.SRGBColorSpace;
    satellite.anisotropy = 8;
    surface.flipY = false;
    surface.colorSpace = THREE.SRGBColorSpace;
    surface.anisotropy = 8;
    const { west, north, south, east } = surfaceGrid;
    const dx = GEO_EXTENT.east - GEO_EXTENT.west, dy = GEO_EXTENT.north - GEO_EXTENT.south;
    const windowUV = new THREE.Vector4((west-GEO_EXTENT.west)/dx, (GEO_EXTENT.north-north)/dy,
      (east-west)/dx, (north-south)/dy);
    // Ảnh Sentinel-2 khá tối; nhân màu lên để đảo sáng và tươi như bản đồ minh họa.
    mesh.material = new THREE.MeshStandardMaterial({ map: satellite, color: new THREE.Color(1.9, 2.0, 1.7), roughness: 1 });
    // Tăng độ tươi và nâng vùng tối, cho rừng xanh và bãi cát rõ như bản đồ minh họa.
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.observation = { value: surface };
      shader.uniforms.windowUV = { value: windowUV };
      shader.fragmentShader = 'uniform sampler2D observation; uniform vec4 windowUV;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 gridUV = (vMapUv - windowUV.xy) / windowUV.zw;
        vec2 margin = min(gridUV, 1.0 - gridUV);
        vec4 recent = texture2D(observation, gridUV);
        float weight = smoothstep(0.0, .016, min(margin.x, margin.y));
        if (recent.a < .5 && weight > .5) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, recent.rgb * 1.45, weight * recent.a);
        float geoLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(vec3(geoLuma), diffuseColor.rgb, 1.5);
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.85));`,
      );
    };
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.name = GEO_TERRAIN_NAME; // Bộ điều khiển camera tìm địa hình theo tên này
    return mesh;
  }, [scene, satellite, surface]);

  useEffect(() => {
    seaStyle.colorSpace = THREE.SRGBColorSpace;
    seaStyle.needsUpdate = true;
  }, [seaStyle]);

  // Độ cao của ghim lấy từ chính địa hình.
  const places = useMemo(() => {
    scene.scale.set(1, VERTICAL_EXAGGERATION, 1);
    scene.updateMatrixWorld(true);
    return PLACES.map((place) => {
      const [x, z] = lonLatToWorld(place.longitude, place.latitude);
      const ground = groundAt(terrain, x, z);
      // Hướng ra biển: phía có mặt đất thấp nhất cách địa danh 250 m.
      let seaward = 0;
      let lowest = Infinity;
      for (let step = 0; step < 8; step++) {
        const angle = (step / 8) * Math.PI * 2;
        const height = groundAt(terrain, x + Math.sin(angle) * 2.5, z + Math.cos(angle) * 2.5);
        if (height < lowest) {
          lowest = height;
          seaward = angle;
        }
      }
      return {
        ...place,
        seaward,
        base: [x, ground, z],
        // Mũi ghim chạm ngay trên nóc công trình thu nhỏ.
        position: [x, ground + (LANDMARK_HEIGHT[place.kind] || 0) + 0.15, z],
      };
    });
  }, [scene, terrain]);

  // Nhãn nền (tên đảo, bến, vịnh) ở tọa độ cảnh, cùng kích thước chữ để xếp chỗ.
  const backgroundLabels = useMemo(
    () =>
      BACKGROUND_LABELS.map((label) => {
        const [x, z] = lonLatToWorld(label.longitude, label.latitude);
        const size = label.large ? 16 : 12;
        return {
          ...label,
          position: [x, label.sea ? 0.1 : 2, z],
          width: textWidth(label.name, `italic 600 ${size}px`) * (label.sea ? 1.25 : 1),
          height: size + 6,
        };
      }),
    [],
  );

  // Bề rộng nhãn của từng địa danh ở hai cỡ, đo một lần.
  const labelWidths = useMemo(
    () =>
      Object.fromEntries(
        places.map((place) => [
          place.poiId,
          { full: pinLabelWidths(place.name), short: place.shortName ? pinLabelWidths(place.shortName) : undefined },
        ]),
      ),
    [places],
  );

  // Cứ 0,15 giây: địa danh phụ chỉ hiện khi camera đủ gần, và xếp lại nhãn theo góc nhìn hiện tại
  // để nhãn không đè lên nhau hay lên ghim khác, xoay bản đồ hướng nào cũng đọc được.
  useFrame(({ camera, size }, delta) => {
    timer.current += delta;
    if (timer.current < 0.15) return;
    timer.current = 0;
    const shown = places.filter(
      (place) => place.priority === 1 || activePOI?.id === place.poiId || camera.position.distanceTo(scratch.set(...place.position)) < SECONDARY_PIN_RANGE,
    );
    const visible = shown.map((place) => place.poiId).join(',');
    if (visible !== nearby) setNearby(visible);

    const toScreen = (position) => {
      scratch.set(...position).project(camera);
      if (scratch.z > 1) return null; // Sau lưng camera
      return [((scratch.x + 1) / 2) * size.width, ((1 - scratch.y) / 2) * size.height];
    };
    const pins = [];
    for (const place of shown) {
      if (place.priority !== 1) continue; // Địa danh phụ chỉ có nhãn, không có ghim giọt nước
      const point = toScreen(place.position);
      if (!point) continue;
      pins.push({
        id: place.poiId,
        x: point[0],
        y: point[1],
        widths: labelWidths[place.poiId].full,
        shortWidths: labelWidths[place.poiId].short,
        preferred: place.labelSide,
        // Điểm đang chọn xếp trước, rồi tới điểm gần camera.
        rank: activePOI?.id === place.poiId ? -1 : camera.position.distanceTo(scratch.set(...place.position)),
      });
    }
    const extras = [];
    for (const label of backgroundLabels) {
      const point = toScreen(label.position);
      if (!point) continue;
      extras.push({
        id: `bg:${label.name}`,
        box: { l: point[0] - label.width / 2, t: point[1] - label.height / 2, r: point[0] + label.width / 2, b: point[1] + label.height / 2 },
      });
    }
    const next = layoutLabels(pins, extras, size.width, size.height);
    const key = JSON.stringify(next);
    if (key !== layoutKey.current) {
      layoutKey.current = key;
      setLayout(next);
    }
  });
  const visibleIds = nearby.split(',');

  return (
    <group name="VinhThuc_GeoIsland">
      <primitive object={scene} />

      {places.map((place) => (
        <group key={place.poiId} position={place.base}>
          <Landmark kind={place.kind} seaward={place.seaward} />
        </group>
      ))}
      <GeoRoads />
      <GeoTrees />
      <GeoHouses />
      {quality !== 'low' && <GeoClouds />}

      {/* Mặt biển tô màu theo khoảng cách tới bờ, nằm ngay trên mực nước 0 m */}
      <mesh rotation-x={-Math.PI / 2} position={[SEA_CENTER[0], 0.02, SEA_CENTER[1]]}>
        <planeGeometry args={SEA_SIZE} />
        <meshBasicMaterial map={seaStyle} toneMapped={false} onBeforeCompile={fadeSeaEdges} />
      </mesh>
      {/* Biển xa ngoài phạm vi dữ liệu */}
      <mesh rotation-x={-Math.PI / 2} position={[SEA_CENTER[0], -1.5, SEA_CENTER[1]]}>
        <planeGeometry args={[6000, 6000]} />
        <meshBasicMaterial color={FAR_SEA_COLOR} toneMapped={false} />
      </mesh>

      {places.filter((place) => visibleIds.includes(place.poiId) || activePOI?.id === place.poiId).map((place) => (
        <Html key={place.poiId} position={place.position} zIndexRange={place.priority === 1 ? [15, 11] : [10, 6]}>
          <GeoPin
            place={place}
            side={layout[place.poiId]?.side}
            offset={layout[place.poiId]?.dx || 0}
            short={layout[place.poiId]?.short}
            compact={layout[place.poiId]?.size === 'compact'}
            callout={layout[place.poiId]?.side === 'callout' ? layout[place.poiId] : null}
            active={activePOI?.id === place.poiId}
            onSelect={() => setActivePOI(ISLAND_POI_LIST.find((poi) => poi.id === place.poiId) || null)}
          />
        </Html>
      ))}
      {backgroundLabels.map((label) => (
        <Html key={label.name} position={label.position} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span
            className={`whitespace-nowrap font-semibold italic transition-opacity duration-300 ${label.large ? 'text-base' : 'text-xs'} ${label.sea ? 'tracking-[0.2em] text-white/80' : 'text-white'}`}
            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.75)', opacity: layout[`bg:${label.name}`] === 'hidden' ? 0 : 1 }}
          >
            {label.name}
          </span>
        </Html>
      ))}
    </group>
  );
}
