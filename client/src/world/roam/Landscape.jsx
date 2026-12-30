import React,{memo,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,DoubleSide,Float32BufferAttribute,Object3D,PlaneGeometry} from 'three';
import {Palms} from '../vangia/PortDetails';
import {detailBuilder} from '../vangia/detailGeometry';
import {sandGLSL,sandTrail} from './sand';
import {breakGLSL} from './surf';
import observations from '../../education/ben-hen-observations.json' with {type:'json'};
import {netShed,powerLine,porchScreens} from './henBuildings';
import {netRack,granite,gear,woodenSkiff} from './shoreProps';
import {span,cell} from './settlement';
import {SlidingDoors} from './Boardwalk';
import {yard} from './household';
import {Foliage,Understory,DuneBelt} from './Foliage';
import {relief,stucco} from './surfaces';
import {wallInset,courtTrees} from './eastCoast';
import {beaches,terrace,port} from './island';
const beach=beaches[1],east=beaches[0];
import {BeachGrove,DirectionSigns} from './Roadside';
import {PortScenes} from './PortScenes';
import {muiNgoc} from './harbors';
import {buildings,face,groves,overLot,streetAt} from './muiNgoc';
import {blocks,planters,mast,ramp,finish as portPaint} from './vanGia';
import {terminals} from './harborTrip';
import {villageHome,furnish} from './village';

