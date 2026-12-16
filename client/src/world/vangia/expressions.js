import { MathUtils, Vector3, Vector4 } from 'three';
import { polishAvatar } from './skin.js';

// Mốc đo trên thân Meshy ở tư thế nghỉ, trước khi khung xương biến đổi đỉnh.
// Tọa độ Y của mắt, Y của miệng, nửa khoảng cách hai mắt, Z tối thiểu.
const woman = [.825,.744,.039,.072];
const fisherman = [.804,.721,.038,.061];
export const LANDMARKS = {
  Body_guest:[.824,.749,.038,.135], Body_vendor:woman, Body_pha:woman,
  Body_dock:fisherman, Body_angler:fisherman, Body_cano:[.846,.762,.038,.052],
};

export function expressionAt(target,time,phase,near,elapsed=-1) {
  const period = 3.4+phase*.26;
  const cycle = (time+phase*1.5)%period;
  const blink = MathUtils.smoothstep(cycle,0,.084)*(1-MathUtils.smoothstep(cycle,.097,.213));
  const speaking = elapsed>=0 && elapsed<2.8;
  const syllable = speaking ? Math.max(0,Math.sin(23*elapsed)+.42*Math.sin(31*elapsed)) : 0;
  target.set(blink,near ? .74+.12*Math.sin(2.3*time+phase) : .12, Math.min(1,syllable)*.85);
}

