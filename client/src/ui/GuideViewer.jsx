import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import { Anchor, ArrowUpRight, Play, MoveHorizontal, ScanFace, Scan, RotateCcw } from 'lucide-react';
import { AnimationMixer, LinearMipmapLinearFilter, LoopOnce, LoopRepeat, SRGBColorSpace } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FISHING_SPOT, PORT_PEOPLE } from '../world/vangia/people';
import { MODEL_URLS } from '../world/models';
import { addExpression } from '../world/vangia/expressions';
import './GuideViewer.css';

function Model({ person, replay, showWater }) {
  const { scene, animations } = useGLTF(MODEL_URLS[person.model]);
  const actor = useMemo(() => {
    const copy = clone(scene);
    copy.traverse((child) => {
      if (child.material?.map) {
        child.material.map.minFilter = LinearMipmapLinearFilter;
        child.material.map.anisotropy = 4;
        child.material.map.needsUpdate = true;
      }
    });
    return copy;
  }, [scene]);
  const expression = useMemo(()=>{
    let face, material;
    actor.traverse(child=>{
      if (child.isMesh && child.name.startsWith('Body_')) {
        material = child.material.clone();
        child.material = material;
        face = addExpression(child);
      }
    });
    return {face,material};
  },[actor]);
  useEffect(()=>()=>expression.material?.dispose(),[expression]);
  const mixer = useMemo(() => new AnimationMixer(actor), [actor]);
  const actions = useMemo(() => Object.fromEntries(animations.map((clip) =>
    [clip.name, mixer.clipAction(clip)])), [animations, mixer]);
  const current = useRef(null);
  useEffect(() => {
    actions.Idle.play();
    mixer.update(0);
    return () => { mixer.stopAllAction(); };
  }, [actions, mixer]);
  useEffect(() => {
    if (!replay) return;
    const action = actions[replay.clip];
    action.clampWhenFinished = true;
    if (replay.clip === 'Walk') action.setLoop(LoopRepeat, 3);
    else action.setLoop(LoopOnce, 1);
    action.reset().play();
    if (current.current !== action) action.crossFadeFrom(current.current ?? actions.Idle, .2);
    current.current = action;
  }, [replay, actions]);
  useFrame(({clock}, dt) => {
    expression.face?.(dt,clock.elapsedTime,person.height,!!current.current,-1);
    mixer.update(Math.min(.08, dt));
    const action = current.current;
    if (action && (action.paused || (action.loop === LoopOnce && action.time >= action.getClip().duration - .25))) {
      actions.Idle.reset().play().crossFadeFrom(action, .25);
      current.current = null;
    }
  });
  return <>
    <primitive object={actor} dispose={null} />
    {showWater && <Ripples actor={actor} />}
  </>;
}

function Ripples({ actor }) {
  const cork = useMemo(() => actor.getObjectByName('Float'), [actor]);
  const group = useRef();
  useFrame(({clock}) => {
    cork.getWorldPosition(group.current.position);
    group.current.position.y = -3.47;
    group.current.children.forEach((ring, i) => {
      const phase = (clock.elapsedTime * .64 + i / 3) % 1;
      ring.scale.setScalar(.08 + .58 * phase);
      ring.material.opacity = .72 * (1 - phase);
    });
  });
  return <group ref={group}>
    {[0,1,2].map(i => <mesh key={i} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[.95, 1, 48]} />
      <meshBasicMaterial color="#eafff7" transparent depthWrite={false} />
    </mesh>)}
  </group>;
}

