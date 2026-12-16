import {MathUtils,Quaternion,Vector3} from 'three';

// Hai khớp giữ nguyên chiều dài cánh tay. Ghi lại tư thế của mixer trước khi hiệu chỉnh.
const v=()=>new Vector3();
export function reachRig(body){
  const joints=['Left','Right'].map(side=>['Arm','ForeArm','Hand'].map(n=>body.getObjectByName(side+n)));
  const saved=[];
  const origin=v(),axis=v(),bend=v(),elbow=v(),start=v(),dir=v(),to=v(),parent=new Quaternion(),swing=new Quaternion();
  function align(a,b,target){
    saved.push([a,a.quaternion.clone()]);
    a.getWorldPosition(start);
    b.getWorldPosition(dir).sub(start).normalize();
    to.copy(target).sub(start).normalize();
    a.parent.getWorldQuaternion(parent);
    swing.setFromUnitVectors(dir,to);
    swing.multiply(parent);
    swing.premultiply(parent.invert());
    a.quaternion.premultiply(swing).normalize();
  }
  function reach(index,target){
    const [a,b,c]=joints[index];
    a.getWorldPosition(origin);
    const l1=b.getWorldPosition(elbow).distanceTo(origin);
    const l2=c.getWorldPosition(start).distanceTo(elbow);
    axis.copy(target).sub(origin);
    const length=MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.001,l1+l2-.001);
    axis.normalize();
    const along=(l1*l1-l2*l2+length*length)/(2*length);
    bend.copy(elbow).sub(origin);
    bend.y-=.16;
    bend.addScaledVector(axis,-axis.dot(bend)).normalize();
    elbow.copy(origin).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
    align(a,b,elbow);
    align(b,c,target);
    c.getWorldPosition(target);
  }
  return {reach,restore(){
    for(const [joint,q] of saved)joint.quaternion.copy(q);
    saved.length=0;
  }};
}
