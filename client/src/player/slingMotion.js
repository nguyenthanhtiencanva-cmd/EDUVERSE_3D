import {MathUtils, Quaternion, Vector3} from 'three';
import {minhRun} from './minhRun.js';

export function slingClips(animations, scene, withPack=true){
  return animations.map(clip=>{
    if(clip.name==='Run')return minhRun(clip,scene);
    if(!withPack||clip.name!=='Walk')return clip;
    // Ease the shoulder forward on the walk to clear the bag. Both axes
    // are in the parent bone's local space on Minh's rig.
    const moved=clip.clone();
    function rotate(name,axis,angle){
      const track=moved.tracks.find(t=>t.name===name+'.quaternion');
      const turn=new Quaternion(),pose=new Quaternion();
      axis.normalize();
      track.times.forEach((t,i)=>{
        const cycle=Math.cos(2*Math.PI*(t/clip.duration-.74));
        const amount=MathUtils.smoothstep(cycle,-.34,.65);
        turn.setFromAxisAngle(axis,angle*amount);
        pose.fromArray(track.values,4*i).premultiply(turn).normalize().toArray(track.values,4*i);
      });
    }
    rotate('RightShoulder',new Vector3(.07,1,.025),.26);
    rotate('RightArm',new Vector3(.63,.76,.14),.26);
    return moved;
  });
}
