import React, { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DataTexture, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Vector4 } from 'three';
import { ORIGIN, ROAD_END, roadZ, shoreAt } from './islandTerrain';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { atmosphereGLSL, SWELL } from './atmosphere';
import { VAN_GIA_QUAY } from './layout';

const vertexShader = /* glsl */`
uniform float seconds;
uniform mat4 textureMatrix;
varying vec4 mirror;
varying vec3 world;
varying vec2 slope;
void main() {
  world = (modelMatrix*vec4(position,1.)).xyz;
  float fade = 1.-smoothstep(25.,90.,length(world.xz-cameraPosition.xz));
  float h = 0.;
  slope = vec2(0.);
  ${SWELL.map(([x,z,w,a]) => `{
    vec2 k = vec2(${x},${z});
    float phase = dot(k,world.xz)-${w}*seconds;
    h += ${a}*sin(phase);
    slope += k*${a}*cos(phase);
  }`).join('\n')}
  world.y += h*fade;
  mirror = textureMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragmentShader = /* glsl */`
${atmosphereGLSL}
uniform sampler2D tDiffuse;
uniform sampler2D shoreLine;
uniform vec2 shoreRange;
uniform vec4 shuttle, ferry, cruise;
varying vec4 mirror;
varying vec3 world;
varying vec2 slope;