function Studio({ person, replay, view, reset }) {
  const controls = useRef();
  const aspect = useThree(state => state.size.width / state.size.height);
  useEffect(() => {
    const orbit = controls.current;
    const angler = person.clip === 'Jig';
    const close = view === 'close';
    const bust = angler || person.clip === 'Offer';
    const center = close ? person.height - (bust ? .24 : .32) : person.height / 2;
    orbit.target.set(0, center, angler ? .19 : 0);
    if (view === 'wide') {
      orbit.target.set(0, -.63, 1.75);
      orbit.object.position.set(12, 1.35, 4.3);
    } else if (close) {
      if (bust) orbit.object.position.set(angler ? .305 : .2, center + .045, angler ? 1.42 : 1.19);
      else orbit.object.position.set(.38, center + .015, 1.48);
    } else if (angler) {
      orbit.object.position.set(2.03, 1.07, 2.36);
    } else {
      orbit.object.position.set(.76, center + .15, 3.62);
    }
    // Chừa chỗ cho thúng và phao trên màn hình dọc hẹp.
    if (angler && !close && aspect < .88) {
      orbit.object.position.sub(orbit.target).multiplyScalar(Math.min(1.3, .88 / aspect)).add(orbit.target);
    }
    orbit.update();
  }, [view, person, reset, aspect]);
  return <>
    <hemisphereLight args={['#fffaf1', '#cde1eb', 1.65]} />
    <directionalLight position={[-3, 5, 4]} intensity={2.05} color="#fff3e0" />
    <directionalLight position={[3, 2, -3]} intensity={2.45} color="#d1f5ff" />
    <directionalLight position={[2, 1, 4]} intensity={.75} />
    <OrbitControls ref={controls} enablePan={false} enableDamping minDistance={1.05} maxDistance={view === 'wide' ? 15 : 5.5}
      minPolarAngle={Math.PI * .28} maxPolarAngle={Math.PI * .54} />
    <Suspense fallback={null}>
      <Model key={person.id} person={person} replay={replay} showWater={view === 'wide'} />
      {view === 'wide' && <>
        <mesh position={[0, -.11, .34]}>
          <boxGeometry args={[2.5, .22, 2.5]} /><meshStandardMaterial color="#b8ac93" />
        </mesh>
        {[-.7,.7].map(x => <mesh key={x} position={[x, -1.86, .65]}>
          <cylinderGeometry args={[.12,.14,3.28,16]} /><meshStandardMaterial color="#867c69" />
        </mesh>)}
        <mesh position={[0, -3.5, 1.75]}>
          <cylinderGeometry args={[2.95,2.95,.035,64]} /><meshStandardMaterial color="#399899" />
        </mesh>
      </>}
      <ContactShadows key={'feet-' + person.id} frames={4} position={[0, -.006, 0]}
        resolution={256} opacity={.58} color="#235058" scale={3.4} blur={2.3} far={.65} />
    </Suspense>
  </>;
}

export default function GuideViewer({ onEnter }) {
  const [person, setPerson] = useState(() => {
    const id = new URLSearchParams(window.location.search).get('vai');
    return PORT_PEOPLE.find(item => item.id === id) ?? PORT_PEOPLE[0];
  });
  const [replay, setReplay] = useState(null);
  const [view, setView] = useState('body');
  const [reset, setReset] = useState(0);
  return <div className="vg-studio">
    <header>
      <div><Anchor size={23} aria-hidden="true" />Cảng Vạn Gia</div>
      <button onClick={() => onEnter()}>Vào cảng <ArrowUpRight size={17} /></button>
    </header>
    <section className="vg-cast">
      <p>Nhân vật 3D &nbsp; / &nbsp; Vĩnh Thực</p>
      <h1>{person.title} <span>{person.location}</span></h1>
      <div className="vg-roles" role="group" aria-label="Chọn nhân vật">
        {PORT_PEOPLE.map((item) => <button key={item.id} aria-pressed={person === item}
          onClick={() => {
            const url = new URL(window.location.href);
            url.searchParams.set('vai', item.id);
            window.history.replaceState(null, '', url);
            setPerson(item); setReplay(null); setView('body'); setReset(n => n+1);
          }}>
          <img alt="" src={item.portrait} />
          {item.label}
        </button>)}
      </div>
    </section>
    <div className="vg-stage" aria-label="Mô hình 3D có thể xoay và phóng to">
      {person.clip === 'Jig' && <button className="vg-visit" onClick={() => onEnter(FISHING_SPOT)}>
        Ra cầu cá <ArrowUpRight size={16} />
      </button>}
      {person.meeting && <button className="vg-visit" onClick={() => onEnter(person.meeting)}>
        Gặp tại cảng <ArrowUpRight size={16} />
      </button>}
      <Canvas camera={{ fov: 32, near: .05, far: 20, position: [0, 1, 3.7] }} flat
        dpr={[1, 2]} gl={{ antialias: true, alpha: true, outputColorSpace: SRGBColorSpace }}>
        <Studio person={person} replay={replay} view={view} reset={reset} />
      </Canvas>
    </div>
    <footer>
      <span className="vg-hint"><MoveHorizontal size={16} /> Kéo để xoay</span>
      <div>
        <button className="vg-wave" onClick={() => {
          if (view === 'close') setView('body');
          setReplay({ clip: person.clip });
        }}><Play size={16} /> {person.action}</button>
        {person.clip === 'Jig' && <button aria-pressed={view === 'wide'}
          onClick={() => setView(view === 'wide' ? 'body' : 'wide')}>Toàn cảnh</button>}
        {person.speed && <button onClick={() => { setView('body'); setReplay({ clip: 'Walk' }); }}>Đi bộ</button>}
        <button onClick={() => setView(view === 'close' ? 'body' : 'close')}>
          {view === 'close' ? <><Scan size={17} /> Toàn thân</> : <><ScanFace size={17} /> Cận cảnh</>}
        </button>
        <button aria-label="Đặt lại góc nhìn" title="Đặt lại góc nhìn" onClick={() => { setView('body'); setReset(n => n+1); }}>
          <RotateCcw size={17} />
        </button>
      </div>
    </footer>
  </div>;
}
