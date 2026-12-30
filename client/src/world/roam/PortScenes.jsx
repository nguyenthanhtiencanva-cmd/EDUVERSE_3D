import React,{Suspense,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide,Object3D} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {van,wheels} from '../vangia/IslandTraffic';
import {parking,shelter,yardY} from './muiNgoc';
import {Board} from './Roadside';
import {releaseScene} from '../vangia/Crossing';
import {ChannelScene} from './ChannelScene';
import {FellowTravelers} from './FellowTravelers';
import {QuayPeople} from './QuayPeople';
import {cell} from './settlement';
import {port,dist} from './island';
import {berth,muiNgoc,quayY,plazaY,floatY} from './harbors';
import {terminals,readers,passedGate,crossings,harborBoats,serviceDock,coasters,ferryBerth,vesselPose} from './harborTrip';
import {vanGiaWaterfront,coveredSkiff} from './vanGiaGeometry';
import {hall,board} from './vanGia';
import {waterfront,parkedCar} from './muiNgocGeometry';
import {floatingDeck,workboat,coaster,expressBoat,passengerFerry,gangway,islandJetty,mainlandApron,waitingRoom} from './harborGeometry';
import {fishingSkiff,hullPaint} from './CoastScene';
import {swell} from './surf';
import {relief} from './surfaces';

function saltFinish(shader,u){
  for(const k of ['grain','night','wetness','tide'])shader.uniforms[k]=u[k];
  shader.vertexShader='varying vec3 quayPos,quayNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    quayPos=(modelMatrix*vec4(position,1.)).xyz;
    quayNormal=mat3(modelMatrix)*normal;
  `);
  shader.fragmentShader='varying vec3 quayPos,quayNormal;uniform sampler2D grain; uniform float wetness,tide,night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 n=abs(quayNormal);
    vec2 uv=n.y>.78?quayPos.xz:n.x>n.z?quayPos.zy:quayPos.xy;
    vec2 stoneUV=uv*.72;
    vec4 stone=texture2D(mineral,stoneUV);
    float dirt=texture2D(grain,uv*.42).b;
    float dry=smoothstep(.07,.85,quayPos.y-tide+.29*(dirt-.5));
    float masonry=step(.1,vColor.g)*step(vColor.r*.6,vColor.g);
    diffuseColor.rgb*=.71+.34*stone.a+.27*dirt;
    diffuseColor.rgb*=mix(vec3(.36,.46,.37),vec3(1.),dry)*(1.-.19*wetness);
    vec2 yard=vec2(${muiNgoc.z}-quayPos.z,quayPos.x-${muiNgoc.x});
    if(n.y>.91&&abs(quayPos.y-1.634)<.009&&abs(yard.x)<96.){
      // Old brushed concrete with tyre arcs, slab seams and rain-darkened patches.
      float grit=texture2D(grain,yard*.083).g;
      float stain=texture2D(grain,yard*.029).r;
      vec2 gap=abs(fract(yard*vec2(.25,.172)+vec2(0.,.13))-.5);
      float seam=smoothstep(.493,.5,max(gap.x,gap.y));
      float track=abs(abs(length(yard-vec2(3.,32.)) - 17.)-.79);
      float rubber=(1.-smoothstep(.08,.29,track))*smoothstep(.17,.69,grit);
      float spots=smoothstep(.58,.85,grit*.58+stain*.42);
      float wear=.78+.39*grit+.17*stain-.18*seam-.19*rubber-.28*spots;
      diffuseColor.rgb*=wear*vec3(.92,.877,.838);
      dry*=1.-wetness*spots*.77;
    }
    if(n.y>.91&&abs(quayPos.y-1.634)<.01&&yard.x>35.&&yard.x<48.){
      float wet=smoothstep(.31,.63,dirt+.39*(stone.a-.5)+.15*sin(yard.x*.85));
      diffuseColor.rgb*=mix(vec3(1.02,.96,.9),vec3(.42,.48,.51),wet);
      dry*=1.-wet*.82;
    }
    if(n.y>.92&&abs(quayPos.y-1.707)<.004){
      vec2 g=abs(fract(uv*2.42)-.5);
      float joint=smoothstep(.47-fwidth(g.x),.5,max(g.x,g.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.345,.272,.217),.57*joint);
    }
    if(quayPos.y>1.9&&n.y<.1&&vColor.b>1.7*vColor.r&&vColor.b<.19)
      diffuseColor.rgb+=vec3(.98,.55,.19)*night;
  `);
  relief(shader,u,'.32*masonry','.41+.32*dry-.24*wetness');
}

