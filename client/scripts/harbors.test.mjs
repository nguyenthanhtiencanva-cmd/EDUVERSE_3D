import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bounds,port,terrain,dist,roads} from '../src/world/roam/island.js';
import {createJourney,advance,cycle} from '../src/world/roam/journey.js';
import {breaker,harborWeight} from '../src/world/roam/surf.js';
import {startLife,footGuide} from '../src/world/roam/islandLife.js';
import {populate} from '../src/world/roam/settlement.js';
import {clearance,flotilla} from '../src/world/roam/marine.js';
import {overlap,cameraArm} from '../src/world/roam/contact.js';
import {coastView,dronePose,scenicView,startFlight} from '../src/world/roam/coastLife.js';
import {muiNgoc,berth,harborDeck,pierFloor,quayY,plazaY,floatY,fenders,waitingPassenger} from '../src/world/roam/harbors.js';
import {departure,sail,landing,serviceDock,terminals,otherPort,harborBoats,coasters,ferryPosition,
  rideSeconds,crossingView,finishPassage,ferryBerth,ferryGate,crossings,boardPassage,
  gangwayPose,vesselPose,stepPassage} from '../src/world/roam/harborTrip.js';
import {blocks,edge,shore,ramp,slope,mooringPosts,portCast} from '../src/world/roam/vanGia.js';
import {vanGiaWaterfront,coveredSkiff} from '../src/world/roam/vanGiaGeometry.js';
import vanGia from '../src/education/van-gia-profile.json' with {type:'json'};
import * as structure from '../src/world/roam/harborGeometry.js';

