import {AnimationClip,AnimationMixer,Quaternion,QuaternionKeyframeTrack,Vector3} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';

// Chép hướng từng đoạn xương, giữ chiều dài và trục nghỉ riêng của bộ xương MPFB.
export function retarget(source,target,clips){
  const ref=clone(source),mixer=new AnimationMixer(ref);
  const parts=[['Spine02','neck'],['neck','Head']];
  for(const side of ['Left','Right']){
    for(const [a,b] of [['Arm','ForeArm'],['ForeArm','Hand'],['UpLeg','Leg'],['Leg','Foot'],['Foot','ToeBase']]){
      parts.push([side+a,side+b]);
    }
  }
  const segments=parts.map(([a,b])=>{
    const start=target.getObjectByName(a);
    return {start,rest:start.quaternion.clone(),end:target.getObjectByName(b),a:ref.getObjectByName(a),b:ref.getObjectByName(b)};
  });
  function direction(a,b){
    return b.getWorldPosition(new Vector3()).sub(a.getWorldPosition(new Vector3())).normalize();
  }
  return clips.filter(c=>['Ride','Swim','Eat'].includes(c.name)).map(clip=>{
    const action=mixer.clipAction(clip).reset().play();
    const times=Array.from({length:33},(_,i)=>i*clip.duration/32);
    const values=segments.map(()=>[]);
    for(const time of times){
      mixer.setTime(time);
      segments.forEach(({start,end,rest,a,b},i)=>{
        start.quaternion.copy(rest);
        const parent=start.parent.getWorldQuaternion(new Quaternion());
        const rotation=new Quaternion().setFromUnitVectors(direction(start,end),direction(a,b));
        start.quaternion.copy(parent.clone().invert().multiply(rotation).multiply(parent).multiply(rest));
        values[i].push(...start.quaternion.toArray());
      });
    }
    action.stop();
    segments.forEach(({start,rest})=>start.quaternion.copy(rest));
    return new AnimationClip(clip.name,clip.duration,segments.map(({start},i)=>
      new QuaternionKeyframeTrack(start.name+'.quaternion',times,values[i])));
  });
}
