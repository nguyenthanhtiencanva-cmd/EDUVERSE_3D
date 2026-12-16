import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector3 } from 'three';

// Tất cả hướng đều tính từ bến nhìn lên nguồn sáng. Tây nằm về -X, biển về -Z.
export const PORT_LIGHT = {
  day: {
    direction: [58, 54, -38], key: '#ffeed3', power: 3.45, fill: '#cee8ff', bounce: '#d3b99a', ambient: 1.44,
    horizon: '#c4deea', zenith: '#2777b2', sea: '#126064', glow: '#ffefc9', fog: 920,
  },
  sunset: {
    direction: [-66, 8, -62], key: '#ffad64', power: 3.9, fill: '#aed3ff', bounce: '#f3a46f', ambient: 1.08,
    horizon: '#ffad7d', zenith: '#455e9c', sea: '#24445c', glow: '#ff883e', fog: 785,
  },
  night: {
    direction: [55, 29, -60], key: '#95beff', power: 1.04, fill: '#8eafff', bounce: '#746585', ambient: .87,
    horizon: '#405e84', zenith: '#101830', sea: '#0a263e', glow: '#accfff', fog: 570,
  },
};

// Dữ liệu liền mép 256–1024 px. RG lưu đạo hàm, B lưu độ cao nhiều tần số, A lưu hạt mịn.
export function harborTexture(size=256) {
  const n = size * size;
  const data = new Uint8Array(n * 4), height = new Float32Array(n);
  let seed = 72813;
  const random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const ease = t => t*t*(3-2*t);
  for (let period = size/8, weight = .55; period >= 2; period /= 2, weight *= .55) {
    const count = size / period;
    const grid = Float32Array.from({length: count*count},random);
    for (let z = 0; z < size; z++) {
      const a = Math.floor(z/period)*count, b = (a+count) % grid.length, v = ease(z%period/period);
      for (let x = 0; x < size; x++) {
        const i = Math.floor(x/period), j = (i+1)%count, u = ease(x%period/period);
        const lo = grid[a+i]*(1-u) + grid[a+j]*u, hi = grid[b+i]*(1-u) + grid[b+j]*u;
        height[z*size+x] += weight*((1-v)*lo+v*hi-.5);
      }
    }
  }
  const byte = x => Math.max(0,Math.min(255,Math.round(128+255*x)));
  for (let i=0; i<n; i++) {
    const x = i % size;
    data[4*i] = byte(5*(height[i-x+(x+1)%size]-height[i-x+(x+size-1)%size]));
    data[4*i+1] = byte(5*(height[(i+size)%n]-height[(i+n-size)%n]));
    data[4*i+2] = byte(height[i]);
    data[4*i+3] = random()*256;
  }
  const map = new DataTexture(data, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function atmosphereUniforms(texture, time) {
  const p = PORT_LIGHT[time];
  return {
    grain: {value: texture}, seconds: {value: 0},
    cloudCover:{value:0}, wetness:{value:0}, rainfall:{value:0},
    sunDir: {value: new Vector3(...p.direction).normalize()},
    horizon: {value: new Color(p.horizon)}, zenith: {value: new Color(p.zenith)},
    glow: {value: new Color(p.glow)}, deep: {value: new Color(p.sea)},
    night: {value: Number(time === 'night')}, dusk: {value: Number(time === 'sunset')},
  };
}

// Hai thành phần sóng dài dùng cho cả lưới biển và chuyển động của tàu, phao.
export const SWELL = [[.38,.62,2.67,.064],[-.92,.38,3.12,.032]];
export function seaHeight(x,z,t) {
  let h = 0;
  for (const [kx,kz,w,a] of SWELL) h += a*Math.sin(kx*x + kz*z - w*t);
  return h;
}

export const atmosphereGLSL = /* glsl */`
uniform float seconds, night, dusk;
uniform float cloudCover, wetness, rainfall;
uniform vec3 sunDir, horizon, zenith, glow, deep;
uniform sampler2D grain;
vec3 skyLight(vec3 ray) {
  float y = max(ray.y,0.);
  float facing = max(dot(ray,sunDir),0.);
  vec3 sky = mix(horizon,zenith,1.-exp(-4.2*y));
  sky += glow*(.065 + .65*dusk)*pow(facing,7.);
  sky += glow*(.24 + 1.3*dusk)*pow(facing,105.);
  return mix(sky, mix(vec3(.35,.405,.45),vec3(.093,.124,.17),y)*(1.-.87*night),cloudCover*.95);
}
`;

export const skyVertex = /* glsl */`
varying vec3 ray;
void main(){
  ray = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix)*ray,1.);
  gl_Position = p.xyww;
}`;

export const skyFragment = /* glsl */`
varying vec3 ray;
${atmosphereGLSL}
void main(){
  vec3 v = normalize(ray);
  vec3 sky = skyLight(v);
  float sun = max(0., dot(sunDir,v));
  vec2 uv = v.xz / (max(v.y,0.)+.055) * vec2(.065,.09);
  uv.x += seconds*.0016 + cloudCover*.2;
  float n = texture2D(grain,uv).b*.63 + texture2D(grain,uv*2.9+.33).b*.25 + texture2D(grain,uv*7.8).b*.12;
  float cloud = smoothstep(.45-.22*cloudCover,.68-.17*cloudCover,n)*smoothstep(.01,.14,v.y);
  vec3 mist = mix(vec3(.92,.94,1.04),vec3(.24,.18,.29),dusk);
  mist = mix(mist,vec3(.035,.053,.098),night);
  mist += glow * (1.-night)*(.28 + 2.3*dusk*pow(sun,5.))*(1.-cloud);
  mist=mix(mist,vec3(.25,.3,.36)*(.34+n)*(1.-.85*night),cloudCover);
  sky = mix(sky,mist,cloud*.85);
  sky += glow*(1.-cloudCover)*(1.-.78*cloud)*(12.*smoothstep(.99983,.99992,sun)+.85*pow(sun,900.));
  if(night>.5) {
    vec2 star = v.xz / (max(v.y,.0)+1.) * 350.;
    float bright = texture2D(grain,(floor(star)+.5)/256.).a;
    sky += smoothstep(.99,1.,bright)*(1.-smoothstep(.0,.32,length(fract(star)-.5)))*
      smoothstep(.02,.3,v.y)*(1.-cloud)*.7;
  }
  gl_FragColor = vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
