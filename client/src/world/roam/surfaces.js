// Gói pháp tuyến tiếp tuyến RG (Y+), độ nhám B, độ hạt A. Dữ liệu tuyến tính, khớp mép.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';
export function mineralMap(n){
  let seed=3271;
  const heights=new Float32Array(n*n),data=new Uint8Array(n*n*4);
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let k=1;k<=32;k*=2){
    const span=n/k,grid=Float32Array.from({length:span*span},rnd);
    for(let y=0;y<n;y++){
      const j=Math.floor(y/k)*span,l=(j+span)%grid.length,t=y%k/k;
      for(let x=0;x<n;x++){
        const a=Math.floor(x/k),b=(a+1)%span,u=x%k/k;
        heights[x+n*y]+=((grid[a+j]*(1-u)+grid[b+j]*u)*(1-t)+(grid[a+l]*(1-u)+grid[b+l]*u)*t-.5)*.36;
      }
    }
  }
  const byte=f=>Math.max(0,Math.min(255,Math.round(255*f)));
  for(let i=0;i<n*n;i++){
    const x=i%n,j=i-x,h=heights[i];
    const du=heights[j+(x+n-1)%n]-heights[j+(x+1)%n];
    const dv=heights[(i+n*n-n)%(n*n)]-heights[(i+n)%(n*n)];
    const len=Math.hypot(du,dv,.87);
    data[i*4]=byte(.5+.5*du/len);data[i*4+1]=byte(.5+.5*dv/len);
    data[i*4+2]=byte(.72-.34*h+.13*(rnd()-.5));data[i*4+3]=byte(.5+h*.73);
  }
  const tex=new DataTexture(data,n,n);
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=RepeatWrapping;
  tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}
// Tính tiếp tuyến theo hướng chiếu UV của từng mặt, kể cả nhà xoay theo đường.
export function relief(shader,u,strength,roughness){
  shader.uniforms.mineral=u.mineral;
  shader.fragmentShader='uniform sampler2D mineral;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(${roughness},.12,1.);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dp1=dFdx(-vViewPosition), dp2=dFdy(-vViewPosition);
      vec2 st1=dFdx(stoneUV), st2=dFdy(stoneUV);
      vec3 a1=cross(dp2,normal),a2=cross(normal,dp1);
      vec3 axisU=a1*st1.x+a2*st2.x,axisV=a1*st1.y+a2*st2.y;
      float inv=inversesqrt(max(1.e-12,max(dot(axisU,axisU),dot(axisV,axisV))));
      vec2 tilt=(stone.rg*2.-1.)*(${strength});
      normal=normalize(normal+inv*(axisU*tilt.x+axisV*tilt.y));
    `);
}
export function stucco(shader,u){
  for(const k of ['grain','night','wetness'])shader.uniforms[k]=u[k];
  shader.vertexShader='varying float finishTint; varying vec3 localPos,localN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localPos=position;localN=normal;
    finishTint=fract(sin(dot(instanceMatrix[3].xz,vec2(.751,1.217)))*895.2);
  `);
  shader.fragmentShader='uniform sampler2D grain; uniform float night,wetness; varying float finishTint; varying vec3 localPos,localN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 an=abs(localN);
    vec2 coord=an.y>.69?localPos.xz:an.x>an.z?localPos.zy:localPos.xy;
    vec2 stoneUV=coord*.48;
    vec4 stone=texture2D(mineral,stoneUV);
    float dirt=texture2D(grain,coord*.27).b;
    bool timber=vColor.r>vColor.g*2.1&&vColor.r<.49&&localPos.y<3.3;
    bool tile=abs(localPos.y-.3715)<.002&&an.y>.99;
    bool glass=distance(vColor.rgb,vec3(.01764,.05613,.06848))<.003;
    float rain=wetness*smoothstep(3.32,3.52,localPos.y);
    diffuseColor.rgb*=.65+.32*stone.a+.38*dirt;
    diffuseColor.rgb*=mix(.47,1.,smoothstep(.24,1.08,localPos.y+.45*dirt))*(1.-rain*.29);
    if(localPos.y>1.&&localPos.y<3.51&&an.y<.2&&vColor.r>.53&&vColor.g>.51){
      diffuseColor.rgb*=mix(vec3(.72,.93,.99),vec3(1.,.84,.63),finishTint);
      float salt=smoothstep(.19,.76,texture2D(grain,coord*vec2(1.92,.34)).a);
      diffuseColor.rgb*=1.-.21*salt*smoothstep(2.84,3.4,localPos.y);
    }
    if(timber){
      float vein=texture2D(grain,coord*vec2(.45,6.)+.049*dirt).b;
      diffuseColor.rgb*=.54+.87*vein;
    }
    if(tile){
      vec2 g=abs(fract(coord*2.)-.5);
      float edge=max(g.x,g.y),petal=length(g-.245);
      float pattern=smoothstep(.109,.125,petal)*(1.-smoothstep(.185,.203,petal));
      pattern=max(pattern,1.-smoothstep(.08,.1,length(g)));
      pattern=max(pattern,smoothstep(.42,.436,edge)*(1.-smoothstep(.458,.472,edge)));
      diffuseColor.rgb=mix(vec3(.65,.52,.34),vec3(.048,.191,.173),pattern)*(.77+.42*stone.a);
      diffuseColor.rgb*=1.-.64*smoothstep(.486,.5,edge);
      vec2 room=localPos.xz;
      float tea=length((room-vec2(-2.,.06))/vec2(1.57,1.23));
      float bed=length((room-vec2(2.54,-1.54))/vec2(1.21,1.57));
      float wall=min(3.32-abs(room.x),min(room.y+2.65,2.12-room.y));
      float ao=.56+.44*smoothstep(.0,.65,wall);
      ao*=.47+.53*smoothstep(.3,1.16,min(tea,bed));
      ao*=.46+.54*smoothstep(.0,.47,max(room.y+1.94,abs(room.x)-1.52));
      diffuseColor.rgb*=ao;
    }
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(glass)totalEmissiveRadiance+=night*vec3(.97,.416,.113);
    if(vColor.r>.99&&vColor.g>.55&&vColor.b<.46&&localPos.y>2.59&&length(localPos.xz)<.9)totalEmissiveRadiance+=vec3(.86,.46,.1)*(.38+night);
  `);
  relief(shader,u,'glass?.02:tile?.15:timber?.39:.69','(glass?.25:tile?.43:timber?.81:1.13)*stone.b-.47*rain');
}