const dem=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength));
populate(land);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);
const keys=new Set();
function player(id,hour){
  const p=createJourney(id,hour);
  startLife(p,id);
  coastView(p,id,land);
  return p;
}
function inside(q){
  assert.ok(q.x>bounds[0]&&q.z>bounds[1]&&q.x<bounds[2]&&q.z<bounds[3]);
  assert.ok(Number.isFinite(land.height(q.x,q.z)));
}
test('Two port shortcuts open on their own walkable side of the channel',()=>{
  for(const [site,id] of [[port,'van-gia'],[muiNgoc,'mui-ngoc']]){
    for(const kind of ['flycam-','ben-','anh-']){
      const p=player(kind+id,8);
      inside(p);
      assert.equal(departure(p),site);
      assert.equal(!!p.photoView,kind==='anh-');
      assert.equal(!!p.aerial,kind!=='ben-');
      assert.ok(p.scenic);
      if(p.aerial)for(const aspect of [.46,1.66])for(const t of [0,12,28,59]){
        const {eye,goal}=dronePose(p,t,aspect);
        assert.ok(eye.y>land.height(eye.x,eye.z)+(p.photoView?1.48:3));
        assert.ok(dist(goal,site)<7);
      }
      scenicView(p,false);
      for(const mode of ['bike','boat','swim','passenger'])assert.ok(!departure({...p,mode}));
      assert.ok(!departure({...p,...serviceDock(site)}));
      assert.ok(!departure({...p,paused:true}));
      assert.ok(sail(p));
      assert.equal(sail(p),false);
      finishPassage(p);
      assert.equal(departure(p),otherPort(site));
    }
  }
});
test('Pier stairs, hinged ramp and waiting passengers agree at both tides',()=>{
  assert.equal(fenders.length,7);
  for(const tide of [-.62,.62]){
    near(pierFloor(port,2.7,5.7,tide),quayY);
    near(pierFloor(port,2.7,6.57,tide),quayY-.408);
    for(let k=0;k<=100;k++){
      const q=berth(muiNgoc,0,-4+k/10);
      near(land.walkingHeight(q.x,q.z,tide),plazaY+(floatY+tide-plazaY)*k/100);
    }
    for(const site of terminals)for(let i=0;i<6;i++)for(let t=0;t<24;t++){
      const a=waitingPassenger(site,i,t,tide);
      near(land.walkingHeight(a.x,a.z,tide),a.y);
      assert.ok(a.y>tide);
      assert.ok(!land.nearby(a).some(o=>overlap(a.x,a.z,.2,o)),site.name+' guest '+i);
    }
  }
});
test('Breakers at the two terminals are sheltered, with a smooth transition to open water',()=>{
  for(const s of terminals){
    assert.equal(harborWeight(s.x,s.z),1);
    assert.equal(harborWeight(s.x+175,s.z),0);
    assert.ok(harborWeight(s.x+94,s.z)>harborWeight(s.x+129,s.z));
    for(let i=0;i<100;i++)assert.ok(Math.abs(breaker(s.x,s.z,.76,i*.16))<.07);
  }
});
test('Both crossings clear terrain and the moored fleet, with a slow approach',()=>{
  const boats=[...flotilla(),...harborBoats,...coasters];
  for(let i=0;i<=1500;i++){
    const q=ferryPosition(port,i/1500),r=ferryPosition(muiNgoc,1-i/1500);
    inside(q);
    near(dist(q,r),0);
    assert.ok(land.height(q.x,q.z)<-3.5);
    assert.ok(boats.every(b=>dist(q,b)>6));
  }
  for(const site of terminals){
    const dock=ferryPosition(site,0);
    near(dist(serviceDock(site),dock),0);
    near(dock.speed,0);
    near(ferryPosition(site,1).speed,0);
  }
});
test('Free boating respects fishing boats and both passenger berths',()=>{
  assert.equal(harborBoats.length,42);
  for(const b of [...harborBoats,...coasters,...terminals.map(serviceDock)]){
    inside(b);
    assert.ok(clearance({yaw:0,...b},land,[])<0);
  }
  const boats=flotilla();
  assert.ok(clearance(boats[0],land,boats,boats[0])>0);
});
test('Walk to the launch, pause mid-channel and walk ashore at both destinations',()=>{
  for(const [id,hour] of [['ben-van-gia',5],['ben-mui-ngoc',11]]){
    const p=player(id,hour);
    scenicView(p,false);
    const first=departure(p),parked={...p.bike};
    for(const from of [first,otherPort(first)]){
      assert.equal(departure(p),from);
      assert.ok(sail(p));
      let frames=0,paused=false;
      for(;p.passage&&frames<30*(rideSeconds+12);frames++){
        advance(p,land,keys,1/30);
        if(p.mode==='passenger'){
          const {eye,goal}=crossingView(p);
          assert.ok(eye.y>land.height(eye.x,eye.z));
          assert.ok(Number.isFinite(goal.y));
          if(!paused&&p.passage.progress>.45){
            const t=p.seconds;
            p.paused=true;
            advance(p,land,keys,2);
            assert.equal(p.seconds,t);
            p.paused=false;paused=true;
          }
        }else{
          assert.ok(harborDeck(port,p.x,p.z,p.clock.tide)>p.clock.tide);
          assert.ok(!land.nearby(p).some(o=>overlap(p.x,p.z,.31,o)),`blocked at ${p.x}, ${p.z}`);
        }
      }
      assert.ok(paused&&frames>=rideSeconds*30);
      assert.equal(p.mode,'foot');
      const to=otherPort(from);
      near(dist(p,landing(to)),0);
      assert.equal(departure(p),to);
      if(to===muiNgoc){
        assert.ok(cameraArm(land,p.x,p.z,p.yaw,3.7)<2);
        assert.match(footGuide(p,{}).instruction,/Ca nô/);
      }
      assert.deepEqual(p.bike,parked);
      assert.ok(p.wakes.length>0&&p.wakes.length<=24);
    }
    Object.assign(p,{hour,clock:cycle(hour)});
    for(let i=0;i<120;i++){
      advance(p,land,new Set(['KeyW']),1/30);
      assert.equal(p.mode,'foot');
    }
    assert.ok(dist(p,landing(first))>9);
  }
});
test('Port geometry is finite, colored, and merged by structure',()=>{
  for(const build of [...Object.values(structure),()=>structure.waitingRoom(true)]){
    const g=build();
    const {position,normal,color}=g.attributes;
    assert.equal(position.count%3,0);
    assert.equal(position.count,color.count);
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
    g.dispose();
  }
});

