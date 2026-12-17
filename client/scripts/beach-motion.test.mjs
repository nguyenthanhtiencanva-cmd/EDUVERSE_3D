import test from 'node:test';
import assert from 'node:assert/strict';
import {terrain,dist} from '../src/world/roam/island.js';
import {hen,bather,giveWay,coastView} from '../src/world/roam/coastLife.js';
import {createJourney} from '../src/world/roam/journey.js';
import {breaker,swell} from '../src/world/roam/surf.js';
import {sandTrail} from '../src/world/roam/sand.js';
import {Group,Vector3,AnimationMixer} from 'three';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {beachClips,waterPose} from '../src/world/roam/beachMotion.js';
globalThis.ProgressEvent??=class{};
async function rig(female){
  const file=female?'tourist_female':'tourist';
  const bin=readFileSync(new URL(`../src/assets/models/${file}.glb`,import.meta.url));
  const size=bin.readUInt32LE(12);
  const json=JSON.parse(bin.subarray(20,20+size));
  json.buffers[0].uri='data:application/octet-stream;base64,'+bin.subarray(28+size).toString('base64');
  for(const mesh of json.meshes)for(const primitive of mesh.primitives)delete primitive.material;
  delete json.materials;delete json.images;delete json.textures;
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(json),'');
  const pose=new Group();
  pose.add(scene);
  return {pose,mixer:new AnimationMixer(scene)};
}
function samplePose(pose,crawl,time,female){
  const {pitch,y,z}=waterPose(crawl,1,2,time,female?1.37:1.46);
  pose.position.set(0,y-.307,z);
  pose.rotation.x=pitch;
  return Object.fromEntries(['Head','LeftHand','RightHand','LeftFoot','RightFoot','LeftArm','RightArm'].map(name=>
    [name,pose.getObjectByName(name).getWorldPosition(new Vector3())]));
}

for(const female of [false,true]){
  test('Khớp tay, chân và đường nước trên bộ xương '+(female?'nữ':'nam'),async()=>{
    const {pose,mixer}=await rig(female);
    for(const clip of beachClips[Number(female)]){
      const crawl=clip.name==='Crawl';
      for(const track of clip.tracks){
        const v=track.values;
        const dot=v.slice(0,4).reduce((s,a,j)=>s+a*v[v.length-4+j],0);
        assert.ok(Math.abs(dot)>.9999,track.name);
      }
      const action=mixer.clipAction(clip).play();
      const frames=Array.from({length:48},(_,k)=>{
        mixer.setTime(k/30);
        return samplePose(pose,Number(crawl),k/30,female);
      });
      for(const f of frames){
        assert.ok(f.Head.y>-.04&&f.Head.y<.19);
        assert.ok(f.LeftArm.distanceTo(f.RightArm)>.27);
        assert.ok(f.LeftFoot.y<(crawl?.18:-.77));
        assert.ok(f.RightFoot.y<(crawl?.18:-.77));
      }
      for(const wrist of ['LeftHand','RightHand']){
        const h=frames.map(f=>f[wrist].y);
        assert.ok(Math.min(...h)<-.21);
        assert.ok(crawl?Math.max(...h)>.17:Math.max(...h)<0);
        if(crawl)assert.equal(h.filter((v,i)=>v<0&&h[(i+47)%48]>=0).length,1);
      }
      action.stop();
    }
  });
}

const bytes=readFileSync(new URL('../public/terrain/vinh-thuc.f32',import.meta.url));
const land=terrain(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
test('Điểm bắt đầu bơi Bến Hèn giữ đủ nước và xe ở trên bờ khi triều đổi',()=>{
  for(const hour of [5,8,11,18]){
    const p=createJourney('boi-ben-hen',hour);
    coastView(p,'boi-ben-hen',land);
    assert.equal(p.mode,'swim');
    assert.ok(p.suit&&p.clock.tide-land.height(p.x,p.z)>2);
    assert.equal(dist(p.bike,hen.stop),0);
    assert.ok(land.height(p.bike.x,p.bike.z)>p.clock.tide);
    const q=bather(land,hen,0,6,p.clock.tide);
    Object.assign(p,{x:q.x,z:q.z});
    let k=0,step;
    for(let i=0;i<60;i++){
      step={...q};
      k=giveWay(step,hen,land,p,k,1/60);
    }
    assert.ok(dist(step,p)>1.6);
    assert.ok(p.clock.tide-land.height(step.x,step.z)>1.2);
  }
});

test('Sóng dồn vào bờ, suy giảm ngoài khơi và giữ biên độ hữu hạn',()=>{
  const crests=[];
  for(const depth of [1.7,.8,.2]){
    let peak=-1,at;
    // Track the same crest, beginning after the previous wash on the sand.
    for(let k=70;k<=490;k++){
      const h=breaker(0,0,depth,k/100);
      assert.ok(Math.abs(h)<.38);
      assert.ok(Math.abs(breaker(0,0,6,k/100))<1e-6);
      if(h>peak){peak=h;at=k;}
    }
    crests.push(at);
  }
  assert.ok(crests[0]<crests[1]&&crests[1]<crests[2]);
});

test('Chân chạm cát để lại dấu, tạm dừng giữ nguyên dấu và nước dâng xóa dấu',()=>{
  const trail=sandTrail(),p=createJourney('bai-ben-hen',8);
  const flat={height:()=>.36};
  p.bareFeet=[{foot:{getWorldPosition:v=>v.set(1,.43,1)}}];
  p.speed=1;
  trail.update(p,flat);
  const mark=trail.prints.value[0];
  assert.equal(mark.w,1);
  p.speed=0;
  trail.update(p,flat);
  assert.equal(mark.w,1);
  p.clock.tide=.62;
  for(let i=0;i<10;i++){
    p.seconds+=.1;
    assert.ok(p.clock.tide+swell(1,1,p,flat)>.36);
    trail.update(p,flat);
  }
  assert.equal(mark.w,0);
});
