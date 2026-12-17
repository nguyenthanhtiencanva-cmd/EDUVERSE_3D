import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { useStore } from './store/useStore';
import './index.css';

import { BEACHES } from './world/vangia/islandTerrain';
import { useRide } from './world/vangia/ride';
import { tripSpawn } from './world/vangia/trip';
const params = new URLSearchParams(window.location.search);
if (params.get('cang') === 'vangia' && !params.has('nhanvat')) {
  useStore.getState().setWorldScope('vangia');
  const preset=new Map([['mua','rain'],['may','cloud'],['quang','clear']]).get(params.get('tiet'));
  if(preset)useStore.setState({portWeather:preset});
  const light = params.get('buoi');
  if (light === 'dem') useStore.getState().setTimeOfDay('night');
  if (light === 'hoanghon') {
    // Đứng trên phao nhìn ra biển. Đường vào cảng mặc định vẫn nhìn về nhà ga.
    const position = [2, -2.5, -32.5];
    useStore.setState({
      timeOfDay: 'sunset',
      playerPosition: [position[0],position[1]+1.4,position[2]],
      playerTeleport: { position, yaw: -2.36, pitch: .095, level: 'ground', nonce: Date.now() },
    });
  }
  const start=params.get('den');
  const beach=BEACHES.find(b=>b.key===start);
  if(beach || start==='xe'||start==='dao'){
    // Mở riêng chặng khám phá đảo. Vé tàu và số xu trong ví vẫn giữ nguyên.
    const {trip}=useStore.getState();
    useStore.setState({trip:{...trip,phase:'driving'},playerTeleport:null});
    if(start==='dao')useRide.setState({explore:params.get('diem')||'cang-van-gia'});
    if(beach)useRide.setState({distance:beach.station,walking:true});
  }
  if(start==='bai-xe')useStore.setState(s=>({...tripSpawn('garage'),trip:{...s.trip,phase:'garage'}}));
  if(start==='ve')useStore.setState(tripSpawn('counter'));
  if (start==='sanh' || start==='cua') {
    const position=start==='sanh'?[4,.084,33.15]:[5.25,.05,16];
    useStore.setState({
      playerPosition:[position[0],position[1]+1.4,position[2]],
      playerTeleport:{position,yaw:0,pitch:.06,level:'ground',nonce:Date.now()},
    });
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
