import React from 'react';
import { useStore } from '../store/useStore';
import {
  PRESET_VIEWS,
  ACTIVE_ISLAND_VIEWS,
  LIGHTHOUSE_PRESET_VIEWS,
  VAN_GIA_PRESET_VIEWS,
} from '../world/CameraController';
import { VanGiaTourCard } from './VanGiaTourCard';
import { SoundButton } from '../world/vangia/PortAudio';
import { WeatherButton } from '../world/vangia/Weather.jsx';
import { POIModal } from './POIModal';
import { GeoPlacesPanel } from './GeoPlacesPanel';
import { GEO_MAP_ENABLED } from '../world/geo';
import { VirtualJoystick } from './VirtualJoystick';
import { LIGHTHOUSE_STOPS } from '../world/lighthouse/tour';
import { stairEntryAt } from '../world/lighthouse/layout';
import {
  Sun,
  Sunset,
  Moon,
  Gauge,
  Plane,
  Footprints,
  Eye,
  HelpCircle,
  Globe,
  School,
  Landmark,
  ArrowUpCircle,
  ArrowDownCircle,
  Anchor,
  UserRound,
} from 'lucide-react';
import { preloadScene } from '../world/models';

const QUALITY_LABELS = { low: 'Thấp', medium: 'Vừa', high: 'Cao' };
const NEXT_QUALITY = { low: 'medium', medium: 'high', high: 'low' };

