import { atmosphereGLSL } from './atmosphere.js';

// Dùng tọa độ mét sau khi giải lượng tử GLB. Các mặt gộp trong Blender không cùng UV.
const families = [
  [/^MAT_Da_sanh$/, 'TERRAZZO', .29],
  [/^MAT_Sanh$/, 'JOINERY', .53],
  [/^MAT_(Be_tong|Da_ke|Ghe_da)/, 'STONE', .83],
  [/^MAT_Gach_lat/, 'PAVING', .73],
  [/^MAT_Mat_duong/, 'ROAD', .92],
  [/^MAT_Kinh$/, 'GLASS', .17],
  [/^MAT_(Co_doi|La_cay)/, 'GREEN', .92],
  [/^MAT_(Thep|Mai_ton|Container_|Cau_|Coc_neo)/, 'COATED', .46],
  [/^MAT_(Son_trang|Tuong_|Mang_hong|Mai_bat)/, 'PAINT', .77],
];
const palette = {
  MAT_Be_tong:'#a59e92', MAT_Be_tong_cu:'#796f61', MAT_Gach_lat:'#c2af92',
  MAT_Co_doi:'#5d754b', MAT_La_cay_nhat:'#628245', MAT_Thep:'#9aa7a9',
};

const header = /* glsl */`
varying vec3 pierPos;
uniform vec3 feet[FOOT_COUNT];
${atmosphereGLSL}
// Bề rộng mạch lát tính bằng mét. Khử răng cưa theo kích thước điểm ảnh.
float seam(vec2 p,vec2 scale,float radius){
  vec2 d = abs(fract(p/scale+.5)-.5)*scale;
  vec2 aa = max(fwidth(p),vec2(.0001));
  vec2 line = (1.-smoothstep(vec2(0.),aa+radius,d))*min(vec2(1.),radius*2./aa);
  return max(line.x,line.y);
}
`;
const finish = /* glsl */`
vec3 p = pierPos;
vec3 nw = inverseTransformDirection(normal,viewMatrix);
vec3 viewDir = normalize(cameraPosition-p);
vec2 uv = abs(nw.y)>.68 ? p.xz : vec2(abs(nw.z)>.68?p.x:p.z,p.y);
vec4 broad = texture2D(grain,uv*.058);
vec4 fine = texture2D(grain,uv*.67);
float grit = fine.a-.5;
float stain = broad.b-.5;
float pores = fine.b-.5;
float wear = stain*.5+pores*.33+grit*.3;
roughnessFactor = clamp(roughnessFactor+wear*.46,.06,1.);
float wetFilm = 0.;
#if defined(STONE) || defined(PAVING) || defined(ROAD) || defined(TERRAZZO)
  diffuseColor.rgb *= .93+wear;
  vec3 bump = vec3(fine.r-.5,0.,fine.g-.5);
  normal = normalize(normal + mat3(viewMatrix)*bump*.16);
  #ifdef TERRAZZO
    float tile=seam(uv,vec2(1.15),.005);
    float rimLine=abs(abs(p.x-4.)-5.4);
    float aggregate=smoothstep(.76,.93,texture2D(grain,uv*.24).a);
    diffuseColor.rgb *= (1.-.53*tile-.23*aggregate);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.185,.191),1.-smoothstep(.09,.11,rimLine));
    roughnessFactor=.26+.1*wear+.28*tile;
    normal=normalize(normal-mat3(viewMatrix)*bump*.135);
  #elif defined(STONE)
    float joint = seam(uv+vec2(0.,1.),vec2(3.,2.5),.013);
    diffuseColor.rgb *= 1.-.56*joint;
    // Vệt nước và rêu bám ở chân kè.
    float tide = 1.-smoothstep(-3.36,-2.47,p.y+.32*stain+.09*pores);
    diffuseColor.rgb *= mix(vec3(1.),vec3(.27,.40,.34),tide);
    roughnessFactor -= tide*.34;
    if(nw.y>.8 && p.y < -2.43 && p.z < -26. && p.z > -36.) {
      float edge = min(20.-abs(p.x-6.),5.-abs(p.z+31.));
      float stripe = (1.-smoothstep(.045,.066,abs(edge-.52)))*smoothstep(.22,.52,fine.b);
      stripe *= step(1.85,abs(p.x-6.))+step(31.,-p.z);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.86,.45,.046)*(.94+wear),min(1.,stripe));
      diffuseColor.rgb *= .62+.38*smoothstep(.0,1.5,edge+stain*.5);
    }
    if(nw.y>.8 && p.z<0. && p.z>-26. && abs(p.x-6.)<1.8) {
      diffuseColor.rgb *= .6+.4*smoothstep(0.,.44,1.8-abs(p.x-6.));
    }
  #elif defined(PAVING)
    vec2 block = vec2(.84,.56);
    vec2 q = uv+vec2(.42*mod(floor(uv.y/block.y),2.),0.);
    float stone = texture2D(grain,(floor(q/block)+.5)/256.).a;
    diffuseColor.rgb *= (.87+.24*stone)*(1.-.64*seam(q,block,.008));
    float border = abs(fract(uv.x/5.04+.5)-.5);
    diffuseColor.rgb *= 1.-.29*(1.-smoothstep(.032,.036,border));
  #else
    diffuseColor.rgb *= .89+pores*.46+grit*.53;
  #endif
  // Bóng tiếp xúc dưới chân người chơi và cư dân, kể cả khi lên cầu dốc.
  #ifndef TERRAZZO
    if(nw.y>.75 && !(p.x>-26. && p.x<34. && p.z>22. && p.z<50.)){
      wetFilm=wetness*(.34+.66*smoothstep(.35,.62,broad.b+.19*pores));
      roughnessFactor=mix(roughnessFactor,.09+.15*fine.b,wetFilm);
      diffuseColor.rgb*=1.-.43*wetFilm;
    }
  #endif
  for(int i=0;i<FOOT_COUNT;i++){
    vec3 offset = p-feet[i];
    float r2 = dot(offset,offset);
    diffuseColor.rgb *= 1.-.54*exp(-r2*8.);
  }
#elif defined(JOINERY)
  float timber=smoothstep(.045,.17,diffuseColor.r-diffuseColor.g);
  vec4 fibers=texture2D(grain,uv*vec2(.8,.037)+.012*broad.r);
  diffuseColor.rgb*=1.+timber*(fibers.b-.5)*1.24;
  roughnessFactor=mix(.44,.51+.32*(fibers.b-.5),timber);
  normal=normalize(normal+mat3(viewMatrix)*vec3(fibers.r-.5,0.,fibers.g-.5)*timber*.09);
#elif defined(GREEN)
  vec2 q = p.xz + p.y*vec2(.43,.76);
  float landscape = texture2D(grain,q*.0023).b;
  diffuseColor.rgb *= (.64+.68*landscape+stain+grit*.31) * mix(vec3(.64,.85,.87),vec3(1.21,1.,.95),broad.b);
#elif defined(COATED)
  diffuseColor.rgb *= .89+.45*wear;
#elif defined(PAINT)
  diffuseColor.rgb *= .97+.32*wear-.2*(1.-smoothstep(.0,1.,p.y+pores*.38));
#endif
`;