import {face,buildings,loads,slipHeight,walls} from '../src/world/roam/muiNgoc.js';
import {waterfront} from '../src/world/roam/muiNgocGeometry.js';
import profile from '../src/education/mui-ngoc-profile.json' with {type:'json'};

test('Vạn Gia controls place the waterfront behind a continuous seawall',()=>{
  assert.ok(vanGia.solutions.some(s=>s.focal===vanGia.assumedFocal));
  for(const s of vanGia.solutions){
    assert.equal(s.frames,20);
    assert.ok(s.count>=2000&&s.errorPx<1);
  }
  for(const m of Object.values(vanGia.markers))assert.ok(m.support>=12);
  for(let i=1;i<shore.length;i++){
    const [u,z]=shore[i];
    assert.ok(u>shore[i-1][0]);
    near(edge(u),z);
  }
  for(const {u,z,width,depth} of blocks){
    const q=berth(port,u,-z);
    assert.ok(land.nearby(q).some(o=>overlap(q.x,q.z,.31,o)));
    for(const s of [-1,1])assert.ok(z-depth/2>edge(u+s*width/2));
  }
  for(const g of [vanGiaWaterfront((x,z)=>land.height(port.x+x,port.z+z)),coveredSkiff()]){
    const {position,color,normal}=g.attributes;
    assert.ok(position.count>0&&position.count<85000);
    assert.equal(position.count,color.count);
    for(const a of [position,normal,color])assert.ok(a.array.every(Number.isFinite));
    g.dispose();
  }
});
test('Vạn Gia ferry deck, sloping lane and seabed match at low and high tide',()=>{
  near(ramp.width/ramp.scale,8);
  near(ramp.run/ramp.scale,24);
  near(ramp.padWidth*ramp.padDepth/ramp.scale**2,406);
  for(const tide of [-.62,.62]){
    for(const du of [-1.5,0,1.5])for(let j=-50;j<=100;j++){
      const z=ramp.z-j*ramp.run/100,x=ramp.u+du;
      const q=berth(port,x,-z);
      const floor=land.walkingHeight(q.x,q.z,tide);
      near(floor,j<0?ramp.y:slope(z));
      assert.ok(land.node(q.x,q.z)<floor);
      assert.ok(!land.nearby(q).some(o=>overlap(q.x,q.z,.31,o)));
    }
  }
  // The last bend of the mapped spur must clear both entry posts.
  for(const road of roads)for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i];
    if(dist(b,port)>72)continue;
    for(let j=0;j<=10;j++){
      const x=a.x+(b.x-a.x)*j/10,z=a.z+(b.z-a.z)*j/10;
      assert.ok(!land.nearby({x,z}).some(o=>overlap(x,z,1,o)));
    }
  }
  for(const {u,z} of mooringPosts)assert.ok(clearance({...berth(port,u,-z),yaw:0},land,[])<0);
  for(let w=1;w<23;w+=.5)assert.ok(clearance({...berth(port,ramp.u,w),yaw:0},land,[])>0);
});
test('Vạn Gia viewing points preserve the footpath, T-head and passenger launch',()=>{
  const p=player('toan-canh-van-gia',9);
  assert.equal(departure(p),port);
  assert.ok(p.aerial&&p.overview);
  for(const aspect of [.46,1.66])for(const t of [0,12,39,67]){
    const {goal,eye}=dronePose(p,t,aspect);
    assert.ok(eye.y>land.height(eye.x,eye.z)+10);
    assert.ok(goal.x>port.x+ramp.u-1&&goal.x<port.x+7&&goal.z>port.z);
  }
  startFlight(p,true);
  assert.ok(!p.overview&&p.photoView);
  startFlight(p);
  assert.ok(!p.overview&&!p.photoView);
  scenicView(p,false);
  assert.ok(!p.aerial&&!p.scenic&&sail(p));
  for(const id of ['ke-van-gia','doc-van-gia','nguoi-van-gia','di-bo-van-gia']){
    const q=player(id,9);
    assert.equal(!!q.scenic,id!=='di-bo-van-gia');
    assert.equal(!!q.aerial,id==='nguoi-van-gia');
    if(id==='di-bo-van-gia'){
      assert.equal(q.mode,'foot');
      assert.ok(!q.view&&!q.suit&&!q.paused);
    }
    inside(q);
    assert.ok(land.walkingHeight(q.x,q.z,.62)>1);
    assert.ok(!land.nearby(q).some(o=>overlap(q.x,q.z,.31,o)));
  }
  for(let u=2.8;u<20.2;u+=.1){
    const q=berth(port,u,-2.85);
    assert.ok(land.walkingHeight(q.x,q.z,.62)>1);
    assert.ok(!land.nearby(q).some(o=>overlap(q.x,q.z,.31,o)));
  }
  for(let u=-4.8;u<4;u+=.1){
    near(pierFloor(port,u,9.74),quayY-.408);
    const q=berth(port,u,9.74);
    assert.ok(!land.nearby(q).some(o=>overlap(q.x,q.z,.31,o)));
  }
});