// Biến đổi vị trí đỉnh ở tư thế nghỉ rồi mới áp dụng skinning. Giữ UV và xương gốc.
export function addExpression(body,profile=body.name,role=null) {
  const landmarks=LANDMARKS[profile];
  if (!landmarks) return null;
  const params = new Vector4(...landmarks), state = new Vector3(), target = new Vector3();
  const detail=new Vector4();
  // Dùng cùng lưới cho cư dân nhưng thay dáng hàm và màu áo theo vai.
  const identity=role==='chef'?1:role==='vendor'?-1:0;
  const material = body.material;
  const previous=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-vangia-face';
  material.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    shader.uniforms.islandRole={value:identity};
    shader.uniforms.faceParams={value:params};
    shader.uniforms.expression={value:state};
    shader.uniforms.faceMotion={value:detail};
    const header=`
      uniform float islandRole;
      uniform vec4 faceParams;
      uniform vec3 expression;
      uniform vec4 faceMotion;
      varying vec3 restFace;
    `;
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      restFace = position;
      float faceMask = smoothstep(faceParams.w, faceParams.w+.02, position.z);
      vec2 lip = vec2(abs(position.x),position.y-faceParams.y);
      vec2 eye = vec2(lip.x-faceParams.z,position.y-faceParams.x);
      float mouthMask = 1.-smoothstep(.012,.057,length(lip*vec2(.93,1.23)));
      float corner = smoothstep(.002,.03,lip.x);
      float chin = smoothstep(-.108,-.068,lip.y)*(1.-smoothstep(.019,.082,lip.y));
      transformed.x += islandRole*position.x*.081*chin*(1.-smoothstep(.081,.133,lip.x));
      transformed.x += faceMask*mouthMask*position.x*.145*expression.y;
      transformed.y += faceMask*mouthMask*(.011*corner*expression.y-
        .008*expression.z*(1.-smoothstep(-.012,.006,lip.y)));
      float lid = (1.-smoothstep(.006,.027,length(eye*vec2(.74,1.))))*faceMask;
      transformed.y -= lid*(eye.y+.004)*.62*expression.x;
      transformed.y += lid*.002*expression.y;
      float brow=faceMask*(1.-smoothstep(.009,.028,length((eye-vec2(0.,.028))*vec2(.65,1.31))));
      float cheek=faceMask*(1.-smoothstep(.01,.041,length(eye+vec2(-.013,.041))));
      float jaw=faceMask*(1.-smoothstep(.025,.083,lip.x))*
        smoothstep(-.103,-.065,lip.y)*(1.-smoothstep(-.018,.004,lip.y));
      transformed.y+=.0045*brow*faceMotion.z+.003*cheek*expression.y-.004*jaw*expression.z;
      transformed.z+=faceMask*mouthMask*.009*faceMotion.x+.002*cheek*expression.y;
      transformed.x+=faceMask*mouthMask*position.x*(.16*faceMotion.y-.27*faceMotion.x);
      transformed.x+=.0019*lid*faceMotion.w*(1.-expression.x);
    `);
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(abs(islandRole)>.5 && restFace.y<faceParams.y-.076) {
        float cloth=smoothstep(.14,.24,restFace.y)*(1.-smoothstep(.555,.66,restFace.y));
        vec3 fabric=diffuseColor.rgb;
        float luma=dot(fabric,vec3(.2126,.7152,.0722));
        // Laisser les mains et le cou à leur couleur d'origine.
        cloth*=1.-smoothstep(.04,.14,fabric.r-fabric.b);
        vec3 dye=islandRole>0.?vec3(2.18,.36,.26):vec3(.12,.69,.58);
        diffuseColor.rgb=mix(fabric,luma*dye,cloth*.89);
      }
      if (restFace.z>faceParams.w && abs(restFace.x)<.082 && restFace.y>faceParams.y-.04 && restFace.y<faceParams.x+.032) {
        vec2 eye = vec2(abs(restFace.x)-faceParams.z,restFace.y-faceParams.x);
        float lid = 1.-smoothstep(.012,.021,length(eye*vec2(.74,1.36)));
        vec3 skin = faceParams.x<.81 ? vec3(.49,.236,.134) : vec3(.78,.516,.396);
        float line = 1.-smoothstep(.001,.003,abs(eye.y+ .0015-6.*eye.x*eye.x));
        diffuseColor.rgb = mix(diffuseColor.rgb,skin*(.97-.69*line),lid*expression.x);
        float catchlight = 1.-smoothstep(.0007,.0024,length(eye-vec2(-.001+.001*faceMotion.w,.0025)));
        diffuseColor.rgb += vec3(.68)*catchlight*(1.-expression.x);
        vec2 lips = vec2(restFace.x,restFace.y-faceParams.y);
        float height=.0015+.004*expression.z;
        float open = 1.-smoothstep(height,height+.0025,abs(lips.y+.001));
        float width=.028+.004*faceMotion.y-.008*faceMotion.x;
        diffuseColor.rgb *= 1.-.76*expression.z*open*(1.-smoothstep(.008,width,abs(lips.x)));
        diffuseColor.rgb *= mix(vec3(1.),vec3(1.05,.89,.91),1.-smoothstep(0.,.032,length(lips*vec2(.72,1.45))));
      }
    `);
  };
  polishAvatar(material);
  return (dt,time,phase,near,elapsed,level)=>{
    expressionAt(target,time,phase,near,elapsed);
    if (level!==undefined) target.z=level?.open??level;
    if(level?.mood==='pleased')target.y=1;
    if(level?.mood==='thinking')target.y=.23;
    if(level?.mood==='rest'){target.x=1;target.y=0;}
    detail.x=MathUtils.damp(detail.x,level?.round??0,21,dt);
    detail.y=MathUtils.damp(detail.y,level?.spread??0,19,dt);
    const brow=(level?.mood==='thinking'?.49:0)+(near ? .27 : .04)+target.z*.68+.12*Math.sin(time*2.4+phase);
    detail.z=MathUtils.damp(detail.z,brow,7,dt);
    const glance=Math.sin(Math.floor(time*1.33+phase)*7.34+phase);
    detail.w=MathUtils.damp(detail.w,glance*(near ? .4 : 1),14,dt);
    state.x=target.x;
    state.y=MathUtils.damp(state.y,target.y,5,dt);
    state.z=MathUtils.damp(state.z,target.z,22,dt);
  };
}