function groundMaterial(shader,u){
  Object.assign(shader.uniforms,u);
  shader.uniforms.eastWalk={value:[east.stop.x,east.stop.z,east.x,east.z]};
  shader.uniforms.sandWalk={value:[beach.stop.x,beach.stop.z,beach.x,beach.z]};
  shader.vertexShader='attribute vec4 verge; varying vec3 loc; varying vec4 surfaceData;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    loc=position; surfaceData=verge;
  `);
  shader.fragmentShader=`${breakGLSL}
    ${sandGLSL}
    varying vec3 loc; varying vec4 surfaceData;
    uniform sampler2D grain,sandColor,sandSlope,sandArm,coarseSand;
    uniform float sandReady,gravelReady;
    uniform vec4 sandWalk,eastWalk;
    uniform float tide, seconds, wetness, dusk, night;
    uniform vec3 horizon, sunDir, glow;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float edge=surfaceData.x;
    float roadWidth=surfaceData.y;
    float cover=surfaceData.z;
    vec2 stoneUV=loc.xz*.39;
    vec4 stone=texture2D(mineral,stoneUV);
    float n=texture2D(grain,loc.xz*.105).b;
    float moss=texture2D(grain,loc.xz*.012).b;
    float sand=1.-smoothstep(1.05,2.95,loc.y+1.8*(moss-.5));
    vec3 grass=mix(vec3(.037,.094,.038),vec3(.32,.395,.111),smoothstep(.27,.72,moss));
    grass=mix(vec3(.28,.215,.127),grass,smoothstep(.08,.48,cover));
    grass*=1.-.38*smoothstep(.44,.84,cover);
    sand*=1.-smoothstep(.21,.58,cover);
    float mudflat=(1.-smoothstep(52.,72.,distance(loc.xz,vec2(${muiNgoc.x},${muiNgoc.z}))))*
                  (1.-smoothstep(1.82,2.29,loc.y));
    sand=max(sand,mudflat);
    vec4 walk=distance(loc.xz,sandWalk.zw)<distance(loc.xz,eastWalk.zw)?sandWalk:eastWalk;
    float coast=1.-smoothstep(50.,89.,distance(loc.xz,walk.zw));
    sand=max(sand,coast*(1.-smoothstep(1.26,2.04,loc.y+.56*(moss-.5))));
    // Widen the sandy apron inland without moving the mapped shore or road.
    vec2 localHen=loc.xz-sandWalk.zw;
    float hen=max(henWeight(loc.xz),(1.-smoothstep(78.,99.,dot(localHen,vec2(.978,-.208))))*
      (1.-smoothstep(145.,173.,length(localHen)))*(1.-smoothstep(25.,43.,abs(dot(localHen,vec2(.208,.978))))));
    float backshore=loc.y+.52*(moss-.5)+.15*(n-.5);
    float inland=1.-smoothstep(-22.,-6.,dot(localHen,vec2(.208,.978)));
    sand=max(sand,hen*(1.-smoothstep(1.86,2.52,backshore)));
    sand*=1.-.87*hen*inland*smoothstep(.92,1.85,loc.y);
    grass=mix(grass,vec3(.108,.164,.062)*(.55+moss+.33*n),.48*hen*inland);
    vec2 eastDelta=loc.xz-eastWalk.zw;
    float alongEast=dot(eastDelta,vec2(.515,-.857));
    float bay=(1.-smoothstep(143.,171.,length(eastDelta)))*smoothstep(-55.,-41.,alongEast);
    float rocks=(1.-smoothstep(99.,123.,length(eastDelta)))*(1.-smoothstep(-56.,-45.,alongEast));
    float cliffs=1.-smoothstep(24.,54.,distance(loc.xz,vec2(${terrace.x},${terrace.z})));
    sand=max(sand,bay*(1.-smoothstep(1.69,2.23,backshore)));
    sand*=1.-max(rocks,cliffs);
    grass=mix(grass,vec3(.117,.21,.047)*(.28+.97*moss+.42*n),cliffs);
    float fine=texture2D(grain,loc.xz*1.64).g;
    float ribs=sin(loc.y*55.+moss*5.+n*.43);
    vec3 beach=mix(vec3(.78,.587,.34),vec3(.93,.803,.569),moss)*(.62+.42*n+.29*fine+.046*ribs);
    float submerged=tide-loc.y;
    // Project the wind ripples along each beach, with coarser grains at the high-water mark.
    vec2 axis=walk.x==sandWalk.x?vec2(.978,-.208):vec2(.515,-.857);
    vec2 crossAxis=vec2(-axis.y,axis.x);
    vec2 beachUV=vec2(dot(loc.xz,axis),dot(loc.xz,crossAxis))/8.6;
    beachUV+=.09*vec2(moss,n);
    float photo=max(bay,max(coast,hen))*sand*sandReady;
    vec3 dry=texture2D(sandColor,beachUV).rgb;
    vec2 slope=texture2D(sandSlope,beachUV).rg*2.-1.;
    vec2 packedSand=texture2D(sandArm,beachUV).rg;
    vec3 grains=texture2D(coarseSand,loc.xz*.18+vec2(.3,.18)*moss).rgb;
    float gravel=gravelReady*(.21+.62*smoothstep(.36,.63,n-.086*abs(submerged+.68)));
    float dune=.86+.27*moss+.09*sin(6.*loc.x+.28*sin(loc.z*7.))*(1.-smoothstep(0.,.4,abs(submerged)));
    vec3 silica=mix(dry*vec3(2.05,1.92,1.67),grains*vec3(2.32,2.34,2.39),gravel);
    beach=mix(beach,silica*dune*(.32+.97*packedSand.r),photo);
    float slopeMark=smoothstep(.69,1.24,loc.y+.24*(n-.5));
    float golden=hen*(.78+.22*slopeMark);
    beach*=mix(vec3(1.),vec3(1.035,.852,.642)*(.93+.13*moss),golden);
    beach*=mix(vec3(1.),vec3(.93,.96,1.02),bay);
    beach=mix(beach,vec3(.274,.198,.134)*(.57+.43*stone.a+.38*fine),.63*harborWeight(loc.xz));
    beach=mix(beach,vec3(.59,.455,.32)*(.59+.44*stone.a+.34*fine+.08*ribs),mudflat);
    vec3 soil=mix(grass,beach,sand);
    float exposed=max(rocks,cliffs)*(1.-smoothstep(1.27,3.22,loc.y+.92*(moss-.5)));
    vec3 redStone=mix(vec3(.138,.076,.063),vec3(.35,.239,.206),n)*(.44+.81*fine+.42*stone.a);
    soil=mix(soil,redStone,exposed);
    // The apron is flanked by dark tidal sediment in the November reference.
    vec2 slip=loc.xz-vec2(${port.x+ramp.u},${port.z+ramp.z});
    float tidalBank=(1.-smoothstep(8.,25.,abs(slip.x)))*(1.-smoothstep(-1.,4.,slip.y));
    tidalBank*=smoothstep(-18.,-10.,slip.y)*(1.-smoothstep(1.12,1.45,loc.y));
    vec3 mud=vec3(${new Color(portPaint.mud).toArray().map(n=>n.toFixed(5)).join(',')});
    soil=mix(soil,mud*(.87+.71*stone.a+.64*fine+.25*ribs),.88*tidalBank);
    float wash=runUp(loc.xz,seconds)+.092*(n-.5);
    float residue=runUp(loc.xz,seconds-1.32);
    float film=sand*smoothstep(-.92,-.06,submerged+max(wash,residue*.88)+.16*(moss-.5));
    soil*=1.-.17*smoothstep(-.79,.06,submerged);
    vec3 asphalt=vec3(.104,.113,.121)*(.34+.95*n);
    float pooling=smoothstep(.37,.64,wetness*.62+.54*(.5-n));
    float wet=max(pooling,smoothstep(-.81,.08,submerged));
    asphalt*=.67+.58*stone.a;
    float stripe=1.-smoothstep(.045,.109,abs(edge-2.97));
    asphalt+=vec3(.66,.65,.54)*stripe;
    // Dấu chổi và khe co giãn chạy vuông góc với tim đường bê tông.
    float along=surfaceData.w;
    float seam=abs(fract(along/4.35+.5)-.5)*4.35;
    float aa=clamp(fwidth(along),.015,.42);
    float joint=(1.-smoothstep(.013,.023+aa,seam))*.026/aa;
    float slab=fract(sin(floor(along/4.35)*7.53)*321.34);
    float brush=texture2D(grain,vec2(edge*.23,along*3.8)).g;
    float tyre=1.-smoothstep(.1,.49,abs(edge-.78));
    float salt=smoothstep(1.36,1.94,edge+.25*(moss-.5));
    vec3 lane=mix(vec3(.45,.422,.36),vec3(.251,.238,.186),salt);
    lane*=.72+.24*n+.12*brush+.085*slab-.31*joint-.079*tyre;
    lane*=1.-.12*wetness;
    vec3 track=vec3(.39,.257,.141)*(.66+.56*moss);
    vec3 path=mix(mix(track,lane,smoothstep(.9,1.55,roadWidth)),asphalt,smoothstep(2.1,2.89,roadWidth));
    soil=mix(path,soil,max(smoothstep(roadWidth-.09,roadWidth+.27+n*.26,edge),smoothstep(.03,.45,submerged)));
    vec2 toBeach=walk.zw-walk.xy;
    vec2 q=loc.xz-walk.xy;
    float walkT=clamp(dot(q,toBeach)/dot(toBeach,toBeach),0.,1.);
    float pathEdge=length(q-toBeach*walkT);
    float footway=(1.-smoothstep(.73,1.94,pathEdge+.51*(moss-.5)))*smoothstep(.02,.36,walkT);
    soil=mix(soil,beach*(.79+.15*n),footway);
    soil*=mix(vec3(1.),mix(vec3(.44,.39,.36),vec3(.99,.97,.91)*pow(${observations.dampToFoam},2.),hen),film);
    float bare=photo*smoothstep(roadWidth+.05,roadWidth+.55,edge);
    vec2 tiltSand=(axis*slope.x+crossAxis*slope.y)*(.36-.28*film)*(1.-.55*hen);
    stone.rg=mix(stone.rg,vec2(.5)+tiltSand+.11*(stone.rg-.5),bare);
    stone.b=mix(stone.b,packedSand.g,bare);
    soil*=.78+.45*texture2D(grain,loc.xz*.69).a;
    vec2 uv=loc.xz*.092;
    float ripple=texture2D(grain,uv+seconds*.019).b-texture2D(grain,uv.yx-seconds*.026).b;
    soil=mix(soil,soil*vec3(.18,.78,.8)+vec3(.075,.24,.2)*exp(-23.*abs(ripple)),smoothstep(.0,.8,submerged));
    float glass=film*(1.-smoothstep(.02,.16,submerged));
    soil+=vec3(.105,.156,.21)*glass*(.68+.54*fine)*(1.-.31*hen)*pow(1.-abs(normalize(cameraPosition-loc).y),2.);
    wet=max(wet,film);
    float trail=1.-smoothstep(.012,.083,abs(submerged+residue+.085*(n-.5)));
    soil+=vec3(.59,.67,.62)*trail*sand*smoothstep(.28,.68,n)*smoothstep(.33,.76,fine);
    if(sand>.2&&distance(cameraPosition,loc)<18.)soil*=1.-sand*.34*footMark(loc.xz);
    diffuseColor.rgb=soil*(.73+.53*stone.a)*(1.-.29*wetness);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 looking=normalize(cameraPosition-loc);
    vec3 skyRay=reflect(-looking,normalize(vec3((stone.r-.5)*.3,1.,(stone.g-.5)*.3)));
    float sheen=pow(1.-clamp(looking.y,0.,1.),3.)*glass;
    float sun=pow(max(0.,dot(skyRay,sunDir)),115.);
    outgoingLight=mix(outgoingLight,horizon*(.57+.19*dusk),sheen*.59);
    outgoingLight+=glow*glass*sun*(.29+.8*sheen)*(1.-night)*(1.-wetness);
    #include <opaque_fragment>
  `);
  relief(shader,u,'mix(.94,.21,wet)','mix(stone.b+.12,.13+.17*stone.b,wet)');
}
const Patch=memo(function Patch({i,j,land,u,near}){
  const geo=useMemo(()=>{
    const n=near?span:span/2;
    const g=new PlaneGeometry(span,span,n,n).rotateX(-Math.PI/2).translate((i+.5)*span,0,(j+.5)*span);
    const v=g.attributes.position,edge=new Float32Array(v.count*4);
    for(let k=0;k<v.count;k++){
      const x=Math.round(v.getX(k)),z=Math.round(v.getZ(k));
      let h=land.node(x,z);
      // Đồng bộ đỉnh ở biên giữa hai mức chi tiết.
      if(near && x%2 && z%span===0)h=(land.node(x-1,z)+land.node(x+1,z))*.5;
      if(near && z%2 && x%span===0)h=(land.node(x,z-1)+land.node(x,z+1))*.5;
      v.setY(k,h);edge[k*4]=land.distance(x,z);edge[k*4+1]=land.width(x,z);
      const cover=land.cover(x,z);
      edge[k*4+3]=land.station(x,z);edge[k*4+2]=Number.isFinite(cover)?cover:.44;
    }
    g.setAttribute('verge',new Float32BufferAttribute(edge,4));
    g.computeVertexNormals();
    return g;
  },[land,i,j,near]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <mesh geometry={geo} receiveShadow>
    <meshStandardMaterial roughness={.89} onBeforeCompile={s=>groundMaterial(s,u)}/>
  </mesh>;
});

function building(type){
  const {rod,box,tri,quad,finish}=detailBuilder();
  const trim='#f4e8c9',tile='#ae543a',wood='#704530';
  if(type==='screens')porchScreens({box,rod});
  else if(type==='netShed')netShed({rod,box,quad});
  else if(type==='skiff')woodenSkiff({rod,quad,box,tri});
  else if(type==='netRack')netRack({box,rod,quad});
  else if(type==='granite')granite({tri});
  else if(type==='gear')gear({box,rod});
  else if(type.startsWith('distant')){
    const k=Number(type.at(-1));
    box(0,1.21,0,7.02,4.42,5.21,['#f3dcac','#c1dbd1','#edd1b5'][k]);
    if(k===2)box(0,3.58,0,7.6,.39,7.23,trim);
    for(const side of [-1,1]){
      if(k!==2){
        const z=3.66*side;
        quad([-3.93,3.39,z],[3.93,3.39,z],[3.93,4.88,0],[-3.93,4.88,0],k?'#316e7a':tile);
        tri([side*3.5,3.38,-3.51],[side*3.5,3.38,3.51],[side*3.5,4.86,0],trim);
      }
      box(2.13*side,1.9,2.62,1.43,1.54,.041,'#24434a');
      box(3.36*side,1.46,3.2,.19,3.93,.19,trim);
    }
    box(0,1.11,2.61,1.71,2.92,.09,wood);
  }else if(type==='shade'){
    rod([0,0,0],[0,2.6,0],.043,wood);
    for(let i=0;i<14;i++){
      const pt=a=>[1.64*Math.sin(a*Math.PI/7),2,1.64*Math.cos(a*Math.PI/7)];
      tri([0,2.62,0],pt(i),pt(i+1),i%2?trim:'#06877e');
    }
    for(const x of [-.74,.74])box(x,.23,.33,.68,.23,1.8,trim);
  }else{
    if(type.startsWith('room'))furnish({box,rod,tri,quad},Number(type.at(-1)));
    else villageHome({box,rod,tri,quad},Number(type.at(-1)),type.startsWith('open'));
  }
  return finish();
}
function rockSurface(shader,u){
  shader.uniforms.grain=u.grain;
  shader.uniforms.tide=u.tide;
  shader.vertexShader='varying vec3 rock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    rock=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 rock; uniform sampler2D grain; uniform float tide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=rock.xz+vec2(.71,.54)*rock.y;
    vec4 grit=texture2D(grain,p*1.33);
    float damp=1.-smoothstep(.18,.96,rock.y-tide+.22*grit.a);
    float vein=smoothstep(.83,.97,sin(rock.y*14.+p.x*2.6+grit.a*2.));
    diffuseColor.rgb*=vec3(.93,.79,.78)*(.53+.47*grit.a+.33*texture2D(grain,p*.34).b+.17*vein);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.47,.4),damp);
  `);
}
function Instances({items,type,u}){
  const ref=useRef();
  const geo=useMemo(()=>building(type),[type]);
  const finish=/^(house|room|open|distant)/.test(type)?shader=>stucco(shader,u):type==='granite'?shader=>rockSurface(shader,u):()=>{};
  useLayoutEffect(()=>{
    const o=new Object3D();
    items.forEach(({x,z,h,size,yaw,roll=0,pitch=0},i)=>{
      o.position.set(x,h,z);o.rotation.set(pitch,yaw,roll,'YXZ');
      o.scale.setScalar(size);
      o.updateMatrix();
      ref.current.setMatrixAt(i,o.matrix);
    });
    ref.current.computeBoundingSphere();
    ref.current.instanceMatrix.needsUpdate=true;
  },[items,geo]);
  useLayoutEffect(()=>()=>geo?.dispose(),[geo]);
  return <instancedMesh ref={ref} args={[geo||undefined,undefined,items.length]} castShadow receiveShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.86} onBeforeCompile={finish}/>
  </instancedMesh>;
}

