import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { VAN_GIA_TOUR } from '../world/vangia/tour';
import { radarPin, radarPoint, radarRoute } from '../world/vangia/radar';
import './PortRadar.css';

// Đường bờ, nền cảng, đường trục, cầu dẫn và công trình trong build_cang_van_gia.py.
// Vẽ một lần bằng SVG theo mét. Cập nhật ma trận thay vì kết xuất thêm cảnh WebGL.
const Shore = React.memo(function Shore() {
  const waterfront = '-556 72 -470 72 -470 40 -112 40 -112 70 -66 70 -62 32 -36 15 -5 5 0 -2 44 -2 60 8 140 12 340 6 420 4';
  const coast = 'M-780 80 L-620 82 -556 84 ' + waterfront;
  return <>
    <g fill="none" stroke="#548d98" opacity=".45" strokeWidth=".48">
      {[6,13,22,34,48,65,85].map(y => <path d={coast} transform={'translate(0 -'+y+')'} key={y}/>)}
    </g>
    <path d={coast + 'V460 H-780Z'} fill="#35574e" stroke="#aed2bc" strokeWidth=".9" />
    <path d={'M' + waterfront +
      ' L420 34 340 32 140 45 60 62 -20 65 -60 100 -70 150 -112 150 -160 190 -260 190 -340 150 -470 120 -470 100 -556 96Z'}
      fill="#50646b" />
    <path d="M-14 -36H26V-26H-14Z M4.2 -26H7.8V0H4.2Z M-100 70V46H-86V70Z"
      fill="#899b9e" stroke="#cadbda" strokeWidth=".7" />
    <path d="M-30 24H52L54 9 44 1H1L-5 7 -32 16Z" fill="#75878a" />
    <g stroke="#a4b0ab" fill="none" strokeLinejoin="round">
      <path d="M420 18 L340 24 140 37 60 53 -20 56 -58 78 -74 115 -90 145" strokeWidth="12" />
      <path d="M-90 145 L-95 195 -98 250 -90 300 -82 350 -79 455" strokeWidth="17" />
      <path d="M-88 140H-330L-440 112 M-118 76H-462" strokeWidth="10" />
      <path d="M-470 78H-552" strokeWidth="6" />
      <path d="M420 18 L340 24 140 37 60 53 -20 56 -58 78 -74 115 -90 145 -95 195 -98 250 -90 300 -82 350 -79 455 M-118 76H-462"
        strokeWidth="1" strokeDasharray="4 3" stroke="#465b61" />
    </g>
    <g fill="#293d4b" stroke="#849695" strokeWidth=".65">
      <path d="M-22 28h52v20h-52Z M-34 26h6v4h-6Z M66 18h38v18H66Z M25 10.5h22v2H25Z" />
      <path d="M-430 90h80v36h-80Z M-330 90h80v36h-80Z" />
      {[0,1,2,3,4].map(i => <path key={i} d={'M-228 '+(97+i*7.5)+'h98v3h-98Z'} />)}
    </g>
    <path d="M-8.5 28h5 M1.5 28h5 M11.5 28h5" stroke="#75efd4" strokeWidth="2"/>
    <path d="M-3 42h14 M-15 34h6 M-15 38h6 M-15 41h6 M17 34h6 M17 38h6 M17 41h6" stroke="#98acb0" strokeWidth="1"/>
    <path d="M-108 76v46 M-104 76v46 M-100 76v46 M-96 76v46 M-92 76v46 M-88 76v46" stroke="#899b9e" strokeWidth=".6" />
    {[-26,-8,22,42].map(x => <circle key={x} cx={x} cy="20" r="2.1" fill="#34594a" />)}
  </>;
});

const triangle = 'M0 -5.7 L4.2 4.1 0 2.3 -4.2 4.1Z';
export function PortRadar({ position, yaw, target, viewed, open }) {
  const third = useStore(s => s.viewPerspective === 'third');
  const side = useStore(s => s.portShoulder);
  const switchSide = useStore(s => s.switchPortShoulder);
  const [x,,z] = position;
  const rotation = 180 + yaw * 180 / Math.PI;
  const route = target && radarRoute(position, target.item);
  const [nx,ny] = radarPoint(position,yaw,[x,z-1]);
  const pin = route && radarPin(position,yaw,route);
  return <div className="vg-radar">
    <button type="button" className="vg-map" aria-label="Bản đồ nhỏ, chọn điểm đến" title="Chọn điểm đến (M)" onClick={open}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <g transform={`rotate(${rotation}) translate(${-x} ${-z})`}>
          <Shore />
          {route && <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={route.join(' ')} stroke="#202427" strokeWidth="3.6" />
            <polyline points={route.join(' ')} stroke="#ffca58" strokeWidth="1.9" />
          </g>}
          {VAN_GIA_TOUR.map(({ item }) => item !== target?.item &&
            <circle key={item.id} cx={item.position[0]} cy={item.position[2]} r="2.35"
              stroke="#152e38" strokeWidth="1.1" fill={viewed.includes(item.id) ? '#68dcac' : '#d8f5fa'} />)}
        </g>
        <g fill="#fff" opacity=".6">
          {Array.from({length:36},(_,i) => <path key={i} transform={'rotate('+i*10+')'}
            d={i%3 ? 'M-.25 -49h.5v1h-.5Z' : 'M-.35 -49h.7v2h-.7Z'}/>)}
        </g>
        <g transform={`translate(${nx*43} ${ny*43})`}>
          <circle r="5.2" fill="#0e202d" /><text fill="#fff" textAnchor="middle" y="2.3" fontSize="6.3" fontWeight="800">N</text>
        </g>
        {pin && <g transform={`translate(${pin[0]} ${pin[1]})`}>
          <path d="M0 -4.6L4.6 0 0 4.6 -4.6 0Z" stroke="#302719" strokeWidth="1.1" fill="#ffc44f" />
          <circle r="1.45" fill="#34291f" />
        </g>}
        <path d="M0 0L-10 -15Q0 -21 10 -15Z" fill="#d1feff" opacity=".36" />
        <path d={triangle} fill="white" stroke="#102635" strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    </button>
    {third && <button type="button" className="vg-switch" title="Đổi vai camera (Q)"
      aria-label={side === 1 ? 'Chuyển sang vai trái' : 'Chuyển sang vai phải'} onClick={switchSide}>
      <ArrowLeftRight size={16} aria-hidden="true" /><span className="tour-desktop-tip">Q</span>
    </button>}
  </div>;
}