export function HUDOverlay() {
  const worldScope = useStore((state) => state.worldScope);
  const setWorldScope = useStore((state) => state.setWorldScope);
  const cameraMode = useStore((state) => state.cameraMode);
  const setCameraMode = useStore((state) => state.setCameraMode);
  const viewPerspective = useStore((state) => state.viewPerspective);
  const setViewPerspective = useStore((state) => state.setViewPerspective);
  const activeView = useStore((state) => state.activeView);
  const setActiveView = useStore((state) => state.setActiveView);
  const timeOfDay = useStore((state) => state.timeOfDay);
  const quality = useStore((state) => state.quality);
  const setQuality = useStore((state) => state.setQuality);
  const setTimeOfDay = useStore((state) => state.setTimeOfDay);

  const lighthouseLevel = useStore((state) => state.lighthouseLevel);
  const spiralProgress = useStore((state) => state.spiralProgress);
  const enterLighthouseStairs = useStore((state) => state.enterLighthouseStairs);
  const playerPosition = useStore((state) => state.playerPosition);
  const stairEntry = stairEntryAt({x:playerPosition[0],y:playerPosition[1]-1.4,z:playerPosition[2]},lighthouseLevel);
  const visited = useStore((state) => state.visitedHotspots);
  const nextStop = LIGHTHOUSE_STOPS.find((stop) => !visited.includes(stop.id));

  const isIsland = worldScope === 'island';
  const isLighthouse = worldScope === 'lighthouse';
  const isVanGia = worldScope === 'vangia';
  const speaking = useStore(state => Boolean(state.activeInteraction?.dialogue || state.activeInteraction?.kind==='trip'));
  const currentPresets = isIsland
    ? ACTIVE_ISLAND_VIEWS
    : isLighthouse
    ? LIGHTHOUSE_PRESET_VIEWS
    : isVanGia
    ? VAN_GIA_PRESET_VIEWS
    : PRESET_VIEWS;

  return (
    <div className={`fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none ${speaking ? 'invisible' : ''}`}>
      {/* TOP BAR */}
      <header className={`flex flex-wrap items-start justify-between gap-3 w-full ${isVanGia ? 'vg-header' : ''}`}>
        {/* Left: Branding + Multi-Scale Scope Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 pointer-events-auto">
          {/* School Branding Badge */}
          <div className="glass-panel px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-xl border border-white/15">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 font-black shadow-lg text-lg">
              VT
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-amber-400 tracking-wider">
                  DU LỊCH VĨNH THỰC SỐ
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
                {isIsland && GEO_MAP_ENABLED
                  ? 'Bản Đồ Số Đảo Vĩnh Thực'
                  : isIsland
                  ? 'Sa Bàn Số Đảo Vĩnh Thực'
                  : isLighthouse
                  ? 'Trạm Hải Đăng Vĩnh Thực'
                  : isVanGia
                  ? 'Cảng Vạn Gia · Mô phỏng 2030'
                  : 'Trường TH&THCS Vĩnh Thực (Phân Hiệu Vĩnh Trung)'}
              </h1>
            </div>
          </div>

          {/* Multi-Scale World Scope Switcher */}
          {isVanGia && <span className="vg-caption rounded-xl bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-white">
            Vạn Gia <span className="block text-[10px] text-cyan-200">Mô phỏng 2030</span>
          </span>}
          <div className="scope-switcher glass-panel p-1 rounded-2xl flex flex-wrap items-center gap-1 shadow-xl border border-amber-400/30">
            <button
              onClick={() => setWorldScope('island')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isIsland
                  ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Xem Sa bàn 3D tổng quan toàn bộ Đảo Vĩnh Thực"
            >
              <Globe className="w-4 h-4" />
              <span>Toàn đảo Vĩnh Thực</span>
            </button>
            <button
              onClick={() => setWorldScope('vangia')}
              onPointerEnter={() => preloadScene('vangia')}
              onFocus={() => preloadScene('vangia')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isVanGia
                  ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Xuống tàu ở Cảng Vạn Gia và đi bộ tham quan bến (tỷ lệ 1:1)"
            >
              <Anchor className="w-4 h-4" />
              <span>Cảng Vạn Gia (1:1)</span>
            </button>
            <button
              onClick={() => setWorldScope('campus')}
              onPointerEnter={() => preloadScene('campus')}
              onFocus={() => preloadScene('campus')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                worldScope === 'campus'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Vào mô hình 3D chi tiết tỷ lệ 1:1 Phân hiệu Vĩnh Trung"
            >
              <School className="w-4 h-4" />
              <span>Phân hiệu Vĩnh Trung (1:1)</span>
            </button>
            <button
              onClick={() => setWorldScope('lighthouse')}
              onPointerEnter={() => preloadScene('lighthouse')}
              onFocus={() => preloadScene('lighthouse')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isLighthouse
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Tham quan Trạm Hải đăng Vĩnh Thực"
            >
              <Landmark className="w-4 h-4" />
              <span>Hải đăng Vĩnh Thực (1:1)</span>
            </button>
            {isIsland && <a className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-amber-200 hover:bg-white/10"
              href="?nhanvat=trainghiem" aria-label="Chọn nhân vật" title="Chọn nhân vật để khám phá đảo">
              <UserRound size={16}/><span>Chọn nhân vật</span>
            </a>}
          </div>
        </div>

        {/* Contextual stair entrance, camera and lighting controls. */}
        <div className="view-switcher flex flex-wrap items-center gap-2 pointer-events-auto">
          {isLighthouse && cameraMode === 'fps' && stairEntry && (
            <button
              onClick={enterLighthouseStairs}
              className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-xl border border-white/40 flex items-center gap-1.5 transition transform hover:scale-105 cursor-pointer"
            >
              {lighthouseLevel === 'balcony' ? (
                <>
                  <ArrowDownCircle className="w-4 h-4" />
                  <span>Vào cầu thang xuống sân · E</span>
                </>
              ) : (
                <>
                  <ArrowUpCircle className="w-4 h-4" />
                  <span>Vào cầu thang lên tháp · E</span>
                </>
              )}
            </button>
          )}

          {/* Exploration Mode Switcher (Flycam vs Góc nhìn 3 vs Góc nhìn 1 in 1:1 modes) */}
          {!isIsland && (
            <div className="glass-panel p-1 rounded-2xl flex items-center gap-1 shadow-lg">
              <button
                onClick={() => setCameraMode('orbit')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  cameraMode === 'orbit'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Chế độ Flycam quan sát toàn cảnh"
              >
                <Plane className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Flycam</span>
              </button>
              <button
                onClick={() => {
                  setViewPerspective('third');
                  setCameraMode('fps');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  cameraMode === 'fps' && viewPerspective === 'third'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Đi bộ ở góc nhìn thứ 3 (nhấn V để đổi góc nhìn)"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Góc nhìn 3</span>
              </button>
              <button
                onClick={() => {
                  setViewPerspective('first');
                  setCameraMode('fps');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  cameraMode === 'fps' && viewPerspective === 'first'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Đi bộ ở góc nhìn thứ 1 (phím tắt V)"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Góc nhìn 1</span>
              </button>
            </div>
          )}

          {/* Time of Day Cycle */}
          <div className="glass-panel p-1 rounded-2xl flex items-center gap-1 shadow-lg">
            <button
              onClick={() => setTimeOfDay('day')}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                timeOfDay === 'day'
                  ? 'bg-amber-400 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Ban ngày nắng ấm"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTimeOfDay('sunset')}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                timeOfDay === 'sunset'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Hoàng hôn vàng rực"
            >
              <Sunset className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTimeOfDay('night')}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                timeOfDay === 'night'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Đêm trăng lên đèn (Xem hải đăng quét sáng)"
            >
              <Moon className="w-4 h-4" />
            </button>
            {isVanGia && <SoundButton/>}
            {isVanGia && <WeatherButton/>}
          </div>

          {/* Mức chất lượng hình ảnh: bấm để chuyển Thấp -> Vừa -> Cao */}
          <button
            onClick={() => setQuality(NEXT_QUALITY[quality])}
            className="glass-panel flex items-center gap-1.5 px-2.5 py-2 rounded-2xl text-xs font-semibold text-slate-200 hover:text-amber-400 transition shadow-lg cursor-pointer"
            title="Chất lượng hình ảnh. Chọn Thấp nếu máy chạy giật."
          >
            <Gauge className="w-4 h-4" />
            <span>{QUALITY_LABELS[quality]}</span>
          </button>
        </div>
        {isLighthouse && cameraMode === 'fps' && (
          <p className="glass-panel max-w-full rounded-xl px-3 py-2 text-xs text-slate-100">
            <span aria-live="polite" className="font-bold text-amber-200">
              Đã đến {visited.length}/{LIGHTHOUSE_STOPS.length} điểm.
            </span>{' '}
            {lighthouseLevel === 'spiral'
              ? `Cầu thang ${Math.round(spiralProgress * 100)}% · Giữ W/↑ hoặc đẩy cần để đi, S/↓ để quay lại. Thả ra để dừng.`
              : stairEntry ? 'Đã tới cửa cầu thang. Nhấn E hoặc nút Vào cầu thang, rồi tự điều khiển để leo.'
              : nextStop?.directions || 'WASD đi · Shift chạy · V đổi góc nhìn · E tương tác bảng/cầu thang.'}
          </p>
        )}
      </header>

      {/* BOTTOM SECTION */}
      <footer className="flex flex-col items-center gap-2.5 w-full">
        {isVanGia && <VanGiaTourCard />}
        {/* Preset Viewpoints Dock (Visible in Flycam mode) */}
        {cameraMode === 'orbit' && (
          <div className="glass-panel p-1.5 rounded-2xl flex items-center gap-1.5 shadow-2xl pointer-events-auto max-w-full overflow-x-auto scrollbar-none border border-white/15">
            {Object.entries(currentPresets).map(([key, view]) => {
              const isActive = activeView === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveView(key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition transform cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-md scale-105'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {view.name}
                </button>
              );
            })}
          </div>
        )}
      </footer>

      {/* Mobile Virtual Joystick */}
      <VirtualJoystick />

      {/* Point of Interest Information Modal */}
      {GEO_MAP_ENABLED && isIsland ? <GeoPlacesPanel /> : <POIModal />}
    </div>
  );
}
