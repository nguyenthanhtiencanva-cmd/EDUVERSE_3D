import { MathUtils } from 'three';

// Đầu và cuối của mỗi lối đi đều có chỗ dừng. Điểm cuối ở dưới mái
// cho khách ngoài sân có thể đi tránh mưa mà không cắt qua tường.
export const PASSENGERS=[
  ['portGuidePha',4.45,43.56,Math.PI],
  ['tourist',-5.45,12,0,-5.45,36.5],
  ['portKhachDuLich',13.15,18,0,13.15,39],
  ['portGuideCano',-.86,43.6,Math.PI],
  ['touristFemale',8.2,40.98,.12],
  ['portKhachDuLich',-1.2,6,0,-1.2,24],
  ['portGuidePha',8.89,43.55,Math.PI],
  ['touristFemale',-16.3,31.5,Math.PI/2,-7.8,31.5],
  ['tourist',17.75,11.4,0,17.75,25.6],
  ['portKhachDuLich',.12,40.96,-.28],
  ['tourist',9.8,37.9,0,9.8,30.3],
  ['portKhachDuLich',-19.5,15,.1,-19.5,24.4],
  ['touristFemale',-2.82,16.5,0,-2.82,24.8],
  ['portKhachDuLich',21.18,39.46,-1.57,15.65,39.46],
  ['tourist',-10.7,37.6,0,null,null,'seat'],
  ['touristFemale',-13.3,34,0,null,null,'seat'],
  ['touristFemale',19.35,37.6,0,null,null,'seat'],
  ['tourist',21.95,41.2,0,null,null,'seat'],
];
export const crowdPositions={};
export const nearDoor=x=>Object.values(crowdPositions).some(({position:[px,,pz]})=>
  Math.abs(x-px)<3 && Math.abs(pz-27.7)<3.4);

export function movePassenger(state,route,dt,rain,player) {
  const [,x,z,,tx,tz]=route;
  if(tx==null)return false;
  const shelter=rain>.25 && z<22;
  if(shelter){state.back=false;state.wait=0;}
  if(state.wait>0){state.wait-=dt;return false;}
  const dx=(state.back?x:tx)-state.x, dz=(state.back?z:tz)-state.z;
  const distance=Math.hypot(dx,dz);
  if(distance<.015){
    if(!shelter){state.back=!state.back;state.wait=state.pause;}
    return false;
  }
  const angle=Math.atan2(dx,dz)-state.yaw;
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  state.yaw+=MathUtils.clamp(turn,-3.2*dt,3.2*dt);
  if(Math.abs(turn)>.5)return false;
  const step=Math.min(distance,dt*state.speed*(shelter?1.33:1));
  const nx=state.x+dx/distance*step,nz=state.z+dz/distance*step;
  if(player && Math.hypot(player[0]-nx,player[2]-nz)<.92 &&
    Math.hypot(player[0]-nx,player[2]-nz)<Math.hypot(player[0]-state.x,player[2]-state.z))return false;
  state.x=nx;state.z=nz;
  return true;
}

// Hai trục X cục bộ của đùi và đầu gối song song. Xoay ngược chiều
// để giữ cẳng chân thẳng khi hạ hông xuống ghế, vẫn giữ nhịp thở của thân.
export function seatPassenger(body){
  const hips=body.getObjectByName('Hips');
  // MPFB tourists face the opposite local Z. The rider's armature uses centimetres.
  const mpfb=hips.parent.name==='Root';
  const seatHeight=(mpfb?.602:.61)/hips.parent.scale.y;
  const knee=mpfb?1.27:-1.4;
  const bones=[];
  const bend=(name,angle)=>{
    const bone=body.getObjectByName(name);
    bones.push({bone,base:bone.quaternion.clone(),angle});
  };
  for(const side of ['Left','Right']){
    bend(side+'UpLeg',knee);
    bend(side+'Leg',-knee);
    bend(side+'Arm',.36);
    bend(side+'ForeArm',.87);
  }
  return (amount=1)=>{
    if(!amount)return;
    hips.position.y=MathUtils.lerp(hips.position.y,seatHeight,amount);
    for(const {bone,base,angle} of bones){
      bone.quaternion.slerp(base,amount);
      bone.rotateX(angle*amount);
    }
  };
}