// Parked vehicles share the same dimensions and rotations as shoreFixtures.
function carPark(){
  const parts=[];
  const colors=['#e3e2d9','#344049','#8c4537','#a8b2ac'];
  const models=colors.map((color,i)=>i===3?van(color,true):parkedCar(color,i===1)),tyres=wheels();
  for(const [u,z,yaw,i] of parking){
    const place=mesh=>parts.push(mesh.rotateY(yaw).translate(u,yardY,z));
    place(models[i].clone());
    for(const side of [-1,1])place(tyres.clone().translate(0,.317,1.43*side));
  }
  const geometry=mergeGeometries(parts);
  for(const m of [...models,tyres,...parts])m.dispose();
  return geometry;
}

function Landing({site,u,p,land}){
  const mainland=site===muiNgoc;
  const geo=useMemo(()=>{
    const ground=(u,z)=>{
      const q=berth(site,u,-z);
      return land.height(q.x,q.z);
    };
    return mainland?{base:mainlandApron(ground),house:waitingRoom(true),cars:carPark(),
      float:floatingDeck(),ramp:gangway(),street:waterfront()}:
      {base:islandJetty(ground),street:vanGiaWaterfront(ground)};
  },[mainland,site,land]);
  const deck=useRef(),bridge=useRef(),lamp=useRef();
  useLayoutEffect(()=>()=>Object.values(geo).forEach(g=>g.dispose()),[geo]);
  useFrame(()=>{
    lamp.current.intensity=34*(1-p.clock.day);
    if(!mainland)return;
    const h=floatY+p.clock.tide;
    deck.current.position.y=h;
    bridge.current.rotation.x=Math.atan2(h-plazaY,10);
    bridge.current.scale.z=Math.hypot(10,h-plazaY)/10;
  });
  const material=<meshStandardMaterial vertexColors side={DoubleSide} onBeforeCompile={s=>saltFinish(s,u)}/>;
  return <group position={[site.x,0,site.z]} rotation-y={site.yaw} name={site.id}>
    <mesh geometry={geo.base} receiveShadow castShadow>{material}</mesh>
    <mesh geometry={geo.street} receiveShadow castShadow>{material}</mesh>
    {!mainland&&[-1,1].map(s=><group key={s} position={[board.u,board.y,board.z+.07*s]} rotation-y={s<0?Math.PI:0}>
      <Board name="BẾN PHÀ VẠN GIA" caption="DỐC XUỐNG NƯỚC" width={3.36}/>
    </group>)}
    {mainland&&<>
      <mesh geometry={geo.cars} castShadow receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={.43}/>
      </mesh>
      <group position={[-2.68,plazaY+2.16,5.6]}>
        <Board name="QUẦY VÉ" caption="MŨI NGỌC – VẠN GIA" width={1.67}/>
      </group>
      <group ref={deck}>
        <mesh geometry={geo.float} castShadow receiveShadow>{material}</mesh>
        {[[.92,'A · CA NÔ'],[2.92,'B · PHÀ']].map(([x,name])=>
          <group key={x} position={[x,.69,-8.823]}>
            <Board name={name} caption={x>2?'PHÍA PHẢI':'PHÍA TRÁI'} width={1.12}/>
          </group>)}
      </group>
      <mesh ref={bridge} position={[0,plazaY,4]} geometry={geo.ramp} castShadow receiveShadow>{material}</mesh>
    </>}
    <group rotation-y={mainland?shelter.yaw:0}
      position={mainland?[shelter.u,yardY,shelter.z]:[hall.u,quayY,hall.z-hall.depth/2+.23]}>
      {mainland&&<mesh geometry={geo.house} receiveShadow castShadow>{material}</mesh>}
      <group position={[0,3.21,mainland?-2.79:-2.48]} rotation-y={Math.PI}>
        <Board name={mainland?'BẾN MŨI NGỌC':'CẢNG VẠN GIA'} caption={mainland?'ĐI VẠN GIA':'ĐI MŨI NGỌC'} width={3.84}/>
      </group>
      <pointLight ref={lamp} position={[0,2.54,-2.36]} color="#ffdfa9" distance={12} intensity={0}/>
    </group>
  </group>;
}
function TicketReader({p,reader}){
  const ref=useRef(),led=useRef();
  const {site,kind,x,z,yaw}=reader;
  useFrame(()=>{
    ref.current.position.set(x,site===port?quayY-.408:floatY+p.clock.tide,z);
    const selected=p.passage?.kind===kind&&p.passage.from===site;
    led.current.color.set(selected&&passedGate(p)?'#44ff99':selected?'#ffb646':'#c9faff');
  });
  return <group ref={ref} rotation-y={yaw+Math.PI}>
    <mesh position-y={.52} castShadow>
      <cylinderGeometry args={[.074,.11,1.04,10]}/><meshStandardMaterial color="#32575f"/>
    </mesh>
    <mesh position-y={1.032}>
      <boxGeometry args={[.29,.131,.262]}/><meshStandardMaterial color="#193547"/>
    </mesh>
    <mesh position-y={1.104}>
      <boxGeometry args={[.254,.029,.243]}/><meshBasicMaterial ref={led} toneMapped={false}/>
    </mesh>
    <group position={[0,.958,.14]}>
      <Board name={'CỬA '+crossings[kind].gate} caption={kind==='cano'?'CA NÔ':'PHÀ'} width={.39}/>
    </group>
  </group>;
}
function Moored({site,land,p,u,index}){
  const geometry=useMemo(()=>index===3?coaster():index===4?expressBoat():site===muiNgoc?workboat(index):index===2?coveredSkiff():fishingSkiff(index),[index,site]);
  const list=useMemo(()=>index===3?coasters:harborBoats.filter(b=>b.index===index&&b.site===site),[site,index]);
  const mesh=useRef(),o=useMemo(()=>new Object3D(),[]);
  useLayoutEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(()=>{
    list.forEach((b,i)=>{
      const t=p.seconds;
      o.position.set(b.x,p.clock.tide+swell(b.x,b.z,p,land),b.z);
      o.scale.setScalar(b.scale??1);
      const roll=index===3?.2:1;
      o.rotation.set(.022*roll*Math.cos(i+t),b.yaw+.039*roll*Math.sin(i+t*.35),.041*roll*Math.cos(i+1.4*t),'YXZ');
      o.updateMatrix();mesh.current.setMatrixAt(i,o.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[geometry,undefined,list.length]} frustumCulled={false} castShadow receiveShadow>
    <meshStandardMaterial side={DoubleSide} vertexColors roughness={.67} onBeforeCompile={s=>hullPaint(s,u)}/>
  </instancedMesh>;
}
function PassengerVessel({p,land,kind}){
  const ref=useRef();
  const ferry=kind==='ferry';
  const geo=useMemo(ferry?passengerFerry:expressBoat,[ferry]);
  const docks=useMemo(()=>terminals.map(ferry?ferryBerth:serviceDock),[ferry]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  useFrame(()=>{
    const active=p.mode==='passenger'&&p.passage.kind===kind;
    const dock=active?p:docks.find(q=>dist(q,p)<200);
    ref.current.visible=!!dock;
    if(!dock)return;
    const site=active?null:terminals[docks.indexOf(dock)];
    const moored=p.moored?.site===site&&p.moored?.kind===kind;
    const yaw=active?p.yaw:moored?p.moored.yaw:site===port?Math.PI:ferry?-Math.PI/2:0;
    const y=p.clock.tide+.64*swell(dock.x,dock.z,p,land);
    const {pitch,roll}=vesselPose(kind,p.seconds,y,active?p.speed:0);
    ref.current.position.set(dock.x,y,dock.z);
    ref.current.rotation.set(pitch,yaw,roll,'YXZ');
  });
  return <group ref={ref} name={ferry?'PhaTuyen':'CaNoTuyen'}>
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial side={DoubleSide} vertexColors roughness={.36}/>
    </mesh>
    <Suspense fallback={null}><FellowTravelers p={p} ferry={ferry}/></Suspense>
  </group>;
}
export function PortScenes({p,land,u,cx,cz}){
  const site=terminals.find(s=>Math.hypot(cell(s.x)-cx,cell(s.z)-cz)<3.75);
  // A skipped crossing can jump beyond the loaded terrain in one frame.
  useFrame(()=>{
    if(!p.revealPort||site!==p.revealPort.site)return;
    if(--p.revealPort.frames===0){
      p.revealPort=null;
      releaseScene();
    }
  });
  return <>
    <ChannelScene p={p} land={land}/>
    <PassengerVessel p={p} land={land} kind="cano"/>
    <PassengerVessel p={p} land={land} kind="ferry"/>
    {site&&<>
      <Landing {...{site,p,u,land}}/>
      {readers.filter(r=>r.site===site).map(r=><TicketReader key={r.kind} p={p} reader={r}/>)}
      {site===port&&<Suspense fallback={null}><QuayPeople p={p} land={land}/></Suspense>}
      {(site===port?[0,1,2,3,4]:[0,1,2]).map(i=><Moored key={i} {...{site,p,land,u}} index={i}/>)}
    </>}
  </>;
}
