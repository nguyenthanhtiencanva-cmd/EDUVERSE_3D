import { create } from 'zustand';
import { LIGHTHOUSE_WORLD, stairEntryAt } from '../world/lighthouse/layout.js';
import { nearbyLighthouseStop, readTourProgress, saveTourProgress } from '../world/lighthouse/tour.js';
import { VAN_GIA_SPAWN, nearbyVanGiaStop } from '../world/vangia/layout.js';
import { arrivals, opened } from '../world/vangia/tour.js';
import { faceVisitor } from '../world/vangia/conversations.js';
import { INITIAL_TRIP, tripStep } from '../world/vangia/trip.js';
import { findNearbyInteraction, readCampusProgress, saveCampusProgress } from '../player/interactions.js';

const QUALITY_LEVELS = ['low', 'medium', 'high'];
const QUALITY_KEY = 'eduverse-quality';
const NEUTRAL_JOYSTICK = { moveX: 0, moveY: 0, isJumping: false, isRunning: false };

function readSavedQuality() {
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    return QUALITY_LEVELS.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

function guessQuality() {
  try {
    return window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
  } catch {
    return 'high';
  }
}

const savedQuality = readSavedQuality();

// Nhân vật du khách người chơi chọn (nam/nữ); lưu trong trình duyệt. ?avatar=nu|nam để xem nhanh.
const AVATAR_KEY = 'eduverse-avatar';
function readAvatarGender() {
  try {
    const param = new URLSearchParams(window.location.search).get('avatar');
    if (param === 'nu' || param === 'female') return 'female';
    if (param === 'nam' || param === 'male') return 'male';
    return JSON.parse(localStorage.getItem(AVATAR_KEY) || '{}').gender === 'female' ? 'female' : 'male';
  } catch {
    return 'male';
  }
}

export const useStore = create((set) => ({
  avatarGender: readAvatarGender(),
  setAvatarGender: (avatarGender) => {
    try {
      localStorage.setItem(AVATAR_KEY, JSON.stringify({ gender: avatarGender }));
    } catch {
      // Không lưu được thì vẫn áp dụng cho phiên này.
    }
    set({ avatarGender });
  },
  // Mức chất lượng hình ảnh: 'low' | 'medium' | 'high'.
  // Khi người dùng chưa tự chọn (qualityAuto), ứng dụng tự hạ mức nếu máy chạy chậm.
  quality: savedQuality || guessQuality(),
  qualityAuto: !savedQuality,
  setQuality: (quality) => {
    try {
      localStorage.setItem(QUALITY_KEY, quality);
    } catch {
      // Không lưu được thì vẫn áp dụng cho phiên này.
    }
    set({ quality, qualityAuto: false });
  },
  lowerQuality: () =>
    set((state) => {
      const index = QUALITY_LEVELS.indexOf(state.quality);
      return state.qualityAuto && index > 0 ? { quality: QUALITY_LEVELS[index - 1] } : {};
    }),

  worldScope: 'island',
  trip: INITIAL_TRIP,
  travel: event => set(state=>tripStep(state,event)),
  campusTour: false,
  lighthouseLevel: 'ground', // 'ground' | 'spiral' | 'balcony'
  spiralProgress: 0, // 0.0 (chân tháp) -> 1.0 (ban công đỉnh tháp 15m)
  spiralDirection: 1,
  visitedHotspots: readTourProgress(),
  vanGiaVisited: arrivals.read(),
  vanGiaOpened: opened.read(),
  vanGiaLastStop: null,
  vanGiaTarget: null,
  vanGiaYaw: VAN_GIA_SPAWN.yaw,
  portWeather: 'auto',
  portShoulder: 1,
  switchPortShoulder: () => set(state => ({ portShoulder: -state.portShoulder })),
  vanGiaListOpen: false,
  portSpeakers: {},
  setPortSpeaker: (id, item) => set((state) => {
    if (!item && !state.portSpeakers[id]) return state;
    const portSpeakers = { ...state.portSpeakers };
    if (item) portSpeakers[id] = item;
    else delete portSpeakers[id];
    return { portSpeakers };
  }),
  replyToSpeaker: (index) => set(({ activeInteraction: item }) => {
    const answer = item?.dialogue?.choices[index];
    if (!answer) return {};
    return { activeInteraction: { ...item, answer } };
  }),
  setVanGiaListOpen: (vanGiaListOpen) => set({ vanGiaListOpen, joystickInput: NEUTRAL_JOYSTICK }),
  selectVanGiaTarget: (vanGiaTarget) => set({ vanGiaTarget, vanGiaListOpen: false }),
  campusVisited: readCampusProgress(),
  viewPerspective: 'third', // 'third' | 'first'
  activeInteraction: null,
  playerTeleport: null,

  setViewPerspective: (viewPerspective) => set({ viewPerspective }),
  toggleViewPerspective: () =>
    set((state) => ({ viewPerspective: state.viewPerspective === 'first' ? 'third' : 'first' })),

  openInteraction: (item) =>
    set((state) => {
      if (!item) return {};
      const patch = { activeInteraction: item, joystickInput: NEUTRAL_JOYSTICK };
      if (item.dialogue) {
        patch.activeInteraction = { ...item, facing: faceVisitor(state.playerPosition, item.position, item.facing) };
      }
      if (item.stopId) {
        if (item.scope === 'lighthouse' && !state.visitedHotspots.includes(item.stopId)) {
          const visitedHotspots = [...state.visitedHotspots, item.stopId];
          saveTourProgress(visitedHotspots);
          patch.visitedHotspots = visitedHotspots;
        } else if (item.scope === 'vangia') {
          patch.vanGiaVisited = arrivals.add(state.vanGiaVisited, item.stopId);
          patch.vanGiaOpened = opened.add(state.vanGiaOpened, item.id);
          if (state.vanGiaTarget === item.id) patch.vanGiaTarget = null;
        } else if (item.scope === 'campus' && !state.campusVisited.includes(item.stopId)) {
          const campusVisited = [...state.campusVisited, item.stopId];
          saveCampusProgress(campusVisited);
          patch.campusVisited = campusVisited;
        }
      }
      return patch;
    }),

  closeInteraction: () => set({ activeInteraction: null }),

  triggerInteraction: () => {
    const state = useStore.getState();
    if (state.vanGiaListOpen) return;
    if (state.activeInteraction) {
      state.closeInteraction();
      return;
    }
    const nearby = findNearbyInteraction(state);
    if (!nearby) return;
    if (nearby.kind === 'stairs') {
      state.enterLighthouseStairs();
      return;
    }
    state.openInteraction(nearby);
  },

  setWorldScope: (scope) =>
    set(state=>({
      trip: ['driving','sailing'].includes(state.trip.phase) ? {...state.trip,phase:'garage'} : state.trip,
      worldScope: scope,
      portSpeakers: {},
      vanGiaListOpen: false,
      vanGiaLastStop: null,
      vanGiaTarget: null,
      vanGiaYaw: VAN_GIA_SPAWN.yaw,
      campusTour: false,
      lighthouseLevel: 'ground',
      spiralProgress: 0,
      spiralDirection: 1,
      cameraMode: scope === 'island' ? 'orbit' : 'fps',
      viewPerspective: 'third',
      activeView:
        scope === 'island'
          ? 'island_overview'
          : scope === 'lighthouse'
          ? 'lh_overview'
          : scope === 'vangia'
          ? 'vg_overview'
          : 'aerial',
      activePOI: null,
      activeInteraction: null,
      // Đặt sẵn vị trí người chơi ở điểm xuất hiện, để thẻ tham quan & tương tác E không đọc vị trí cũ trong lúc tải.
      ...(scope === 'vangia'
        ? { playerPosition: [VAN_GIA_SPAWN.position[0], VAN_GIA_SPAWN.position[1] + 1.4, VAN_GIA_SPAWN.position[2]] }
        : scope === 'lighthouse'
        ? { playerPosition: [LIGHTHOUSE_WORLD.spawn.position[0], LIGHTHOUSE_WORLD.spawn.position[1] + 1.4, LIGHTHOUSE_WORLD.spawn.position[2]] }
        : scope === 'campus'
        ? { playerPosition: [1.5, 1.4, 6] }
        : {}),
      playerTeleport:
        scope === 'lighthouse'
          ? { ...LIGHTHOUSE_WORLD.spawn, nonce: Date.now() }
          : scope === 'vangia'
          ? { ...VAN_GIA_SPAWN, nonce: Date.now() }
          : scope === 'campus'
          ? { position: [1.5, 0, 6], yaw: Math.PI, level: 'ground', nonce: Date.now() }
          : null,
      joystickInput: NEUTRAL_JOYSTICK,
    })),

  startCampusTour: () =>
    set({
      worldScope: 'campus',
      campusTour: true,
      cameraMode: 'fps',
      viewPerspective: 'third',
      activeView: 'aerial',
      activePOI: null,
      activeInteraction: null,
      playerPosition: [1.5, 1.4, 6],
      playerTeleport: { position: [1.5, 0, 6], yaw: Math.PI, level: 'ground', nonce: Date.now() },
      joystickInput: NEUTRAL_JOYSTICK,
    }),

  setSpiralState: (patch) => set((state) => ({ ...state, ...patch })),

  enterLighthouseStairs: () =>
    set((state) => {
      if (state.worldScope !== 'lighthouse' || state.cameraMode !== 'fps') return {};
      const [x, y, z] = state.playerPosition;
      const entry = stairEntryAt({ x, y: y - 1.4, z }, state.lighthouseLevel);
      if (!entry) return {};
      const { pose, progress, yaw } = entry;
      return {
        lighthouseLevel: 'spiral',
        spiralProgress: progress,
        spiralDirection: progress === 1 ? -1 : 1,
        playerTeleport: {
          position: [pose.x, pose.y, pose.z],
          yaw,
          level: 'spiral',
          nonce: Date.now(),
        },
      };
    }),

  finishSpiralClimb: (finalLevel) => set({
    lighthouseLevel: finalLevel,
    spiralProgress: finalLevel === 'balcony' ? 1 : 0,
  }),

  // The existing "fps" mode is controlled by the walking character (3rd-person or 1st-person).
  cameraMode: 'orbit',
  setCameraMode: (mode) =>
    set((state) => ({
      cameraMode: mode,
      vanGiaListOpen: false,
      activeInteraction: mode === 'orbit' ? null : state.activeInteraction,
    })),

  // Preset Views in Orbit Mode
  activeView: 'island_overview',
  // viewNonce tăng mỗi lần chọn góc nhìn, để chọn lại đúng góc đang chọn vẫn đưa camera về.
  viewNonce: 0,
  setActiveView: (view) =>
    set((state) => ({
      activeView: view,
      cameraMode: 'orbit',
      activePOI: null,
      activeInteraction: null,
      viewNonce: state.viewNonce + 1,
    })),

  // Selected Point of Interest (POI)
  activePOI: null,
  setActivePOI: (poi) => set({ activePOI: poi }),

  // Time of Day Lighting: 'day', 'sunset', 'night'
  timeOfDay: 'day',
  setTimeOfDay: (time) => set({ timeOfDay: time }),

  // Minimap Visibility
  minimapOpen: true,
  toggleMinimap: () => set((state) => ({ minimapOpen: !state.minimapOpen })),

  // Player Position in World Space
  playerPosition: [4.0, -10.0, 1.7],
  setPlayerPosition: (playerPosition, landedFromTeleport = false) =>
    set((state) => {
      const patch = landedFromTeleport ? { playerPosition, playerTeleport: null } : { playerPosition };
      if (landedFromTeleport && state.activeInteraction?.dialogue) patch.activeInteraction = null;
      if (state.worldScope === 'vangia') {
        if (state.cameraMode !== 'fps' || (state.playerTeleport && !landedFromTeleport)) return patch;
        // Ở cầu cá, chỗ ngồi của bác cách tâm khu neo đậu hơn 40 m.
        const stopId = findNearbyInteraction({ ...state, ...patch, portSpeakers: null })?.stopId ?? nearbyVanGiaStop(playerPosition)?.id;
        if (!stopId) return patch;
        return { ...patch, vanGiaLastStop: stopId, vanGiaVisited: arrivals.add(state.vanGiaVisited, stopId) };
      }
      if (state.worldScope !== 'lighthouse') return patch;
      const stop = nearbyLighthouseStop({ ...state, ...patch });
      if (!stop || state.visitedHotspots.includes(stop.id)) return patch;
      const visitedHotspots = [...state.visitedHotspots, stop.id];
      saveTourProgress(visitedHotspots);
      return { ...patch, visitedHotspots };
    }),

  // Mobile Virtual Joystick Input
  joystickInput: NEUTRAL_JOYSTICK,
  setJoystickMove: (moveX, moveY) =>
    set((state) => ({ joystickInput: { ...state.joystickInput, moveX, moveY } })),
  setJoystickJump: (isJumping) =>
    set((state) => ({ joystickInput: { ...state.joystickInput, isJumping } })),
  setJoystickRun: (isRunning) =>
    set((state) => ({ joystickInput: { ...state.joystickInput, isRunning } })),
}));
