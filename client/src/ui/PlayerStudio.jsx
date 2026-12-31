import { matchMinhStep } from '../player/minhRun';
import { slingClips } from '../player/slingMotion';
import React, { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import { AnimationMixer, MathUtils } from 'three';
import { clonePlayer } from '../player/clonePlayer.js';
import { Anchor, ArrowRight, Check, ChevronLeft, MoveHorizontal, Scan, ScanFace } from 'lucide-react';
import { useStore } from '../store/useStore';
import { AVATARS } from '../player/avatars';
import { avatarUrl } from '../world/models';
import { outfit } from '../world/vangia/outfit';
import minh from '../assets/players/minh_portrait.webp';
import male from '../assets/players/male_portrait.webp';
import female from '../assets/players/female_portrait.webp';
import './PlayerStudio.css';

const portraits = { minh, male, female };
const moves = [['Idle', 'Đứng'], ['Walk', 'Đi bộ'], ['Run', 'Chạy']];

function Visitor({ id, move, ready }) {
  const { scene, animations: clips } = useGLTF(avatarUrl(id));
  const animations=useMemo(()=>id==='minh'?slingClips(clips,scene):clips,[clips,id,scene]);
  const body = useMemo(() => {
    const copy = clonePlayer(scene);
    copy.traverse(o => {
      if (/^Body_(Feet|Legs)/.test(o.name)) o.visible = false;
    });
    return copy;
  }, [scene]);
  const mixer = useMemo(() => new AnimationMixer(body), [body]);
  const previous = useRef();
  useLayoutEffect(() => {
    const remove = outfit(body, 'pack');
    ready(id);
    return () => {
      remove?.();
      mixer.stopAllAction();
      previous.current = null;
    };
  }, [body, mixer, ready, id]);
  useLayoutEffect(() => {
    const action = mixer.clipAction(animations.find(c => c.name === move));
    if (previous.current) previous.current.fadeOut(.19);
    action.reset().play();
    if (id === 'minh') matchMinhStep(previous.current, action);
    if (previous.current) action.fadeIn(.19);
    previous.current = action;
  }, [animations, mixer, move, id]);
  useFrame((_, dt) => {
    mixer.update(Math.min(dt,.08));
    // The older avatars' walking clips carry a lower pelvis than the idle clip.
    if (id !== 'minh') body.position.y = MathUtils.damp(body.position.y,
      move === 'Idle' ? 0 : id === 'female' ? .092 : .124, 16, dt);
  });
  return <primitive object={body} />;
}

function Camera({ id, close }) {
  const controls = useRef();
  useLayoutEffect(() => {
    const orbit = controls.current;
    const center = close ? (id === 'female' ? 1.33 : 1.43) : .86;
    orbit.target.set(0, center, 0);
    orbit.object.position.set(close ? .12 : .86, center + (close ? .045 : .23), close ? 1.39 : 3.58);
    orbit.update();
  }, [id, close]);
  return <OrbitControls ref={controls} enablePan={false} enableZoom={false} enableDamping
    minPolarAngle={1.31} maxPolarAngle={1.7} rotateSpeed={.73} />;
}

export default function PlayerStudio() {
  const saved = useStore(s => s.avatarId);
  const setAvatar = useStore(s => s.setAvatar);
  const [id, select] = useState(saved);
  const [loaded, ready] = useState(null);
  const [move, setMove] = useState('Idle');
  const [close, setClose] = useState(false);
  const person = AVATARS.find(a => a.id === id);
  const start = `?cang=vangia&avatar=${id}&tiet=quang&den=dao&diem=khoi-hanh-mui-ngoc`;
  const enter = () => setAvatar(id);
  return <section className={'player-studio'+(close?' portrait':'')} aria-label="Chọn nhân vật trải nghiệm">
    <header>
      <a href="./" aria-label="Về bản đồ Vĩnh Thực"><ChevronLeft size={18}/> Vĩnh Thực</a>
      <button type="button" aria-pressed={close} onClick={() => setClose(!close)}>
        {close ? <Scan size={18}/> : <ScanFace size={18}/>} {close ? 'Toàn thân' : 'Cận mặt'}
      </button>
    </header>
    <div className="ps-title">
      <p>Chọn nhân vật</p>
      <h1 aria-live="polite" className={id==='minh'?'':'ps-long'}>{person.name}</h1>
      <div>{id === 'minh' ? '28 tuổi  ·  1,73 m  ·  Trang phục đi biển' : 'Trang phục du lịch  ·  Ba lô đi đảo'}</div>
    </div>
    <div className="ps-people" role="group" aria-label="Nhân vật">
      {AVATARS.map(a => <button key={a.id} type="button" aria-pressed={a.id===id}
        aria-label={a.name} title={a.name} onClick={() => select(a.id)}>
        <img src={portraits[a.id]} alt="" draggable="false"/>
        {a.id===id && <i><Check size={14} strokeWidth={3.5}/></i>}
      </button>)}
    </div>
    <div className="ps-stage">
      <Canvas flat camera={{ fov: 31, near: .05, far: 18 }} dpr={[1,1.75]} gl={{alpha:true, antialias:true}}>
        <hemisphereLight args={['#fffdf1','#f2d9b8',1.66]}/>
        <directionalLight position={[-3,5,4]} intensity={2.1} color="#ffefd4"/>
        <directionalLight position={[3,2,-3]} intensity={2.5} color="#c8ecff"/>
        <directionalLight position={[3,1,4]} intensity={.7}/>
        <Camera id={id} close={close}/>
        <Suspense fallback={null}>
          <Visitor key={id} id={id} move={move} ready={ready}/>
          {!close && <ContactShadows position={[0,-.008,0]} scale={3.2} resolution={256}
            blur={1.65} opacity={.72} far={.68} color="#392816"/>}
        </Suspense>
      </Canvas>
      {loaded !== id && <span role="status">Đang tải nhân vật…</span>}
    </div>
    <div className="ps-motion">
      <div role="group" aria-label="Thử chuyển động">
        {moves.map(([clip, label]) => <button key={clip} type="button" aria-pressed={move===clip}
          onClick={() => setMove(clip)}>{label}</button>)}
      </div>
      <span><MoveHorizontal size={16}/> Kéo để xoay nhân vật</span>
    </div>
    <nav className="ps-start" aria-label="Điểm xuất phát">
      <p>Hành trình ra đảo</p>
      <a onClick={enter} href={start}><Anchor/> Đến bến Mũi Ngọc <ArrowRight/></a>
      <span>Đi ca nô hoặc phà từ Mũi Ngọc ra Cảng Vạn Gia.</span>
    </nav>
  </section>;
}
