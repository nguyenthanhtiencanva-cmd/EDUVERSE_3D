import { DoubleSide, Mesh, MeshStandardMaterial } from 'three';
import { detailBuilder } from './detailGeometry.js';

// Gốc dựng tàu trong Blender ở mặt biển, mũi về +X. Trục ngang sau xuất là Z.
export function boatDetails(length, fishing, passengerGate=false) {
  const {box,rod,finish} = detailBuilder();
  const steel='#bfc9c8',white='#f3f0d8', marine='#143848', rubber='#202630', rope='#c69f68';
  const deck=fishing?2.12:1.32;
  const beam=fishing?2:1.6;
  for(const side of [-1,1]){
    const z=side*beam;
    // Lan can mũi, tay vịn, đệm chống va và dây buộc.
    const end=length*.22;
    const start=fishing?-length*.11:length*.2;
    const gate=passengerGate && side===-1;
    for(const y of [.31,.64]){
      rod([start,deck+y,z],[end,deck+y,z],.024,steel);
      const rail=t=>[end+(length*.49-end)*t,deck+y,z*(1-t)];
      if(gate){
        rod(rail(0),rail(.065),.024,steel);
        rod(rail(.39),rail(1),.024,steel);
      }else rod(rail(0),rail(1),.024,steel);
    }
    for(let i=0;i<5;i++){
      const t=gate && i===1 ? .39 : i/4,x=end+(length*.49-end)*t;
      rod([x,deck-.03,z*(1-t)],[x,deck+.64,z*(1-t)],.025,steel);
    }
    for(let i=0;i<4;i++){
      const x=(i*.17-.4)*length;
      rod([x,deck,z],[x,deck-.48,z*1.08],.02,rope);
      if(fishing){
        for(let j=0;j<10;j++){
          const t=j*Math.PI/5;
          const pt=a=>[x+Math.cos(a)*.255,deck-.7+Math.sin(a)*.255,z*1.08];
          rod(pt(t),pt(t+Math.PI/5),.095,rubber);
        }
      }else{
        rod([x,.39,z*1.09],[x,1.03,z*1.09],.117,white,.115,9);
        rod([x,.98,z*1.09],[x,1.09,z*1.09],.117,marine,.05,9);
      }
    }
    if (fishing) {
      box(-length*.3,3.21,1.414*side,length*.246,.66,.04,marine);
      for(let i=0;i<4;i++) box(length*(-.42+.08*i),3.21,1.45*side,.06,.7,.06,white);
      rod([-length*.43,deck,z],[length*.1,7.25,0],.019,rope);
      rod([length*.32,deck,z*.6],[length*.42,6.01,0],.017,rope);
      for(let i=0;i<4;i++)box(-length*.03+i*.49,2.32,side*1.06,.45,.4,.52,i%2?'#417477':'#c77c32');
    } else {
      for(let i=0;i<7;i++){
        const x=length*(-.293+i*.074);
        box(x,2.15,1.387*side,length*.073,.595,.012,i%2?'#245568':'#214c5e');
        box(x,2.39,1.398*side,length*.072,.069,.013,'#64899a');
      }
      for(let i=0;i<=7;i++)box(length*(-.33+i*.074),2.16,1.411*side,.076,.71,.052,white);
      rod([-length*.38,2.77,side*1.47],[length*.25,2.77,side*1.47],.048,marine);
      box(-length*.07,1.66,1.37*side,length*.55,.089,.044,'#1d7792');
      box(length*.224,2.18,side*.64,.1,.78,1.2,'#174358');
      rod([-length*.22,2.91,side*1.12],[-length*.12,3.48,0],.032,steel);
      box(-length*.12,3.02,side*.89,2.25,.18,.84,'#e0deca');
    }
  }
  if(fishing) {
    rod([length*.1,7.32,0],[length*.445,6.13,0],.025,rope);
    rod([-length*.3,4.1,0],[-length*.3,5.9,0],.037,steel);
    box(-length*.3,5.46,0,.2,.15,1.18,white);
  } else {
    rod([-length*.12,2.89,0],[-length*.12,4.27,0],.038,steel);
    box(-length*.12,3.61,0,.36,.16,1.44,white);
    box(-length*.12,4.22,0,.135,.16,.12,'#e95433');
    box(-length*.365,2.1,0,.14,1.46,1.06,marine);
    for(let j=0;j<3;j++)box(-length*.373,2.25,.28*(j-1),.16,.49,.22,'#7299aa');
  }
  return finish();
}

export function attachVesselDetails(node, pivot) {
  const fish=node.name.startsWith('Tau_ca_');
  if(!fish && !/^Tau_(Vinh_Thuc|Khanh_Hai)/.test(node.name)) return;
  const length=fish ? node.scale.x*2 : node.name==='Tau_Khanh_Hai'?11:13;
  const fittings=new Mesh(boatDetails(length,fish,node.name==='Tau_Vinh_Thuc_08'), new MeshStandardMaterial({
    vertexColors:true, side:DoubleSide, roughness:.52,
  }));
  fittings.name='Fittings_'+node.name;
  fittings.position.set(fish?0:.3,fish?-3.75:-1.465,0).applyQuaternion(node.quaternion).add(node.position);
  fittings.quaternion.copy(node.quaternion);
  fittings.castShadow=fittings.receiveShadow=true;
  pivot.add(fittings);
}
