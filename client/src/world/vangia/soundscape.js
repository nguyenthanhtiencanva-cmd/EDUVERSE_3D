import { Vector3 } from 'three';
import { ORIGIN, roadZ, shoreAt } from './islandTerrain.js';

// Mỗi nguồn phát đơn kênh, Web Audio tính hai kênh tai nghe theo vị trí và hướng camera.
export function spatialSource(ctx,bus,x,y,z,radius) {
  const pan=ctx.createPanner();
  pan.panningModel='HRTF';
  pan.distanceModel='inverse';
  pan.refDistance=radius;
  pan.rolloffFactor=1.35;
  pan.maxDistance=650;
  pan.positionX.value=x;
  pan.positionY.value=y;
  pan.positionZ.value=z;
  pan.connect(bus);
  return pan;
}

// Tổng hợp gió, sóng vỗ, động cơ, tiếng gọi chim biển và bước chân tại máy người chơi.
export function harborAudio(ctx,destination=ctx.destination) {
  const main=ctx.createGain(), limiter=ctx.createDynamicsCompressor();
  const start=ctx.currentTime;
  main.gain.setValueAtTime(0,start);
  main.gain.linearRampToValueAtTime(.68,start+.55);
  limiter.threshold.value=-12;
  limiter.ratio.value=5;
  const lowpass=ctx.createBiquadFilter();
  lowpass.type='lowpass';
  lowpass.frequency.value=21000;
  main.connect(lowpass).connect(limiter).connect(destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  let seed=32171;
  const rng=()=> (seed=seed*16807%2147483647)/2147483647;
  for (let i=0;i<samples.length;i++) samples[i]=rng()*2-1;
  function gain(out,level) {
    const volume=ctx.createGain();
    volume.gain.value=level;
    volume.connect(out);
    return volume;
  }
  function oscillator(out,freq,level,shape='sine') {
    const osc=ctx.createOscillator();
    osc.frequency.value=freq;
    osc.type=shape;
    osc.connect(gain(out,level));
    osc.start();
    return osc;
  }
  function wash(out,freq,q,level,period){
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    src.buffer=noise;
    src.loop=true;
    filter.type='bandpass';
    filter.frequency.value=freq;
    filter.Q.value=q;
    const volume=gain(out,level);
    src.connect(filter).connect(volume);
    oscillator(volume.gain,1/period,level*.54);
    oscillator(filter.frequency,1/(period*1.71),freq*.31);
    src.start(start,rng()*7);
  }
  const source=(...args)=>spatialSource(ctx,main,...args);
  wash(main,270,.65,.17,8.3);
  const rain=gain(main,0);
  wash(rain,3600,.48,.21,4.8);
  wash(rain,920,.71,.24,7.3);
  const surf=source(4,-3,-36,7);
  wash(surf,440,.65,.37,5.6);
  wash(surf,2500,.68,.082,5.9);
  const foam=source(10,-3,-27,6);
  wash(foam,180,.83,.51,3.8);
  wash(foam,1460,.67,.139,3.74);
  const engines=['Tau_Vinh_Thuc_06','Pha_Vinh_Thuc_01','Tau_Vinh_Thuc_08'].map((id,i)=>{
    const panner=source(20,-2,-38,i===1?26:9);
    const output=gain(panner,0);
    const bass=oscillator(output,45,.096,'triangle');
    const overtone=oscillator(output,94,.034);
    oscillator(bass.frequency,2.9,.77);
    oscillator(output.gain,8.1+i,.016);
    wash(output,128,2,.32,4.6);
    return {id,panner,output,bass,overtone,position:new Vector3()};
  });
  const motor=gain(main,0);
  const electric=oscillator(motor,112,.056);
  wash(motor,540,.81,.42,6.2);
  const bikeAudio=gain(main,0);
  const piston=oscillator(bikeAudio,64,.115,'triangle');
  wash(bikeAudio,220,1.8,.52,.33);
  const splash=gain(main,0);
  wash(splash,1280,.64,.44,.65);
  const marine=gain(main,0);
  const outboard=oscillator(marine,48,.105,'triangle');
  wash(marine,220,.73,.48,.46);
  wash(marine,1540,.83,.21,.74);
  // Mount the passenger engine aft. The lower ferry rumble and launch propellers
  // follow the actual velocity through departure, cruise and mooring.
  const stern=source(0,0,0,10),diesel=gain(stern,0),wind=gain(main,0);
  const fundamental=oscillator(diesel,42,.128,'triangle');
  const firing=oscillator(diesel,88,.051);
  wash(diesel,318,1.14,.54,.37);
  wash(diesel,2090,.68,.25,.84);
  wash(wind,876,.61,.41,2.4);
  const knock=gain(main,0);
  wash(knock,145,.8,.55,.17);
  let lastImpact=null;
  const passing=source(0,0,0,4);
  const traffic=gain(passing,0);
  const engine=oscillator(traffic,74,.086,'triangle');
  wash(traffic,670,.87,.48,5.35);
  const bird=source(-7,9,-20,15);
  function call(t,pitch) {
    const envelope=gain(bird,0);
    envelope.gain.setValueAtTime(0,t);
    envelope.gain.linearRampToValueAtTime(.072,t+.066);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.58);
    for(const partial of [1,2,3]) {
      const o=ctx.createOscillator();
      o.connect(gain(envelope,1/(partial*partial)));
      const hz=pitch*partial;
      o.frequency.setValueAtTime(hz*.72,t);
      o.frequency.linearRampToValueAtTime(hz,t+.105);
      o.frequency.exponentialRampToValueAtTime(hz*.53,t+.52);
      o.start(t);o.stop(t+.61);
    }
  }
  const stepPan=source(0,0,0,2.8);
  let foot=1;
  function step(t,onPier,sand){
    const hit=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    hit.buffer=noise;
    filter.type='lowpass';
    filter.frequency.value=sand?3160:onPier?1180:1950;
    const envelope=gain(stepPan,0);
    envelope.gain.setValueAtTime(0,t);
    envelope.gain.linearRampToValueAtTime(sand ? .24 : .37,t+.009);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.146);
    hit.connect(filter).connect(envelope);
    hit.start(t,rng()*6);hit.stop(t+.16);
    const low=ctx.createOscillator();
    low.frequency.setValueAtTime(onPier?142:105,t);
    low.frequency.exponentialRampToValueAtTime(58,t+.11);
    low.connect(gain(envelope,sand ? .15 : .56));low.start(t);low.stop(t+.15);
    foot*=-1;
  }
  const aim=new Vector3(), up=new Vector3(), previous=new Vector3();
  let stride=0,lastUpdate=-1, nextCall=start+1.9;
  const listener=ctx.listener;
  function xyz(node,prefix,x,y,z,t) {
    node[prefix+'X'].setTargetAtTime(x,t,.038);
    node[prefix+'Y'].setTargetAtTime(y,t,.038);
    node[prefix+'Z'].setTargetAtTime(z,t,.038);
  }
  function update(camera,world,player,walking,night,speaking,rainfall=0) {
    const t=ctx.currentTime;
    if(t-lastUpdate<.025)return;
    lastUpdate=t;
    const {x,y,z}=camera.position;
    camera.getWorldDirection(aim);
    up.set(0,1,0).applyQuaternion(camera.quaternion);
    xyz(listener,'position',x,y,z,t);
    xyz(listener,'forward',aim.x,aim.y,aim.z,t);
    xyz(listener,'up',up.x,up.y,up.z,t);
    const island=world.getObjectByName('IslandMotorbike')?.userData;
    lowpass.frequency.setTargetAtTime(island?.submerged?520:21000,t,.13);
    bikeAudio.gain.setTargetAtTime(island?.mode==='bike'?.26+island.speed*.034:0,t,.09);
    piston.frequency.setTargetAtTime(47+(island?.speed||0)*5.1,t,.07);
    marine.gain.setTargetAtTime(island?.mode==='boat'?.34+island.speed*.024:0,t,.095);
    outboard.frequency.setTargetAtTime(53+(island?.speed||0)*5.67,t,.115);
    const ferry=island?.crossing==='ferry';
    const running=island?.crossing&&!island.paused;
    const vessel=running&&world.getObjectByName(ferry?'PhaTuyen':'CaNoTuyen');
    const thrust=running?Math.min(1,island.speed/(ferry?19:32)):0;
    if(vessel){
      const d=ferry?5.94:4.14;
      xyz(stern,'position',vessel.position.x-d*Math.sin(vessel.rotation.y),vessel.position.y+.51,
        vessel.position.z-d*Math.cos(vessel.rotation.y),t);
    }
    const rpm=ferry?34+thrust*21:56+thrust*76;
    fundamental.frequency.setTargetAtTime(rpm,t,.18);
    firing.frequency.setTargetAtTime(rpm*(ferry?2.02:2.96),t,.14);
    diesel.gain.setTargetAtTime(vessel?.31+.57*thrust:0,t,.13);
    wind.gain.setTargetAtTime(thrust*(ferry?.43:.66),t,.37);
    if(island?.impact && island.impact!==lastImpact){
      lastImpact=island.impact;
      knock.gain.setValueAtTime(lastImpact.power,t);
      knock.gain.setTargetAtTime(0,t+.028,.046);
    }
    splash.gain.setTargetAtTime(island?.mode==='swim'?.67:0,t,.09);
    if(island){night=island.night;walking=(island.mode==='foot'||island.steps)&&!island.paused;}
    const drive=!island&&x>1200?world.getObjectByName('ElectricDrive'):null;
    const speed=drive?.userData.speed??0;
    motor.gain.setTargetAtTime(Math.min(.84,speed*.09),t,.16);
    electric.frequency.setTargetAtTime(115+speed*31,t,.08);
    const shore=island?z+island.shore:drive ? roadZ(x-ORIGIN)+shoreAt(x-ORIGIN) : x < -470 ? 71 : x < -110 ? 39 : x < -68 ? 45 : x < -31 ? 16 : -2;
    let nearest,range=34;
    if(drive||island){
      const vehicles=world.getObjectByName('IslandTraffic');
      for(const vehicle of vehicles?.children??[]){
        if(!vehicle.visible)continue;
        const d=vehicle.position.distanceTo(camera.position);
        if(d<range){range=d;nearest=vehicle;}
      }
    }
    if(nearest){
      const p=nearest.position;
      xyz(passing,'position',p.x,p.y+.61,p.z,t);
      engine.frequency.setTargetAtTime(62+nearest.userData.speed*3,t,.14);
    }
    traffic.gain.setTargetAtTime(nearest?(1-range/34)*Math.min(.89,nearest.userData.speed*.14):0,t,.12);
    const onPier = !island && z < -5 && Math.abs(x-6)<25;
    xyz(surf,'position',x-6,-3,onPier?-36:shore,t);
    xyz(foam,'position',x+6,-3,onPier?Math.max(-33,z-1):shore-2,t);
    for(const e of engines){
      if(island||!e.node?.parent){e.node=null;e.output.gain.setTargetAtTime(0,t,.1);}
      if(island)continue;
      e.node ??= world.getObjectByName('pivot_'+e.id);
      if(!e.node)continue;
      e.node.getWorldPosition(e.position);
      xyz(e.panner,'position',e.position.x,e.position.y,e.position.z,t);
      const speed=e.node.userData.speed||0;
      const hz=(e.id.startsWith('Pha')?36:51)+Math.min(speed*2.5,24);
      e.bass.frequency.setTargetAtTime(hz,t,.22);
      e.overtone.frequency.setTargetAtTime(hz*2.024,t,.26);
      e.output.gain.setTargetAtTime(.31+Math.min(.64,speed*.11),t,.27);
    }
    const inside=x>-22 && x<30 && z>28 && z<48 && y<9;
    rain.gain.setTargetAtTime(rainfall*(inside ? .42 : 1),t,.28);
    if(t>=nextCall && !night && rainfall<.5 && !inside){
      xyz(bird,'position',x+(rng()-.5)*32,10,onPier?-29:shore-3,t);
      call(t+.1,1040+rng()*170);
      if(rng()>.36)call(t+.87,910+rng()*240);
      nextCall=t+8+rng()*11;
    }
    if(t>start+.6) main.gain.setTargetAtTime(speaking ? .17 : inside ? .38 : night ? .52 : .68,t,.19);
    if(!player)return;
    const pos=player.position;
    const distance=Math.hypot(pos.x-previous.x,pos.z-previous.z);
    if(walking && !speaking && distance<.8 && Math.abs(pos.y-previous.y)<(island?.steps?.41:.083)){
      stride+=distance;
      if(stride>(island?.steps?.46:.86)){
        xyz(stepPan,'position',pos.x+foot*.12,pos.y,pos.z,t);
        step(t+.02,pos.z<0,player.name==='BeachVisitor'&&!island?.steps);
        stride=0;
      }
    } else stride=0;
    previous.copy(pos);
  }
  return {update,main,limiter};
}