test('Các nhân vật Meshy đứng trên mặt bến Vạn Gia, chừa lối đi và chỗ câu',()=>{
  for(const spot of portCast){
    const q=berth(port,spot.u,-spot.z);
    for(const tide of [-.62,.62])near(land.walkingHeight(q.x,q.z,tide),quayY);
    assert.deepEqual(land.nearby(q).filter(o=>overlap(q.x,q.z,.31,o)).map(o=>o.type),['person']);
    if(spot.role==='angler'){
      const x=q.x+3.56*Math.sin(spot.yaw),z=q.z+3.56*Math.cos(spot.yaw);
      assert.ok(land.height(x,z)<-.65);
    }
  }
});

test('Mũi Ngọc follows the registered seawall, preserving the two gaps and a walkable promenade',()=>{
  for(const [u,z] of profile.profile){
    if(u< -10.6||u>7.2)assert.ok(Math.abs(face(u)-4-z)<.1);
  }
  for(const {x,z,a,b} of walls){
    const p=berth(muiNgoc,(x+a)/2,-(z+b)/2-.19);
    for(const k of [0,.5,1]){
      const q=berth(muiNgoc,x+k*(a-x),-z-k*(b-z)-2.5);
      assert.ok(land.height(q.x,q.z)>1.22);
    }
    assert.ok(land.nearby(p).some(o=>o.type==='rail'&&overlap(p.x,p.z,.3,o)));
  }
  for(const [u,z,w,d] of [...buildings,...loads]){
    const q=berth(muiNgoc,u,-z);
    assert.ok(land.nearby(q).some(o=>overlap(q.x,q.z,.3,o)));
    for(const side of [-1,1])assert.ok(z-d/2>face(u+side*w/2)+.5);
  }
  const market=player('cho-mui-ngoc',9);
  inside(market);
  const via=[player('ben-mui-ngoc',9),berth(muiNgoc,1,-6.07),berth(muiNgoc,35.64,-6.07),market];
  for(let k=1;k<via.length;k++){
    for(let i=0;i<=400;i++){
      const mix=key=>via[k-1][key]+(via[k][key]-via[k-1][key])*i/400;
      const x=mix('x'),z=mix('z');
      assert.ok(land.walkingHeight(x,z,.62)>1.28);
      assert.ok(!land.nearby({x,z}).some(o=>overlap(x,z,.31,o)));
    }
  }
});

