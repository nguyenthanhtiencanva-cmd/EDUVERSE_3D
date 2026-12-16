// Tọa độ tư thế nghỉ giúp hạt da và hướng sợi bám theo đầu khi quay.
export function polishAvatar(material) {
  const kind=material.name==='MAT_Hair'?'HAIR':material.name==='MAT_Skin'?'SKIN':
    material.name.startsWith('MAT_Body_')?'PORTRAIT':null;
  if(!kind)return;
  const before=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-port-detail-'+kind;
  material.metalness=0;
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    const header='varying vec3 surfaceRest;\n';
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsurfaceRest=position;');
    shader.fragmentShader='#define PORT_'+kind+'\n'+header+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float skinMask=0.,hairMask=0.;
      vec3 q=surfaceRest;
      #ifdef PORT_PORTRAIT
        float head=smoothstep(faceParams.y-.09,faceParams.y+.01,q.y);
        float dark=1.-smoothstep(.035,.112,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        float scalp=smoothstep(.057,.09,abs(q.x)) + smoothstep(faceParams.x+.029,faceParams.x+.086,q.y)
          + 1.-smoothstep(faceParams.w-.045,faceParams.w,q.z);
        hairMask=head*dark*min(1.,scalp);
        skinMask=head*(1.-dark)*smoothstep(.016,.09,diffuseColor.r-diffuseColor.b);
        q*=6.3;
      #elif defined(PORT_SKIN)
        skinMask=1.; q*=6.3;
      #else
        hairMask=1.;
      #endif
      float arc=atan(q.x,q.z+.0001)+.16*q.y+.11*sin(q.y*2.7+q.x);
      float strand=sin(arc*67.+1.8*sin(arc*19.))*.6+.4*sin(arc*146.+q.y*3.);
      strand*=1.-smoothstep(.006,.045,fwidth(arc));
      float pores=fract(sin(dot(floor(q*155.),vec3(7.1,13.1,17.8)))*932.3)-.5;
      pores*=1.-smoothstep(.004,.025,length(fwidth(q)));
      diffuseColor.rgb*=1.+hairMask*(.16+.32*strand)+skinMask*.063*pores;
      roughnessFactor=mix(roughnessFactor,.54+.12*pores,skinMask);
      roughnessFactor=mix(roughnessFactor,.39+.105*strand,hairMask);
      vec3 tangentDetail=vec3(.13*hairMask*strand,.04*skinMask*pores,0.);
      normal=normalize(normal+mat3(viewMatrix)*tangentDetail);
    `).replace('#include <opaque_fragment>',`
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      vec3 scatter=diffuseColor.rgb*vec3(.175,.089,.052)*skinMask;
      outgoingLight+=scatter*(.28+edge)+hairMask*vec3(.058,.046,.036)*(.38+edge)*(.85+.5*strand);
      #include <opaque_fragment>`);
  };
}