function Lines({land}){
  const geo=useMemo(()=>powerLine(land.poles),[land]);
  useLayoutEffect(()=>()=>geo.dispose(),[geo]);
  return <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.87}/></mesh>;
}

export function Landscape({land,p,u,quality}){
  const trail=useMemo(sandTrail,[]);
  const ground=useMemo(()=>({...u,prints:trail.prints,soles:trail.soles}),[u,trail]);
  useFrame(()=>trail.update(p,land));
  const [[cx,cz],set]=useState([cell(p.x),cell(p.z)]);
  useFrame(()=>{if(cx!==cell(p.x)||cz!==cell(p.z))set([cell(p.x),cell(p.z)]);});
  const {tiles,items,palms,nearPalms}=useMemo(()=>{
    const tiles=[],items={screens:[],netShed:[],farGrove:[],gear:[],skiff:[],netRack:[],granite:[],casuarina:[],shrubs:[],grass:[],distant0:[],distant1:[],distant2:[],tree:[],canopy:[],banana:[],bamboo:[],house0:[],house1:[],house2:[],open0:[],open1:[],open2:[],room0:[],room1:[],room2:[],shade:[]},palms=[],nearPalms=[];
    function plant(type,x,z,size,yaw){
      const h=land.height(x,z);
      if(h>.81&&land.road(x,z)>3.9)items[type].push({x,z,size,yaw,h});
    }
    for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
      const d=Math.hypot(cx-i,cz-j);
      if(d>5.8)continue;
      tiles.push([i,j,d<2.3]);
      for(const o of land.chunks.get(i+j*256)||[]){
        if(o.type==='utility'||o.type==='waypost'||o.type==='quay'||o.type==='tower')continue;
        if(o.type==='casuarina'&&d>=1.55){if(d<4.7)items.farGrove.push(o);continue;}
        if(o.fisher&&d<2.35){
          items.gear.push(o);
          if(Math.hypot(o.x-beach.x,o.z-beach.z)<80)items.screens.push(o);
        }
        if(d<1.5){
          if(o.type.startsWith('house')){
            for(const sign of [-1,1])for(let k=0;k<5;k++){
              const q=yard(o,sign*(2.83+.415*k),3.83+.18*Math.sin(14*k));
              plant(k%2?'grass':'shrubs',q.x,q.z,.81+.18*Math.cos(k+sign),k*1.6);
            }
          }else if(o.type==='tree'||o.type==='palm'||o.type==='casuarina'){
            for(let t=0;t<(quality==='low'?2:5);t++){
              const a=o.x+t*2.4,r=.54+.83*(t%3);
              plant(t===1?'shrubs':'grass',o.x+r*Math.sin(a),o.z+r*Math.cos(a),.91+.34*Math.sin(a*5),a);
            }
          }
        }
        if(o.type.startsWith('house')&&d>2.35)items['distant'+o.type.at(-1)].push(o);
        else if(o.parts&&d<1.5){
          items['open'+o.type.at(-1)].push(o);
          items['room'+o.type.at(-1)].push(o);
        }else if(o.type==='palm'){
          if(d<3.7)(d<1.5&&quality!=='low'?nearPalms:palms).push([o.x,o.h-.13,o.z,o.size]);
        }else if(o.type==='tree'){
          if(d<3.9)items[d<2.23?'canopy':'tree'].push(o);
        }else if((o.type!=='banana'&&o.type!=='bamboo')||d<2.96)items[o.type].push(o);
      }
    }
    if(Math.abs(cx-cell(east.x))<=2&&Math.abs(cz-cell(east.z))<=2){
      // Gravel is visual only. Larger blocks on the same shelf live in the collision grid.
      const site={...east,size:1};
      const count=quality==='low'?460:1260;
      for(let i=0;i<count;i++){
        const a=i*2.4;
        const toe=i%6===0;
        const w=toe?-12*(i%67)/67:wallInset(-103+56*(i%109)/109)*(.45+.55*Math.sin(i*33));
        const u=toe?-56-.15*w+1.15*Math.cos(i*67):-103+56*(i%109)/109;
        const q=yard(site,u,land.dongShore(u)-w+.77*Math.cos(i*8));
        const size=(toe?.18:.043)+.26*((i*19)%89/89)**3;
        items.granite.push({...q,h:land.height(q.x,q.z)-.11*size,size,yaw:a,roll:Math.sin(i)*.4});
      }
      for(let i=0;i<194;i++){
        const u=-103+(i*3.74)%54+.81*Math.sin(5*i);
        const q=yard(site,u,land.dongShore(u)-wallInset(u)-2.65-6.7*(.5+.5*Math.sin(23.87*i+.25*i*i)));
        plant(i%4===0?'canopy':'shrubs',q.x,q.z,i%4===0?.39+.14*Math.sin(i):.87+.23*Math.sin(i),i*2.4);
      }
    }
    if(Math.abs(cx-cell(terrace.x))<2&&Math.abs(cz-cell(terrace.z))<2){
      // A low canopy on the exposed headland. Leave the stairs, tower and apron clear.
      for(let i=0;i<330;i++){
        const a=i*2.4,d=6.35+Math.sqrt((i*43)%91)*1.74;
        const u=d*Math.sin(a)+4,v=d*Math.cos(a)-1.32;
        if((u> -1&&u<26&&v> -6.7&&v<6.96)||Math.hypot(u,v)<6.2)continue;
        if(u>11&&u<21&&v>0)continue;
        const x=terrace.x-v,z=terrace.z+u;
        if(land.height(x,z)<1.5||land.road(x,z)<4.75)continue;
        plant('canopy',x,z,.4+.18*Math.cos(i*3.2),a);
      }
      for(let i=0;i<(quality==='low'?170:395);i++){
        const u=(i*13.115)%31-4,v=6.17+4.91*(.5+.5*Math.sin(i*7.113+.012*i*i));
        if(Math.abs(u-terrace.offset)<1.57)continue;
        plant(i%7?'grass':'shrubs',terrace.x-v,terrace.z+u,.68+.33*Math.sin(i*53),i*2.4);
      }
      for(const [u,size] of courtTrees){
        items.canopy.push({x:terrace.x-3.9,z:terrace.z+u,h:terrace.h+.15,yaw:u,size});
      }
    }
    for(const site of terminals){
      if(Math.abs(cx-cell(site.x))>2||Math.abs(cz-cell(site.z))>2)continue;
      // Interleaved low trees and taller crowns on the shoulders behind the docks.
      if(site===muiNgoc){
        // Dense wooded hillside east of the road. Use a stable pattern so crowns
        // do not change position as new terrain cells load.
        for(let i=0;i<(quality==='low'?1150:1930);i++){
          const u=202*((i*.618034)%1)-95,z=36+((i*71)%1999)*.085;
          const setback=z-streetAt(u);
          if(setback<6.6||z<face(u)+6)continue;
          if(setback<29&&buildings.some(lot=>overLot(u,z,lot,1.61)))continue;
          const x=site.x+z,t=site.z-u;
          const size=1.38+.41*Math.sin(i*43);
          plant(i%9===0?'shrubs':i%8?'tree':'canopy',x,t,size,2.4*i);
        }
        // Taper the forest around the ends of the built frontage, past the two
        // road exits. Leave the open concrete yard and the shore path unobstructed.
        for(let i=0;i<140;i++){
          const north=i%2===0,angle=2.4*i;
          const u=north?94+13*((i*.618034)%1):-74-14*((i*.618034)%1);
          const z=face(u)+4+((i*31)%79);
          if(z>streetAt(u)-10||buildings.some(lot=>overLot(u,z,lot,2)))continue;
          plant(i%5?'tree':'canopy',site.x+z,site.z-u,1.18+.36*Math.sin(i*5.7),angle);
        }
        for(const [u,z,k] of groves)plant('canopy',site.x+z,site.z-u,k,u);
        for(let j=0;j<96;j++){
          const u=-68+j*1.67,z=streetAt(u)-(8.1+Math.sin(j*31)*1.03);
          if(u> -26&&u<26||z<face(u)+2||buildings.some(lot=>overLot(u,z,lot,1.58)))continue;
          plant(j%3?'shrubs':'canopy',site.x+z,site.z-u,1.09+.19*Math.sin(j),2*j);
        }
        continue;
      }
      for(const [u,b] of planters){
        const x=site.x+u,z=site.z+b;
        items.canopy.push({x,z,h:land.height(x,z)+.39,size:.63+.13*Math.sin(u),yaw:b});
      }
      // Fill the wooded saddle, leaving the photographed fronts and roads open.
      for(let i=0;i<940;i++){
        const u=i<650?((i*.618034)%1)*188-109:(i<820?6:-113)+((i*.618034)%1)*57;
        const b=i<650?15+((i*71)%1049)*.064:(i<820?18:29)+((i*71)%1049)*.032;
        const x=site.x+u,z=site.z+b;
        if(land.height(x,z)<1.86||land.road(x,z)<5.2||Math.hypot(u-mast.u,b-mast.z)<2.3)continue;
        if(blocks.some(q=>Math.abs(q.u-u)<q.width/2+1.8&&Math.abs(q.z-b)<q.depth/2+1.8))continue;
        plant(i<650&&i%5?'tree':'canopy',x,z,1.03+.28*Math.sin(35*i),2.4*i);
      }
    }
    return {tiles,items,palms,nearPalms};
  },[cx,cz,land,quality]);
  return <>
    {Math.abs(cx-cell(beach.x))<=3&&Math.abs(cz-cell(beach.z))<=2&&
      <DuneBelt p={p} land={land} u={u} low={quality==='low'}/>}
    {Math.abs(cx-cell(beach.x))<=3&&Math.abs(cz-cell(beach.z))<=4&&<Lines land={land}/>}
    <DirectionSigns signs={land.signs} cx={cx} cz={cz}/>
    <PortScenes {...{p,land,u,cx,cz}}/>
    <SlidingDoors p={p} homes={[...items.open0,...items.open1,...items.open2]}/>
    {tiles.map(([i,j,near])=><Patch key={i+','+j} {...{i,j,near,land,u:ground}}/>)}
    {Object.entries(items).map(([type,list])=>!list.length?null:
      type==='farGrove'?<BeachGrove key={type} items={list} u={u} quality="low" far/>:
      type==='casuarina'?<BeachGrove key={type} items={list} u={u} quality={quality}/>:
      ['shrubs','grass'].includes(type)?<Understory key={type} items={list} type={type} u={u}/>:
      ['canopy','tree','banana','bamboo'].includes(type)?<Foliage key={type} items={list} type={type} u={u}/>:
      <Instances key={type} items={list} type={type} u={u}/>)}
    {nearPalms.length>0&&<Palms low={false} spots={nearPalms}/>}
    {palms.length>0&&<Palms low spots={palms}/>}
  </>;
}
