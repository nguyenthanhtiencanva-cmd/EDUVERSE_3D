import React, { lazy, Suspense } from 'react';
import { useStore } from './store/useStore';

const LegacyWorld = lazy(() => import('./LegacyWorld'));
const PlayerStudio = lazy(() => import('./ui/PlayerStudio'));
const GuideViewer = lazy(() => import('./ui/GuideViewer'));

class SceneErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
        <div>
          <p role="alert">Chưa mở được cảnh 3D.</p>
          <button className="mt-3 rounded-xl bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950"
            onClick={() => this.props.onReset()}>
            Tải lại sa bàn
          </button>
        </div>
      </div>;
    }
    return this.props.children;
  }
}

export default function App() {
  const worldScope = useStore((state) => state.worldScope);
  const [viewer, setViewer] = React.useState(() =>
    new URLSearchParams(window.location.search).get('nhanvat'));
  const viewGuides = viewer === 'vangia';
  const leaveViewer = (scope, arrival) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('nhanvat');
    url.searchParams.delete('vai');
    window.history.replaceState(null, '', url);
    useStore.getState().setWorldScope(scope);
    if (arrival) {
      const [x,y,z] = arrival.position;
      useStore.setState({ viewPerspective: 'first', vanGiaYaw: arrival.yaw,
        playerPosition: [x,y+1.4,z], playerTeleport: { ...arrival, nonce: Date.now() } });
    }
    setViewer(null);
  };
  return <main className="relative h-full w-full overflow-hidden bg-slate-950">
    <SceneErrorBoundary key={viewer || worldScope} onReset={() => leaveViewer('island')}>
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm font-semibold text-white" role="status">
        Đang mở không gian Vĩnh Thực…
      </div>}>
        {viewer === 'trainghiem' ? <PlayerStudio /> : viewGuides ? <GuideViewer onEnter={arrival => leaveViewer('vangia', arrival)} /> : <LegacyWorld />}
      </Suspense>
    </SceneErrorBoundary>
  </main>;
}
