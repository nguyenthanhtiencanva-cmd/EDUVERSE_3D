import {Color} from 'three';
import {detailBuilder} from '../vangia/detailGeometry.js';
import {keeper,courtTrees} from './eastCoast.js';

const plaster='#f4dcac',lime='#fff8e6',ochre='#e1c48f',granite='#645d58',pane='#334856';
const {centre:c,half,left,right,front,back,deck}=keeper;
const tint=new Color(...keeper.tile.map(v=>Math.min(1,v/255*1.47))).convertSRGBToLinear();

// All opaque details share one mesh, in the coordinate frame of the front elevation.
export function stationGeometry(t){
  const {box,quad,rod,tri,finish}=detailBuilder();
  function rail(a,b,y,z){
    const count=Math.ceil((b-a)/.22);
    box((a+b)/2,y+.78,z,b-a,.118,.17,plaster);
    box((a+b)/2,y+.088,z,b-a,.176,.18,ochre);
    for(let i=0;i<=count;i++){
      const x=a+(b-a)*i/count;
      if(i%10===0||i===count)box(x,y+.41,z,.18,.82,.2,plaster);
      else rod([x,y+.15,z],[x,y+.74,z],.053,lime,.034,5);
    }
  }
  function frame(x,y,z,w,h){
    box(x,y+h/2,z,w,h,.06,pane);
    for(let i=-2;i<=2;i++)box(x+w*i/4,y+h/2,z+.042,.039,h,.05,lime);
    for(let i=0;i<5;i++)box(x,y+h*i/4,z+.049,w,.04,.052,lime);
    for(const side of [-1,1])box(x+side*(w/2+.061),y+h/2,z+.028,.12,h,.14,lime);
    box(x,y-.034,z+.042,w+.32,.096,.24,lime);
  }
  function arch(x,y,z,r,filled){
    const pt=(i,d,depth)=>[x+d*Math.cos(i*Math.PI/16),y+d*Math.sin(i*Math.PI/16),z+depth];
    for(let i=0;i<16;i++){
      const a=pt(i,r,0),b=pt(i+1,r,0);
      quad(a,pt(i,r+.125,0),pt(i+1,r+.125,0),b,lime);
      quad(a,b,pt(i+1,r,-.22),pt(i,r,-.22),ochre);
      if(filled)tri(a,b,[x,y,z],pane);
      else quad(pt(i,r,-.04),pt(i+1,r,-.04),[b[0],4.7,z-.04],[a[0],4.7,z-.04],plaster);
    }
    if(filled)for(let i=2;i<16;i+=3)rod([x,y,z+.014],pt(i,r,.014),.021,lime,.021,4);
    box(x,y+r+.053,z,.16,.21,.12,lime);
  }

  // Red paved court, curved apron under the rotunda and balustrades on the road side.
  box((right+.64)/2,-.423,.27,right+.64,.90,deck*2-.54,'#59574a');
  box((right+.64)/2,.027,.27,right+.64,.042,deck*2-.54,'#a84f37');
  for(let i=0;i<24;i++){
    const at=(k,h)=>[5.02*Math.sin(-k*Math.PI/24),h,5.02*Math.cos(k*Math.PI/24)];
    tri([0,.041,0],at(i,.041),at(i+1,.041),'#b15b42');
    quad(at(i,.041),at(i,-1.25),at(i+1,-1.25),at(i+1,.041),granite);
    rod(at(i,.71),at(i+1,.71),.082,plaster);
    for(const j of [i,i+.5])rod(at(j,.03),at(j,.71),i%4===0?.071:.046,lime);
  }
  for(const [u] of courtTrees){
    box(u,.158,3.9,.97,.22,.86,ochre);
    box(u,.275,3.9,.83,.03,.73,'#493824');
  }
  rail(.06,c-t.width/2,.048,deck-.09);
  rail(c+t.width/2,right+.58,.048,deck-.09);
  // Covered passage to the lantern base and the raised house plinth.
  box((left+3.32)/2,2.21,-.54,left-3.32,4.36,2.85,plaster);
  box((left+3.32)/2,4.44,-.54,left-3.24,.21,3.19,lime);
  frame(5.08,.94,.91,.96,2.35);
  box(c,.44,(front+back)/2,half*2+.13,.8,front-back,granite);
  box(c,2.71,(back+.36)/2,half*2,3.79,.36-back,plaster);
  box(c,.87,(front+back)/2,half*2+.22,.17,front-back+.23,lime);
  for(const side of [-1,1]){
    const x=c+side*(half-2.02);
    box(x,2.77,1,4.04,3.62,1.34,plaster);
    frame(x,1.12,1.695,1.12,1.91);
    arch(x,3.03,1.79,.57,true);
    frame(c+side*3.4,1.15,.39,1.04,1.84);
    arch(c+side*3.4,2.99,.46,.52,true);
    const a=c+side*1.76,b=c+side*(half-2.05)*.71;
    arch((a+b)/2,2.86,1.67,Math.abs(b-a)/2,false);
    for(const xx of [a,b,c+side*(half-.18)]){
      box(xx,2.68,1.63,.29,3.62,.34,lime);
      for(const y of [1.1,3.21,4.35])box(xx,y,1.63,.42,.27,.44,lime);
    }
    rail(Math.min(a,b),Math.max(a,b),.94,1.61);
    for(let i=0;i<3;i++)frame(c+side*(2.9+i*2.38),1.5,back-.04,1.16,1.8);
  }
  frame(c,1,.4,1.61,2.18);
  for(let i=0;i<5;i++)box(c,.128+.17*i,2.86-i*.252,3.13,.175,.27,i%2?'#887e74':'#968e85');
  for(const y of [4.56,4.73])box(c,y,-1.31,half*2+.65,.145,6.84,lime);
  box(c,3.82,1.61,3.26,.74,.15,plaster);
  // Red sloping skirts surround a flat, weathered service terrace.
  const ring=(d,y)=>[[left-.21+d,y,back-.21+d],[right+.21-d,y,back-.21+d],
    [right+.21-d,y,front+.26-d],[left-.21+d,y,front+.26-d]];
  const lower=ring(0,4.79),upper=ring(.91,6.22);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const at=(row,f)=>row[i].map((v,k)=>v+(row[j][k]-v)*f);
    const n=i%2?33:86;
    for(let k=0;k<n;k++){
      const a=k/n,b=(k+1)/n;
      quad(at(lower,a),at(lower,b),at(upper,b),at(upper,a),
        tint.clone().multiplyScalar(.96+.11*Math.sin(57*k+i)));
      rod(at(lower,a),at(upper,a),.023,'#a54937',.023,4);
    }
    rod(lower[i],upper[i],.077,lime);
    rod(upper[i],upper[j],.078,lime);
  }
  quad(...upper,'#766e65');
  for(const x of [c-3.36,c,c+3.36]){
    box(x,5.41,1.735,.76,.62,.76,lime);
    frame(x,5.21,2.135,.44,.34);
    arch(x,5.56,2.19,.22,true);
  }
  for(let i=0;i<4;i++)rod([left+1.8+i,6.2,-3.07],[left+1.8+i,6.89,-3.07],.043,granite);
  box(left+3.26,6.94,-3.07,4.06,.082,1.05,'#364a53');
  // Lean-to and water tanks at the far end of the apron.
  box(right+1.68,-1.14,3.73,2.56,4.45,3.19,'#77736a');
  box(right+1.68,1.58,3.73,2.55,1.55,3.19,'#d9c9ad');
  quad([right+.37,2.58,1.93],[right+3.23,2.58,1.93],
    [right+3.23,2.22,5.46],[right+.37,2.22,5.46],'#a74f41');
  for(let i=0;i<17;i++){
    const x=right+.37+.178*i;
    rod([x,2.58,1.93],[x,2.22,5.46],.026,'#b35a50',.026,4);
  }
  for(let i=0;i<3;i++){
    const x=right+.85+.76*i;
    rod([x,-1.1,1.56],[x,1.8,1.56],.39,'#b8b8aa',.39,12);
    rod([x,1.8,1.56],[x,1.91,1.56],.39,lime,.012,12);
  }
  // A small folded flag on the courtyard mast.
  const pole=c-3.66;
  rod([pole,0,4.08],[pole,6.1,4.08],.036,'#b9b5a1',.024);
  const flag=(x,y)=>[pole+x,y-.12*x,4.08+.094*Math.sin(x*5.45)];
  for(let i=0;i<16;i++){
    const a=i*.078,b=(i+1)*.078;
    quad(flag(a,5.2),flag(b,5.2),flag(b,6.03),flag(a,6.03),'#d91912');
  }
  const star=i=>{
    const r=i%2?.09:.216,a=i*Math.PI/5;
    const p=flag(.62+r*Math.sin(a),5.61+r*Math.cos(a));
    p[2]+=.017;
    return p;
  };
  const core=flag(.62,5.61);
  core[2]+=.017;
  for(let i=0;i<10;i++)tri(core,star(i),star(i+1),'#ffdd38');
  return finish();
}

// Dark masonry under a pale concrete coping. Use the same trace as the collision boxes.
export function seaWall(points){
  const {quad,rod,finish}=detailBuilder();
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const side=Math.atan2(a.z-b.z,b.x-a.x);
    const pt=(p,y,v)=>[p.x+v*Math.sin(side),p.h+y,p.z+v*Math.cos(side)];
    for(const d of [-.16,.16]){
      quad(pt(a,-1.12,d),pt(b,-1.12,d),pt(b,.65,d),pt(a,.65,d),i%2?'#82776a':'#796e63');
    }
    rod(pt(a,.64,0),pt(b,.64,0),.255,'#c3b8a1',.255,6);
    rod(pt(a,-.83,0),pt(a,.63,0),.202,'#807769');
  }
  return finish();
}
