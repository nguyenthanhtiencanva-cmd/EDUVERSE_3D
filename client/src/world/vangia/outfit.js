import { Box3, CatmullRomCurve3, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { detailBuilder } from './detailGeometry.js';

// Inner and outer edges of one padded strap in Minh's rest pose (metres).
// Start on the back panel, contour the collar, then turn under the arm at the waist.
const harness=[
  [.079,1.254,-.207, .128,1.255,-.207],
  [.077,1.389,-.146, .122,1.371,-.145],
  [.080,1.432,-.109, .124,1.413,-.108],
  [.082,1.451,-.064, .126,1.431,-.064],
  [.083,1.435,-.018, .127,1.418,-.018],
  [.084,1.400, .023, .128,1.388, .013],
  [.083,1.348, .062, .127,1.343, .049],
  [.080,1.286, .091, .124,1.286, .080],
  [.079,1.243, .099, .121,1.243, .084],
  [.086,1.199, .096, .119,1.205, .074],
  [.099,1.153, .087, .121,1.170, .067],
  [.125,1.116, .065, .140,1.138, .045],
  [.159,1.084, .012, .161,1.112, .001],
  [.160,1.063,-.044, .159,1.090,-.047],
  [.141,1.046,-.104, .141,1.073,-.104],
  [.096,1.040,-.210, .096,1.067,-.210],
];

function rightStrap(){
  const {quad,finish}=detailBuilder();
  const inside=new CatmullRomCurve3(harness.map(r=>new Vector3().fromArray(r)));
  const outside=new CatmullRomCurve3(harness.map(r=>new Vector3().fromArray(r,3)));
  // In Minh's bind pose the wearer's right shoulder is on the negative X side.
  let previous;
  for(let j=0;j<=60;j++){
    const t=j/60,a=inside.getPoint(t),b=outside.getPoint(t);
    const up=inside.getTangent(t).cross(b.clone().sub(a)).normalize();
    const buckle=j>=35&&j<=37;
    const lining=j<36?-.009:-.006;
    const thickness=buckle?.013:j<26?.006:j<36?.009:.004;
    const point=(k,h)=>{
      const v=a.clone().lerp(b,k).addScaledVector(up,h);
      return [-v.x,v.y,v.z];
    };
    const row=[point(0,lining),point(0,thickness),point(.085,thickness+.001),
      point(.915,thickness+.001),point(1,thickness),point(1,lining)];
    if(previous)for(let i=0;i<row.length;i++){
      const next=(i+1)%row.length;
      const color=buckle?'#df792c':i===2?'#102438':i===1||i===3?'#456277':'#0c1726';
      quad(previous[i],previous[next],row[next],row[i],color);
    }
    previous=row;
  }
  return finish();
}

// Rounded panels in pack space, shared with the limb clearance test.
export const slingShell={
  x:-.051, y:1.13, tilt:.313,
  panels:[
    [0,0,-.236,.238,.34,.145,.055,'#14283d'],
    [.014,-.023,-.154,.175,.253,.055,.026,'#101d2d'],
    [0,.006,-.262,.222,.313,.132,.048,'#274460'],
    [0,-.055,-.322,.209,.145,.052,.024,'#eb7126'],
  ],
};

// The pack pivots below the right shoulder. Rotate the shell, keeping the
// padded strap in its own anatomical frame and binding its ends into the bag.
function slingGeometry(shell){
  shell.rotateZ(slingShell.tilt).translate(slingShell.x,slingShell.y,0);
  const strap=rightStrap();
  const combined=mergeGeometries([strap,shell]);
  const strapCount=strap.attributes.position.count;
  shell.dispose();
  strap.dispose();
  return {geometry:combined,strapCount};
}

// Use the existing GLB skeleton and its quantised bind space. The bag remains
// rigid on the spine while the single strap follows the right shoulder and chest.
function fitPack(gear,body,anchor,skeleton,strapCount){
  const index=name=>skeleton.bones.findIndex(b=>b.name===name);
  const base=index(anchor.name),chest=index('Spine01'),neck=index('neck');
  const right=index('RightShoulder'),hips=index('Hips');
  const pos=gear.geometry.attributes.position,ids=[],weights=[];
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),z=pos.getZ(i);
    const free=i<strapCount?MathUtils.smoothstep(z,-.172,-.11):0;
    const upper=MathUtils.smoothstep(y,1.16,1.37);
    const shoulder=free*.73*upper;
    const end=free*(y>1.3?.21*MathUtils.smoothstep(y,1.37,1.44):.32*(1-MathUtils.smoothstep(y,1.12,1.235)));
    const torso=free*(.18+.21*MathUtils.smoothstep(y,1.10,1.22))*(1-upper);
    ids.push(base,chest,right,y>1.3?neck:hips);
    weights.push(1-shoulder-end-torso,torso,shoulder,end);
  }
  gear.geometry.setAttribute('skinIndex',new Uint16BufferAttribute(ids,4));
  gear.geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  const bind=skeleton.boneInverses[base].clone().invert()
    .multiply(anchor.matrixWorld.clone().invert()).multiply(body.matrixWorld);
  anchor.add(gear);
  gear.bind(skeleton,bind);
  gear.updateMatrixWorld(true);
  gear.frustumCulled=false;
}

// Dựng phụ kiện trong hệ tọa độ của nhân vật ở tư thế nghỉ.
// Không chỉnh lưới hoặc vật liệu dùng chung của GLB.
export function outfit(body,role){
  body.updateMatrixWorld(true);
  const bone=body.getObjectByName(role==='seller'?'Spine':'Spine02');
  if(!bone)return;
  const daypack=role==='pack'&&body.getObjectByName('Minh');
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
  }else if(daypack){
    // Compact daypack with a contrasting zip pocket, pull loops and reflective tabs.
    const canvas='#14283d';
    for(const panel of slingShell.panels)padded(...panel);
    box(0,-.017,-.349,.16,.006,.004,canvas);
    box(.063,-.028,-.353,.008,.026,.005,cream);
    for(const x of [-.036,.036]){
      rod([x,.157,-.23],[x*.71,.195,-.23],.007,canvas);
      box(x,.043,-.33,.011,.009,.004,'#91d3df');
    }
    rod([-.026,.195,-.23],[.026,.195,-.23],.007,canvas);
    for(const dy of [0,.014]){
      const band=(x,h)=>[x,.077+dy+h,-.33];
      for(const s of [-1,1]){
        rod(band(0,0),band(.022*s,.008*s),.0037,cream);
        rod(band(.022*s,.008*s),band(.036*s,.004*s),.0037,cream);
      }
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
  const Gear=daypack?SkinnedMesh:Mesh;
  const {geometry,strapCount}=daypack?slingGeometry(finish()):{geometry:finish()};
  const gear=new Gear(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.73}));
  gear.name='VanGia_'+role;
  gear.castShadow=gear.receiveShadow=true;
  if(daypack)fitPack(gear,body,bone,daypack.skeleton,strapCount);
  else{
    if(role==='vest'||body.getObjectByName('Minh'))gear.applyMatrix4(body.matrixWorld);
    bone.attach(gear);
  }
  return ()=>{gear.removeFromParent();gear.geometry.dispose();gear.material.dispose();};
}
