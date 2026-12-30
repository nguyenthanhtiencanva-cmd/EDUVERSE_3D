import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { detailBuilder } from './detailGeometry.js';

// Dựng trong hệ tọa độ nhân vật ở tư thế nghỉ, sau đó gắn cứng vào xương.
// Không chỉnh lưới hoặc vật liệu dùng chung của GLB.
export function outfit(body,role){
  body.updateMatrixWorld(true);
  const bone=body.getObjectByName(role==='seller'?'Spine':'Spine02');
  if(!bone)return;
  const {box,rod,tri,finish}=detailBuilder();
  // Đệm áo và túi có cạnh bo. Trộn các mảnh vào một lần vẽ theo xương.
  function padded(x,y,z,w,h,d,r,color){
    const geo=new RoundedBoxGeometry(w,h,d,2,r);
    geo.translate(x,y,z);
    const pos=geo.attributes.position;
    const at=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)];
    for(let i=0;i<pos.count;i+=3)tri(at(i),at(i+1),at(i+2),color);
    geo.dispose();
  }
  const cream='#fff5cd', tape='#303736',brass='#edb660',teal='#146466';
  if(role==='seller'){
    for(const i of [-1,1])rod([i*.095,1.287,.028],[.056,1.132,.127],.008,teal);
    box(.056,1.09,.13,.107,.076,.008,cream);
    box(.056,1.115,.137,.106,.02,.004,teal);
    box(.028,1.082,.137,.024,.03,.005,brass);
    for(const y of [1.09,1.078])box(.075,y,.137,.049,.004,.004,teal);
  }else if(role==='vest'){
    const h=body.worldToLocal(body.getObjectByName('Head').getWorldPosition(new Vector3())).y-.31;
    for(const i of [-1,1]){
      padded(.103*i,h,.108,.187,.395,.126,.042,'#ef6116');
      padded(.115*i,h+.18,.013,.148,.095,.286,.039,'#fb7723');
      for(const y of [.08,.13])box(i*.102,h+y,.175,.144,.03,.008,cream);
    }
    padded(0,h,-.103,.39,.39,.113,.048,'#ed5919');
    for(const i of [-1,1])box(i*.086,h+.09,-.164,.14,.056,.009,cream);
    for(const i of [-1,0,1])rod([i*.084,h-.17,-.161],[i*.084,h+.15,-.161],.002,'#c04819');
    for(const y of [h-.035,h-.142]){
      padded(0,y,.008,.406,.037,.345,.017,tape);
      box(0,y,.187,.065,.05,.02,'#191f20');
    }
  }else if(role==='pack'&&body.getObjectByName('Minh')){
    // Lightweight daypack, attached in the same local frame as the life jacket.
    const ochre='#cf762b',canvas='#173d46';
    padded(0,1.17,-.205,.303,.38,.162,.058,canvas);
    padded(0,1.2,-.231,.286,.323,.147,.057,ochre);
    padded(0,1.106,-.296,.238,.139,.069,.028,canvas);
    box(0,1.145,-.332,.20,.006,.005,brass);
    box(.079,1.133,-.336,.008,.025,.005,brass);
    box(0,1.269,-.308,.076,.036,.007,cream);
    for(const i of [-1,1]){
      const strap=[[.115,1.29,-.18],[.127,1.368,-.124],[.12,1.392,-.041],[.114,1.363,.034],
        [.11,1.286,.089],[.117,1.225,.095],[.136,1.157,.079],[.163,1.096,.024],
        [.161,1.054,-.102],[.13,1.045,-.18]];
      const point=(j,s)=>[(strap[j][0]+s*(j<6?.021:.015))*i,strap[j][1],strap[j][2]];
      for(let j=1;j<strap.length;j++){
        const a=point(j-1,-i),b=point(j-1,i),c=point(j,i),d=point(j,-i);
        tri(a,d,c,canvas);tri(a,c,b,canvas);
        rod(a,d,.003,canvas);rod(b,c,.003,canvas);
      }
      padded(.127*i,1.19,.091,.043,.021,.012,.004,brass);
    }
  }else{
    const bag=body.getObjectByName('Bag_backpack_1');
    if(!bag?.visible)return;
    bag.skeleton.update();
    const bounds=new Box3().setFromObject(bag);
    const h=bounds.getCenter(new Vector3()).y,z=bounds.min.z-.022;
    padded(0,h-.046,z+.003,.228,.158,.058,.024,teal);
    box(0,h+.013,z-.026,.212,.009,.005,brass);
    box(.078,h-.005,z-.033,.011,.037,.01,brass);
    for(const i of [-1,1]){
      box(i*.085,h-.079,z-.027,.025,.092,.008,tape);
      box(i*.085,h-.065,z-.033,.036,.027,.006,brass);
      box(i*.085,h-.065,z-.037,.026,.017,.005,tape);
    }
    box(0,h-.036,z-.03,.054,.035,.005,cream);
    for(let j=0;j<3;j++)box(0,h-.026-j*.009,z-.034,.022+j*.009,.005,.003,teal);
  }
  const gear=new Mesh(finish(),new MeshStandardMaterial({vertexColors:true,roughness:.73}));
  gear.name='VanGia_'+role;
  gear.castShadow=gear.receiveShadow=true;
  if(role==='vest'||body.getObjectByName('Minh'))gear.applyMatrix4(body.matrixWorld);
  bone.attach(gear);
  return ()=>{gear.removeFromParent();gear.geometry.dispose();gear.material.dispose();};
}