test('Ramp slab covers terrain and the fish handlers remain on the sorting yard',()=>{
  for(let u=35.1;u<48;u+=.2)for(let d=0;d<=5.3;d+=.1){
    const z=face(u)+1.45-d,p=berth(muiNgoc,u,-z);
    near(land.walkingHeight(p.x,p.z,.55),slipHeight(u,z));
    assert.ok(land.node(p.x,p.z)<slipHeight(u,z));
  }
  for(let t=0;t<90;t+=.25)for(let i=6;i<10;i++){
    const q=waitingPassenger(muiNgoc,i,t,.55);
    near(land.walkingHeight(q.x,q.z,.55),q.y);
    assert.ok(!land.nearby(q).some(o=>overlap(q.x,q.z,.3,o)));
  }
  const geo=waterfront();
  for(const name of ['normal','position','color'])assert.ok(geo.attributes[name].array.every(Number.isFinite));
  assert.ok(geo.attributes.position.count/3<40000);
  geo.dispose();
});

test('Chọn nhân vật bắt đầu ở Mũi Ngọc và đi bộ tới đúng tàu',()=>{
  for(const kind of ['cano','ferry']){
    const p=player('khoi-hanh-mui-ngoc',8);
    assert.equal(departure(p),muiNgoc);
    assert.ok(p.boarding&&!p.view&&!p.scenic&&p.mode==='foot');
    const start={x:p.x,z:p.z};
    advance(p,land,new Set(['KeyW']),.5);
    near(dist(p,start),0);
    assert.equal(sail(p,'missing'),false);
    assert.ok(sail(p,kind));
    assert.equal(p.boarding,false);
    assert.equal(p.passage.kind,kind);
    assert.equal(sail(p,kind),false);
    const gate=kind==='ferry'?ferryGate(muiNgoc):landing(muiNgoc);
    near(dist(p.passage.path.at(-1),gate),0);
    for(let i=0;i<400&&p.mode==='foot';i++){
      assert.ok(harborDeck(port,p.x,p.z,p.clock.tide)>p.clock.tide);
      assert.ok(!land.nearby(p).some(o=>overlap(p.x,p.z,.31,o)));
      advance(p,land,keys,1/30);
    }
    assert.equal(p.mode,'passenger');
    const berthAt=kind==='ferry'?ferryBerth:serviceDock;
    near(dist(p,berthAt(muiNgoc)),0);
    finishPassage(p);
    assert.equal(departure(p),port);
    assert.equal(p.mode,'foot');
    assert.ok(!p.passage&&!p.view&&!p.paused);
    assert.ok(cameraArm(land,p.x,p.z,p.yaw,3.7)>3.4);
    assert.equal(p.moored.kind,kind);
    assert.ok(sail(p,kind));
    boardPassage(p);
    assert.equal(p.mode,'passenger');
    near(dist(p,berthAt(port)),0);
    finishPassage(p);
    assert.equal(departure(p),muiNgoc);
  }
});

for(const kind of ['ferry','cano'])test('Luồng '+crossings[kind].label+' tránh bãi cạn và các tàu đang neo',()=>{
  const ferry=kind==='ferry';
  const [halfBeam,halfLength]=ferry?[2.35,6.8]:[1.25,4.3];
  const fleet=[...flotilla(),...harborBoats,...coasters,
    ...terminals.map(site=>ferry
      ? {...serviceDock(site),width:2.5,length:8.6,yaw:0}
      : {...ferryBerth(site),width:4.7,length:13.6,yaw:site.yaw})];
  const angle=q=>[Math.sin(q.yaw),Math.cos(q.yaw)];
  for(let i=0;i<=1500;i++){
    const t=i/1500,q=ferryPosition(port,t,kind);
    inside(q);
    near(dist(q,ferryPosition(muiNgoc,1-t,kind)),0);
    const [s,c]=angle(q);
    for(const x of [-halfBeam,0,halfBeam])for(const z of [-halfLength,0,halfLength]){
      assert.ok(land.height(q.x+x*c+z*s,q.z+z*c-x*s)<-3.5);
    }
    for(const boat of fleet){
      const dx=boat.x-q.x,dz=boat.z-q.z;
      // A separating axis must exist between the two oriented hulls.
      const [a,b]=angle(boat);
      const clear=[[s,c],[c,-s],[a,b],[b,-a]].some(([x,z])=>{
        const hull=halfBeam*Math.abs(x*c-z*s)+halfLength*Math.abs(x*s+z*c);
        const other=.5*(boat.width*Math.abs(x*b-z*a)+boat.length*Math.abs(x*a+z*b));
        return Math.abs(x*dx+z*dz)>hull+other+.1;
      });
      assert.ok(clear,'vị trí '+i+' gần '+boat.x+', '+boat.z);
    }
  }
  for(const site of terminals)assert.ok(clearance({...ferryBerth(site),yaw:site.yaw},land,[])<0);
});