const sheen = /* glsl */`
#ifdef TERRAZZO
  vec3 bounced=reflect(-viewDir,nw);
  vec2 patchPos=p.xz+bounced.xz*(4.75-p.y)/max(.06,bounced.y);
  float strip=abs(fract((patchPos.x+19.65)/3.15+.5)-.5);
  float reflectedLamp=(1.-smoothstep(.0,.19,strip))*(1.-smoothstep(4.,11.,abs(patchPos.y-38.)));
  outgoingLight+=vec3(1.,.87,.68)*.145*reflectedLamp;
#endif
#ifdef JOINERY
  outgoingLight+=diffuseColor.rgb*vec3(.23,.193,.145);
#endif
if(wetFilm>.01){
  vec3 reflected = skyLight(reflect(-viewDir,nw));
  outgoingLight=mix(outgoingLight,reflected,wetFilm*(.1+.48*pow(1.-clamp(dot(viewDir,nw),0.,1.),3.)));
}
#if defined(GLASS) || defined(COATED)
  vec3 ray = reflect(-viewDir,nw);
  float rim = pow(1.-clamp(dot(nw,viewDir),.0,1.),4.);
  vec3 environment = mix(deep,skyLight(ray),smoothstep(-.06,.035,ray.y));
  #ifdef GLASS
    vec2 pane = vec2(uv.x-2.,uv.y-.2);
    float split = seam(pane,vec2(1.5,2.1),.024);
    float room = texture2D(grain,(floor(pane/vec2(3.,4.2))+.5)/256.).a;
    vec2 inside = fract((pane-vec2(viewDir.x,viewDir.y)*.6)/vec2(3.,4.2));
    float lamp = smoothstep(.87,.9,inside.y)*(1.-smoothstep(.92,.94,inside.y));
    lamp *= smoothstep(.06,.13,inside.x)*(1.-smoothstep(.87,.94,inside.x));
    vec3 warm = vec3(1.,.55,.22)*(.06+dusk*.54+night)*(.08+room*.27+1.65*lamp);
    vec3 sky = environment*vec3(.45,.72,.83)*(.23+.1*room+.42*rim);
    outgoingLight = (outgoingLight*.48 + sky + warm)* (1.-.82*split);
  #else
    outgoingLight += environment*(.042+.25*rim);
  #endif
#endif
`;

// GLB được lưu đệm giữa các lần tham quan. Chỉ thay vật liệu trên bản sao tại cảng.
export function dressPort(scene, uniforms) {
  const originals = new Map();
  scene.traverse(mesh=>{
    if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
    const source = mesh.material;
    const family = families.find(([re])=>re.test(source.name));
    if (!family) return;
    const [,kind,roughness] = family;
    const material = source.clone();
    if (palette[source.name]) material.color.set(palette[source.name]);
    material.roughness = roughness;
    material.metalness = 0;
    material.customProgramCacheKey = ()=> 'port-v1-'+kind;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader = 'varying vec3 pierPos;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\npierPos = (modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader = '#define FOOT_COUNT '+uniforms.feet.value.length+'\n#define '+kind+'\n'+header + shader.fragmentShader
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+finish)
        .replace('#include <opaque_fragment>',sheen+'\n#include <opaque_fragment>');
    };
    originals.set(mesh,source);
    mesh.material = material;
  });
  return ()=>originals.forEach((material,mesh)=>{
    mesh.material.dispose();
    mesh.material = material;
  });
}
