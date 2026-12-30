import React from 'react';
import { ArrowUp, BookOpen, Check, ChevronRight, CircleCheck, List, MapPin, MessageCircle, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { findNearbyInteraction } from '../player/interactions';
import { directionTo, guideTarget, nextWaypoint, VAN_GIA_TOUR } from '../world/vangia/tour';
import { TourDialog } from './TourDialog';
import { PortRadar } from './PortRadar';
import { TripButton } from './TripHUD';

function StopPicker({ position, target, visited, viewed }) {
  const select = useStore((s) => s.selectVanGiaTarget);
  const setOpen = useStore((s) => s.setVanGiaListOpen);
  return (
    <TourDialog label="Các điểm ở Cảng Vạn Gia" onDismiss={() => setOpen(false)}>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-700 bg-slate-950 px-4 py-3">
        <div>
          <h2 className="font-bold text-white">Cảng Vạn Gia</h2>
          <p className="text-xs text-cyan-200">Mô phỏng theo quy hoạch 2030</p>
        </div>
        <button type="button" aria-label="Đóng danh sách" onClick={() => setOpen(false)}
          className="grid size-10 place-items-center rounded-full bg-slate-800 hover:bg-slate-700"><X size={18} /></button>
      </header>
      <p className="px-4 pt-3 text-xs text-slate-300">
        Chọn điểm để xem hướng đi. Khoảng cách tính theo đường thẳng đến bảng hoặc người hướng dẫn.
        {' '}<a className="font-semibold text-cyan-200 underline underline-offset-2" href="?nhanvat=vangia">Xem nhân vật 3D</a>
        {' · '}<a className="font-semibold text-amber-200 underline underline-offset-2" href="?nhanvat=trainghiem">Chọn nhân vật để chơi</a>
      </p>
      <ol className="space-y-2 p-3">
        {VAN_GIA_TOUR.map(({ stop, item }, index) => {
          const active = target?.item.id === item.id;
          const seen = viewed.includes(item.id);
          return (
            <li key={stop.id} className={`rounded-2xl border ${active ? 'border-cyan-400 bg-cyan-950/70' : 'border-slate-700 bg-slate-900'}`}>
              <button type="button" onClick={() => select(item.id)} aria-current={active ? 'step' : undefined}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-3 text-left hover:bg-white/5">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${seen ? 'bg-emerald-400 text-slate-950' : 'bg-slate-700 text-white'}`}>
                  {seen ? <Check size={16} /> : index + 1}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{stop.title}</span>
                  <span className={`text-xs ${seen ? 'text-emerald-300' : 'text-slate-300'}`}>
                    {seen ? 'Đã xem' : visited.includes(stop.id) ? 'Đã đến · Chưa xem' : 'Chưa đến'}
                    {active && ' · Đang chỉ dẫn'}
                  </span>
                </span>
                <span className="text-xs tabular-nums text-cyan-200">≈ {directionTo(position, 0, item).distance} m</span>
                <ChevronRight size={15} />
              </button>
              <details className="px-3 pb-2.5 pl-12 text-xs leading-relaxed text-slate-300">
                <summary className="cursor-pointer text-cyan-200">Giới thiệu điểm dừng</summary>
                <p className="mt-1">{stop.description}</p>
                <p className="mt-1 font-medium text-white">{stop.huongDan}</p>
              </details>
            </li>
          );
        })}
      </ol>
    </TourDialog>
  );
}

export function VanGiaTourCard() {
  const walking = useStore((s) => s.cameraMode === 'fps');
  const visited = useStore((s) => s.vanGiaVisited);
  const viewed = useStore((s) => s.vanGiaOpened);
  const selected = useStore((s) => s.vanGiaTarget);
  const lastStop = useStore((s) => s.vanGiaLastStop);
  const position = useStore((s) => s.playerPosition);
  const yaw = useStore((s) => s.vanGiaYaw);
  const nearby = useStore(findNearbyInteraction);
  const trigger = useStore((s) => s.triggerInteraction);
  const listOpen = useStore((s) => s.vanGiaListOpen);
  const setOpen = useStore((s) => s.setVanGiaListOpen);
  const select = useStore((s) => s.selectVanGiaTarget);
  if (!walking) return null;

  const total = VAN_GIA_TOUR.length;
  const target = guideTarget(selected, lastStop, viewed);
  const next = target && VAN_GIA_TOUR[(VAN_GIA_TOUR.indexOf(target) + 1) % total];
  const waypoint = target && nextWaypoint(position, target.item);
  const guide = target && directionTo(position, yaw, target.item, waypoint);
  const showDirection = target && !nearby?.dialogue && nearby?.id !== target.item.id;
  const Icon = nearby?.kind === 'npc' ? MessageCircle : BookOpen;

  return <>
    <PortRadar position={position} yaw={yaw} target={target} viewed={viewed} open={() => setOpen(true)} />
    <section aria-label="Hướng dẫn tham quan Cảng Vạn Gia"
      className="vg-guide pointer-events-auto w-full max-w-md rounded-2xl border border-white/20 bg-slate-950/90 p-3 text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-1">
        <div aria-live="polite" className="flex items-center gap-3 text-xs font-semibold tabular-nums">
          <span className="flex items-center gap-1 text-cyan-200"><MapPin size={14} />Đã đến {visited.length}/{total}</span>
          <span className="flex items-center gap-1 text-emerald-300"><CircleCheck size={14} />Đã xem {viewed.length}/{total}</span>
        </div>
        <button type="button" aria-haspopup="dialog" aria-label="Các điểm" onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-2 text-xs font-semibold hover:bg-white/20">
          <List size={15} /> <span>Các điểm</span>
        </button>
      </div>
      {showDirection && (
        <div className="vg-direction mt-2 flex items-center gap-2.5">
          <div aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-cyan-300/40 bg-cyan-400/15 text-cyan-200">
            <ArrowUp size={24} strokeWidth={2.5} style={{ transform: 'rotate(' + guide.angle + 'rad)' }} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-white">{target.stop.title}</h2>
            <p className="text-xs leading-relaxed text-slate-300">
              {waypoint?.[2] || target.item.guideName || 'Bảng thông tin'} · <span className="text-cyan-200">{guide.direction} · ≈ {guide.distance} m</span>
            </p>
          </div>
          <button type="button" title={'Chỉ đường đến ' + next.stop.title}
            aria-label={'Điểm tiếp theo, ' + next.stop.title} onClick={() => select(next.item.id)}
            className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10">
            <ChevronRight size={20} />
          </button>
        </div>
      )}
      {!target && <p className="mt-2 text-sm font-semibold text-white">Bạn đã khám phá đủ {total} điểm ở cảng!</p>}
      {nearby && (
        <button type="button" onClick={trigger}
          className={`mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-bold ${viewed.includes(nearby.id) ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-amber-400 text-slate-950 hover:bg-amber-300'}`}>
          <kbd className="tour-desktop-tip rounded-md bg-slate-950 px-2 py-0.5 text-white">E</kbd>
          <Icon size={17} className="shrink-0" />
          {nearby.actionLabel}
          {viewed.includes(nearby.id) && <span className="shrink-0 rounded-full bg-emerald-950 px-2 py-1 text-[11px] text-emerald-200">Đã xem</span>}
        </button>
      )}
      <TripButton position={position}/>
      {listOpen && <StopPicker position={position} visited={visited} viewed={viewed} target={target} />}
    </section>
  </>;
}
