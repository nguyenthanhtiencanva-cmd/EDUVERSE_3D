import {AnimationClip,MathUtils,QuaternionKeyframeTrack} from 'three';
import data from './beach-motion.json' with {type:'json'};

const times=Float32Array.from({length:data.frames+1},(_,i)=>i/data.fps);
function decode(tracks){
  return Object.entries(tracks).map(([name,bones])=>new AnimationClip(name,data.frames/data.fps,
    Object.entries(bones).map(([bone,keys])=>new QuaternionKeyframeTrack(
      bone+'.quaternion',times,Float32Array.from(keys,v=>v/32767)))));
}
// Share keyframes only. Mixers, contact history and wetness belong to each avatar.
export const beachClips=[decode(data.male),decode(data.female)];

export function waterPose(crawl,blend,depth,clock,neck){
  const shallow=1-MathUtils.smoothstep(depth,.85,1.72);
  const idle=.24+.64*shallow;
  const pitch=blend*(MathUtils.lerp(idle,1.39,crawl)+.024*Math.sin(clock*4.1));
  // Pivot at the waterline instead of pitching around the feet. Keep the head above the swell.
  const y=neck*(1-Math.cos(pitch))+blend*(.315-neck+.025*Math.sin(clock*4.8));
  return {pitch,y,z:-neck*.59*Math.sin(pitch)};
}
export function animateWater(avatar,pose,blend,speed,depth,dive,time,dt,waterline,ride=0){
  const {actions,wet,neck}=avatar;
  const target=Math.max(MathUtils.smoothstep(speed,.08,.63),MathUtils.smoothstep(dive,.12,.65));
  const crawl=avatar.crawl=MathUtils.damp(avatar.crawl??target,target,6.8,dt);
  const swim=waterPose(crawl,blend,depth,time,neck);
  pose.rotation.x=swim.pitch;
  pose.position.set(0,swim.y+ride*(avatar.female?.034:-.037),swim.z-.159*ride);
  actions.Crawl.setEffectiveWeight(crawl*blend).setEffectiveTimeScale(.72+Math.min(.88,speed*.31));
  actions.Tread.setEffectiveWeight((1-crawl)*blend).setEffectiveTimeScale(.84);
  wet.line.value=waterline;
  const soaked=MathUtils.smoothstep(depth,.28,1.25);
  wet.amount.value=MathUtils.damp(wet.amount.value,soaked,soaked>wet.amount.value?4.8:.075,dt);
}

// Restore the authored pose before mixer.update, so small accents never accumulate.
export function shoreGaze(body){
  const head=body.getObjectByName('Head'),chest=body.getObjectByName('Spine02');
  const face=head.quaternion.clone(),rib=chest.quaternion.clone();
  let active=false,yaw=0;
  function restore(){
    if(!active)return;
    head.quaternion.copy(face);
    chest.quaternion.copy(rib);
    active=false;
  }
  function look(seconds,dt,weight,relative=0){
    if(weight<.01)return;
    face.copy(head.quaternion);rib.copy(chest.quaternion);
    active=true;
    const turn=Math.atan2(Math.sin(relative),Math.cos(relative));
    const attention=(1-MathUtils.smoothstep(Math.abs(turn),.86,1.59))*.57;
    const target=attention*turn+.15*Math.sin(.97*seconds)+.045*Math.sin(2.1*seconds);
    yaw=MathUtils.damp(yaw,target,4,dt);
    chest.rotateX(.021*weight*Math.sin(1.84*seconds));
    head.rotateY(weight*yaw);
    head.rotateX(weight*(.026*Math.cos(2.35*seconds)+.062));
  }
  return {look,restore};
}

// Local wet line follows skinned vertices, with residual gloss after leaving the sea.
export function beachFinish(material,wet,skin){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-beach-v1';
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.uniforms.waterline=wet.line;
    shader.uniforms.soaked=wet.amount;
    shader.vertexShader='varying float beachHeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      beachHeight=(modelMatrix*vec4(transformed,1.)).y;
      #include <project_vertex>
    `);
    shader.fragmentShader='varying float beachHeight; uniform float waterline,soaked;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float moisture=max(soaked*.81,1.-smoothstep(.02,.26,beachHeight-waterline));
        diffuseColor.rgb*=1.-moisture*${skin?'.12':'.33'};
        roughnessFactor=mix(roughnessFactor,${skin?'.28':'.34'},moisture);
      `);
  };
}
