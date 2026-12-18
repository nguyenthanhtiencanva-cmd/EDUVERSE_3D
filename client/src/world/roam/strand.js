import {yard} from './household.js';
import {profile} from './coastLife.js';
import {detailBuilder} from '../vangia/detailGeometry.js';

// Broken shells, small brown pebbles and drift twigs collect along recent wash lines.
// One mesh per beach. Sample the ground under each rim to avoid hovering on slopes.
export function strandGeometry(land,site,low){
  const {tri,rod,finish}=detailBuilder();
  let seed=15742;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=palette=>palette[Math.floor(rand()*palette.length)];
  for(let j=0;j<(low?64:155);j++){
    const u=rand()*92-46;
    const level=.68+.2*Math.cos(u*.73)+.13*Math.sin(u*1.32);
    const v=profile(land,site,u,level);
    const count=2+Math.floor(rand()*7);
    for(let i=0;i<count;i++){
      const {x,z}=yard(site,u+rand()*1.6-.8,v+(rand()-.5)*(i<3?1.1:5.8));
      const h=land.height(x,z);
      if(h<.03||h>1.32||land.road(x,z)<4.5)continue;
      const a=rand()*Math.PI*2,r=.013+.045*rand()**2;
      const dx=Math.sin(a),dz=Math.cos(a);
      if(rand()<.062){
        const l=.055+.24*rand(),endX=x+l*dx,endZ=z+l*dz;
        rod([x,h+.004,z],[endX,land.height(endX,endZ)+.005,endZ],.009,'#7d6248',.004,4);
        continue;
      }
      const shell=rand()<.38;
      const tone=shell?pick(['#efe6d5','#d5b390','#f9e9c7']):pick(['#8f785b','#907f69','#58493e','#ab9071']);
      const rim=[];
      for(let k=0;k<7;k++){
        const b=k*Math.PI*2/7,s=Math.sin(b)*r,c=Math.cos(b)*r*.67;
        const px=x+s*dx+c*dz,pz=z+s*dz-c*dx;
        rim.push([px,land.height(px,pz)-.003,pz]);
      }
      const tip=[x,h+r*(shell?.34:.48),z];
      for(let k=0;k<7;k++)tri(tip,rim[k],rim[(k+1)%7],shell&&k%2?'#cab9a3':tone);
    }
  }
  return finish();
}
