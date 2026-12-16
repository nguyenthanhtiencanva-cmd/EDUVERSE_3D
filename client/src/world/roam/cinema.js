import {MathUtils,Vector3} from 'three';
import {cafe} from './islandLife.js';
import {yard} from './household.js';
import {flotation} from './marine.js';

const wrist=new Vector3(),tip=new Vector3(),mouth=new Vector3();
export function supper(p,land,human,actor,spoon,camera,aim,rig){
  const age=p.meal.age;
  const sit=MathUtils.smoothstep(age,0,.97)*(1-MathUtils.smoothstep(age,6.28,7.3));
  const seat=yard(cafe,1.289,4.54),y=land.height(cafe.x,cafe.z);
  const yaw=cafe.yaw+Math.PI*.5;
  const height=y-.54-.385*sit;
  human.position.set(seat.x,height,seat.z);
  human.rotation.set(.09*Math.sin(Math.PI*sit),yaw,0,'YXZ');
  human.visible=true;
  const cam=yard(cafe,2.47+.21*Math.sin(age*.56),4.54+Math.max(1.52,1.12/camera.aspect));
  camera.position.set(cam.x,y+1.09-.13*sit,cam.z);
  const focus=yard(cafe,1.57,4.54);
  aim.set(focus.x,y+.56-.22*sit,focus.z);
  spoon.visible=sit>.91;
  if(!spoon.visible)return;
  actor.getObjectByName('Head').getWorldPosition(mouth);
  mouth.y+=.018;
  const bowl=yard(cafe,1.97,4.76);
  const bite=(.5-.5*Math.cos(2*Math.PI*age/2.64))**1.36;
  tip.set(bowl.x,y+.35,bowl.z);
  tip.lerp(mouth.addScaledVector(new Vector3(Math.sin(yaw),0,Math.cos(yaw)),.115),bite);
  const q=yard(cafe,1.74-.155*bite,4.724);
  wrist.set(q.x,y+.375+(mouth.y-y-.42)*bite,q.z);
  rig.reach(1,wrist);
  const off=yard(cafe,1.739,4.36);
  rig.reach(0,new Vector3(off.x,y+.293,off.z));
  wrist.lerp(tip,.095);
  spoon.position.copy(wrist);
  spoon.lookAt(tip);
  spoon.scale.z=Math.min(.38,wrist.distanceTo(tip));
}
export function crewView(p,human,camera,aim,rig,ropes){
  const t=p.trip,b=t.vessel,wave=flotation(b,p);
  const broad=['out','turn','return'].includes(t.phase),helm=broad&&t.manual;
  const deck=yard(b,helm?.81:.65+.44*t.net,helm?-3.96:-3.86);
  human.visible=true;
  const pull=t.phase==='haul'?Math.max(0,t.cool)*.48:0;
  human.position.set(deck.x,wave.y+.823+wave.pitch*1.81,deck.z);
  human.rotation.set(wave.pitch*.47+pull,b.yaw+(helm?0:1.44),wave.roll*.44,'YXZ');
  if(helm){
    for(let i=0;i<2;i++){
      const side=i?-1:1,a=b.bank*4.4;
      const hand=yard(b,.81+side*.214*Math.cos(a),-3.487);
      wrist.set(hand.x,wave.y+1.88+1.65*wave.pitch+side*.214*Math.sin(a),hand.z);
      rig.reach(i,wrist);
    }
  }
  if(t.net>.1){
    for(let i=0;i<2;i++){
      const side=(i?1:-1);
      const q=yard(b,1.09+.42*t.net-.23*pull,-3.86+side*.148);
      wrist.set(q.x,wave.y+1.79+pull,q.z);
      rig.reach(i,wrist);
      const end=yard(b,1.72+t.net*8.09,i?-1.74:-5.57);
      tip.set(end.x,wave.y+.19,end.z);
      const rope=ropes[i];
      rope.visible=true;rope.position.copy(wrist);
      rope.lookAt(tip);
      rope.scale.z=wrist.distanceTo(tip);
    }
  }
  const pan=broad?Math.sin(.33*t.age):0;
  const zoom=Math.max(1,.97/camera.aspect);
  const m=t.phase==='sort'||t.phase==='loaded';
  const cam=helm?yard(b,.38*zoom,-12.6*zoom):broad?yard(b,zoom*(7+3*pan),zoom*(-12+2*pan)):
    m?yard(b,4.9*zoom,-6.41*zoom):yard(b,6*zoom,-11.74*zoom);
  const target=helm?yard(b,0,5):broad?b:m?yard(b,.61,-3.01):yard(b,3.96,-2.4);
  camera.position.set(cam.x,wave.y+(helm?7.6:broad?5.81:m?3.51:7.36)*zoom,cam.z);
  aim.set(target.x,wave.y+(broad?.59:m?1.02:.1),target.z);
}