float wake(vec2 p,vec4 boat,float size,float n){
  vec2 axis=vec2(sin(boat.z),cos(boat.z));
  vec2 d=(p-boat.xy)/size;
  float along=-dot(axis,d);
  float crossDist=abs(dot(d,vec2(-axis.y,axis.x)));
  float bow=abs(crossDist-.31*(along+4.5)+(n-.5)*1.75);
  float wakeEdge=(1.-smoothstep(.08,1.22,bow))*smoothstep(-5.,1.,along);
  float trail=(1.-smoothstep(.25,2.2+max(along,0.)*.075,crossDist))*smoothstep(4.,7.,along);
  return (wakeEdge*.55+trail*.8)*smoothstep(.32,.7,n)*smoothstep(.3,4.,boat.w)*(1.-smoothstep(6.,32.,along));
}
float boxDistance(vec2 p, vec2 halfSize) {
  vec2 d = abs(p)-halfSize;
  return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
}
void main() {
  vec3 V = cameraPosition-world;
  float distanceToEye = length(V);
  V /= distanceToEye;
  vec2 p = world.xz;
  vec2 current = seconds * vec2(.031,-.018);
  vec3 a = texture2D(grain,p*vec2(.049,.085)+current).rgb;
  vec3 b = texture2D(grain,mat2(.08,.14,-.18,.08)*p-current.yx).rgb;
  vec2 ripple = (a.rg-.5)*.23 + (b.gr-.5)*.135;
  ripple += rainfall*(texture2D(grain,p*.43+seconds*vec2(.13,-.35)).rg-.5)*.47;
  #ifndef SMALL
    ripple += (texture2D(grain,p*vec2(.37,.53)+current*2.1).rg-.5)*.075;
  #endif
  float detail = 1.-smoothstep(45.,420.,distanceToEye);
  vec2 grad = (slope + ripple) * (.23+.77*detail);
  vec3 N = normalize(vec3(-grad.x,1.,-grad.y));
  float fresnel = .022+.978*pow(1.-clamp(dot(N,V),0.,1.),5.);
  vec3 R = reflect(-V,N);
  vec3 reflected = skyLight(R);
  #ifdef MIRROR
    vec2 coord = mirror.xy/mirror.w;
    vec2 uv = coord+grad*vec2(.14,.37)*(.36+.64*detail);
    reflected = texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
  #endif
  float shore = min(boxDistance(p-vec2(6.,-31.),vec2(19.65,4.65)),
                    boxDistance(p-vec2(22.,10.),vec2(22.,12.)));
  shore = min(shore,boxDistance(p-vec2(-513.,84.),vec2(43.,12.)));
  shore = min(shore,boxDistance(p-vec2(-291.,57.),vec2(179.,17.)));
  bool beach=p.x>shoreRange.x-40. && p.x<shoreRange.x+shoreRange.y+40.;
  if(beach){
    float edge=texture2D(shoreLine,vec2((p.x-shoreRange.x+.5)/shoreRange.y,.5)).r*96.;
    shore=max(0.,p.y-edge);
  }
  float shallow = 1.-smoothstep(0.,22.,shore);
  float variation = texture2D(grain,p*.006+current*.028).b;
  vec3 body = deep*(.49+.74*variation+.5*a.b+shallow*.37);
  body *= .46+.54*smoothstep(0.,3.4,shore);
  vec3 water = mix(body,reflected*vec3(.83,.94,.96),.055+.76*fresnel);
  float light = max(dot(R,sunDir),0.);
  water = mix(water, water*vec3(.61,.72,.8), cloudCover);
  water += glow*(1.-cloudCover)*(.6+.8*dusk-.42*night)*(pow(light,80.)*.31+pow(light,850.)*2.3+pow(light,3600.)*8.);
  float foam = 1.-smoothstep(.08,.5,shore+.23*sin(shore*9.-seconds*2.+b.b*6.));
  if(beach){
    float breaker=shore+.75*sin(p.x*.21+seconds*1.42)+a.b*.89;
    float crest=abs(mod(breaker+seconds*1.13,5.6)-2.8);
    float fade=1.-smoothstep(0.,11.,shore);
    water=mix(water,vec3(.075,.48,.44)*(.52+.5*a.b)*(1.-night*.84),fade*.64);
    foam=max(foam,fade*(1.-smoothstep(.15,1.15,crest))+.44*exp(-shore));
  }
  water += mix(vec3(.69,.89,.91),vec3(.09,.18,.24),night)*foam*smoothstep(.39,.73,.4*a.b+.6*b.b);
  float churn=wake(p,shuttle,1.,a.b*.6+b.b*.4)+wake(p,ferry,2.85,a.b);
  churn+=wake(p,cruise,1.,a.b*.6+b.b*.4);
  water+=mix(vec3(.66,.82,.8),vec3(.07,.15,.22),night)*churn;
  water = mix(water,horizon,smoothstep(115.,790.,distanceToEye)*.91);
  gl_FragColor = vec4(water,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function createSea(quality, reflect) {
  const steps = {high:144, medium:96, low:64}[quality];
  const grid = new PlaneGeometry(2,2,steps,steps);
  // Giữ lưới dày quanh người đi bộ, thưa dần về đường chân trời.
  const spread = u => u*45+u**9*1200;
  const pos = grid.attributes.position;
  for (let i=0;i<pos.count;i++) pos.setXY(i,spread(pos.getX(i)),spread(pos.getY(i)));
  const shader = { name:'VanGiaSea', vertexShader, fragmentShader };
  let mesh;
  if (reflect) {
    shader.uniforms = { tDiffuse:{value:null}, color:{value:null}, textureMatrix:{value:null} };
    mesh = new Reflector(grid,{shader,textureWidth:640,textureHeight:384,multisample:0,clipBias:.001});
    mesh.material.defines.MIRROR = 1;
  } else {
    mesh = new Mesh(grid,new ShaderMaterial(shader));
    if (quality === 'low') mesh.material.defines.SMALL = 1;
  }
  mesh.name = 'VanGiaSea';
  mesh.rotation.x = -Math.PI/2;
  mesh.position.y = -VAN_GIA_QUAY;
  mesh.renderOrder = 2;
  return mesh;
}

export function PortWater({quality,uniforms}) {
  const gl = useThree(s=>s.gl);
  const reflect = quality==='high' && gl.extensions.has('EXT_color_buffer_float');
  const sea = useMemo(()=>createSea(quality, reflect),[quality,reflect]);
  const scene = useThree(s=>s.scene);
  const coast=useMemo(()=>{
    const width=ROAD_END+1, pixels=new Uint8Array(width*4);
    for(let s=0;s<width;s++){
      pixels[4*s]=Math.round((roadZ(s)+shoreAt(s))*255/96);
      pixels[4*s+3]=255;
    }
    const map=new DataTexture(pixels,width,1);
    map.minFilter=map.magFilter=LinearFilter;
    map.needsUpdate=true;
    return {shoreLine:{value:map},shoreRange:{value:[ORIGIN,width]}};
  },[]);
  useEffect(()=>()=>coast.shoreLine.value.dispose(),[coast]);
  const wakes = useMemo(()=>({shuttle:{value:new Vector4()},ferry:{value:new Vector4()},cruise:{value:new Vector4()}}),[]);
  const boats = useMemo(()=>[
    {name:'pivot_Tau_Vinh_Thuc_06',wake:wakes.shuttle.value},
    {name:'pivot_Tau_Vinh_Thuc_08',wake:wakes.cruise.value},
    {name:'pivot_Pha_Vinh_Thuc_01',wake:wakes.ferry.value},
  ],[wakes]);
  Object.assign(sea.material.uniforms, uniforms,wakes,coast);
  useFrame(({camera})=>{
    for(const boat of boats){
      boat.node ??= scene.getObjectByName(boat.name);
      if(!boat.node)continue;
      const {position,userData}=boat.node;
      boat.wake.set(position.x,position.z,userData.course||0,userData.speed||0);
    }
    sea.position.x = Math.round(camera.position.x);
    sea.position.z = Math.round(camera.position.z);
  });
  useEffect(()=>()=> {
    sea.geometry.dispose();
    if (sea.isReflector) sea.dispose();
    else sea.material.dispose();
  },[sea]);
  return <primitive object={sea}/>;
}
