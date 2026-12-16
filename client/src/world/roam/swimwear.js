import {AnimationMixer,DoubleSide,MeshStandardMaterial,Skeleton} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {polishAvatar} from '../vangia/skin.js';
import {retarget} from './retarget';

function fabric(female,shorts){
  const m=new MeshStandardMaterial({side:DoubleSide,roughness:.49});
  m.customProgramCacheKey=()=>String(female)+'-'+shorts;
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 suit;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      suit=position;
    `);
    s.fragmentShader='varying vec3 suit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 navy=vec3(.009,.05,.097);
      vec3 panel=${female?'vec3(.88,.098,.083)':'vec3(.006,.455,.532)'};
      vec3 trim=vec3(.95,.81,.51);
      float x=abs(suit.x);
      ${shorts?`
        float hem=suit.y-${female?'.53':'.555'};
        diffuseColor.rgb=hem<.017?panel:hem<.026?trim:x>.153?panel:navy;
      `:`
        float chevron=suit.y-.53*x;
        diffuseColor.rgb=x>.627?navy:chevron>.19?panel:chevron>.145?trim:chevron>.087?panel:navy;
      `}
      diffuseColor.rgb*=.93+.07*sin(suit.y*642.)*sin(suit.x*619.);
    `);
  };
  return m;
}
export function actor(base,source,garment,female){
  const body=clone(base.scene),mixer=new AnimationMixer(body),owned=[];
  body.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
    if(/^Body_(Feet|Legs)/.test(o.name))o.visible=!!garment;
    if(['MAT_Hair','MAT_Skin'].includes(o.material.name)){
      o.material=o.material.clone();
      polishAvatar(o.material);
      owned.push(o.material);
    }
    if(!garment)return;
    if(/^(Bag|Shoes|Bottom)_/.test(o.name))o.visible=false;
    if(/^Top_/.test(o.name)){o.material=fabric(female,false);owned.push(o.material);}
  });
  if(garment){
    // Giữ ma trận liên kết gốc của quần. Bộ xương trên nhân vật đã lượng tử hóa theo từng món.
    const template=garment.scene.getObjectByName('Boardshorts');
    const shorts=template.clone();
    const bones=template.skeleton.bones.map(b=>body.getObjectByName(b.name));
    const skeleton=new Skeleton(bones,template.skeleton.boneInverses);
    shorts.bind(skeleton,template.bindMatrix);
    shorts.material=fabric(female,true);
    shorts.frustumCulled=false;shorts.castShadow=true;
    body.getObjectByName('Bottom_jeans').parent.add(shorts);
    owned.push(shorts.material,skeleton);
  }
  const clips=base===source?base.animations:[...base.animations,...retarget(source.scene,body,source.animations)];
  const actions=Object.fromEntries(clips.map(a=>[a.name,mixer.clipAction(a).setEffectiveWeight(0).play()]));
  return {body,mixer,actions,dispose:()=>owned.forEach(o=>o.dispose())};
}