test('Cầu dẫn khớp mặt bến, chuyển động của tàu và vị trí chân ở cả hai mức triều',()=>{
  for(const site of terminals)for(const kind of ['cano','ferry'])for(const tide of [-.62,.62]){
    const p=player('khoi-hanh-mui-ngoc',8);
    Object.assign(p,landing(site));
    assert.ok(sail(p,kind));
    boardPassage(p);
    const {seconds,walk}=crossings[kind];
    p.clock.tide=tide;
    for(const boarding of [true,false]){
      const gate=boarding?site:otherPort(site);
      const q=kind==='ferry'?ferryGate(gate):landing(gate);
      for(const f of [.01,.5,.99]){
        p.seconds=p.passage.started+(boarding?-walk*(1-f):seconds+walk*f);
        stepPassage(p,0);
        const g=p.passage.gangway;
        assert.equal(g.site,gate);
        assert.equal(g.boarding,boarding);
        near(p.speed,0);
        const pose=vesselPose(kind,p.seconds,tide+.06,0);
        const {feet,shore,end,length}=gangwayPose(p,pose);
        near(shore.y,land.walkingHeight(q.x,q.z,tide)+.035);
        near(feet.distanceTo(shore),length*(boarding?f:1-f));
        near(feet.distanceTo(end),length*(boarding?1-f:f));
        assert.ok(length>1.5&&length<4.7);
        assert.ok(feet.y>tide);
      }
    }
  }
});

test('Phà hai chiều có thể tạm dừng, ngắm cảnh trên boong và đi bộ rời tàu',()=>{
  assert.ok(crossings.ferry.seconds>crossings.cano.seconds);
  const p=player('khoi-hanh-mui-ngoc',11),bike={...p.bike};
  for(const from of [muiNgoc,port]){
    assert.equal(departure(p),from);
    assert.ok(sail(p,'ferry'));
    boardPassage(p);
    const start=p.seconds;
    let ashore=false;
    for(let i=0;i<(crossings.ferry.seconds+6)*30&&p.passage;i++){
      if(i===400){
        const snapshot={...p};
        p.paused=true;
        advance(p,land,keys,1);
        near(p.seconds,snapshot.seconds);
        near(dist(p,snapshot),0);
        p.paused=false;
      }
      if(p.mode==='passenger'){
        p.passage.deck=i%2===0;
        const {eye,goal}=crossingView(p,i%4 < 2 ? .46 : 1.6);
        assert.ok(eye.y>land.height(eye.x,eye.z)&&Number.isFinite(goal.y));
      }else{
        ashore=true;
        assert.ok(p.passage.ashore);
        assert.ok(land.walkingHeight(p.x,p.z,p.clock.tide)>p.clock.tide);
        assert.ok(!land.nearby(p).some(o=>overlap(p.x,p.z,.31,o)));
      }
      advance(p,land,keys,1/30);
    }
    assert.ok(ashore&&p.seconds-start>=crossings.ferry.seconds);
    assert.equal(departure(p),otherPort(from));
    near(dist(p,landing(otherPort(from))),0);
    assert.deepEqual(p.bike,bike);
    assert.equal(p.mode,'foot');
  }
});
