import {beachFinish,beachClips} from './beachMotion.js';
import {Color,AnimationMixer,DoubleSide,MeshStandardMaterial,Skeleton} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {polishAvatar} from '../vangia/skin.js';
import {retarget} from './retarget';

const colors=['#079aa7','#bc514d','#3568ba','#d68332','#4a9c74','#8757ac'];
function fabric(female,shorts,style){
  const m=new MeshStandardMaterial({side:DoubleSide,roughness:.49});
  m.customProgramCacheKey=()=>String(female)+'-'+shorts;
  m.onBeforeCompile=s=>{
    s.uniforms.panelColor={value:new Color(colors[style])};
    s.uniforms.cutStyle={value:style%3};
    s.vertexShader='varying vec3 suit;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      suit=position;
    `);
    s.fragmentShader='uniform vec3 panelColor; uniform float cutStyle; varying vec3 suit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 navy=vec3(.009,.05,.097);
      vec3 panel=panelColor;
      vec3 trim=vec3(.95,.81,.51);
      float x=abs(suit.x);
      ${shorts?`
        float hem=suit.y-${female?'.53':'.555'};
        diffuseColor.rgb=hem<.017?panel:hem<.026?trim:x>.153?panel:navy;
      `:`
        float chevron=cutStyle<.5?suit.y-.53*x:cutStyle<1.5?suit.y-.24*suit.x-.022*sin(12.*suit.x):.25-x*.57;
        diffuseColor.rgb=x>.627?navy:chevron>.19?panel:chevron>.145?trim:chevron>.087?panel:navy;
      `}
      float stitch=1.-smoothstep(.0009,.003,abs(x-.137+.013*sin(9.*suit.y)));
      float weave=sin(suit.y*642.)*sin(suit.x*619.)*(1.-smoothstep(.002,.01,length(fwidth(suit))));
      diffuseColor.rgb*=.97+.09*weave-.16*stitch+.044*cos(suit.y*103.+suit.x*17.);
    `);
  };
  return m;
}
export function actor(base,source,garment,female,style=female?1:0){
  const wet={line:{value:-100},amount:{value:0}};
  const body=clone(base.scene),mixer=new AnimationMixer(body),owned=[];
  body.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
    if(/^Body_(Feet|Legs)/.test(o.name))o.visible=!!garment;
    if(['MAT_Hair','MAT_Skin'].includes(o.material.name)){
      o.material=o.material.clone();
      polishAvatar(o.material);
      if(garment){
        const skin=o.material.name==='MAT_Skin';
        if(skin)o.material.color.multiplyScalar([1,1,.86,.97,.79,.9][style]);
        beachFinish(o.material,wet,skin);
      }
      owned.push(o.material);
    }
    if(o.material.name==='MAT_Minh'){
      o.material=o.material.clone();
      beachFinish(o.material,wet,true);
      owned.push(o.material);
    }
    if(!garment)return;
    if(/^(Bag|Shoes|Bottom)_/.test(o.name))o.visible=false;
    if(/^Top_/.test(o.name)){o.material=fabric(female,false,style);beachFinish(o.material,wet,false);owned.push(o.material);}
  });
  if(garment){
    // Giữ ma trận liên kết gốc của quần. Bộ xương trên nhân vật đã lượng tử hóa theo từng món.
    const template=garment.scene.getObjectByName('Boardshorts');
    const shorts=template.clone();
    const bones=template.skeleton.bones.map(b=>body.getObjectByName(b.name));
    const skeleton=new Skeleton(bones,template.skeleton.boneInverses);
    shorts.bind(skeleton,template.bindMatrix);
    shorts.material=fabric(female,true,style);
    beachFinish(shorts.material,wet,false);
    shorts.frustumCulled=false;shorts.castShadow=true;
    body.getObjectByName('Bottom_jeans').parent.add(shorts);
    owned.push(shorts.material,skeleton);
  }
  const clips=base===source?[...base.animations]:[...base.animations,...retarget(source.scene,body,source.animations)];
  if(garment)clips.push(...beachClips[Number(female)]);
  const actions=Object.fromEntries(clips.map(a=>[a.name,mixer.clipAction(a).setEffectiveWeight(0).play()]));
  return {body,mixer,actions,female,neck:female?1.37:1.46,wet,dispose:()=>owned.forEach(o=>o.dispose())};
}
