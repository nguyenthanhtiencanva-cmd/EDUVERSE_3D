import {detailBuilder} from '../vangia/detailGeometry.js';

// Light bamboo work shelter, left open to the sea. Original interpretation;
// neither position nor roof construction is surveyed.
export function netShed({rod,box,quad}){
  const wood='#836142',pale='#bfa47a';
  for(const x of [-1.72,1.72]){
    for(const z of [-1.12,1.12]){
      rod([x,-.75,z],[x,2.28+.15*z,z],.072,wood,.054,7);
      rod([x,1.49,z],[x,2.24,0],.044,pale,.037,6);
      rod([x,1.58,z],[x*.61,2.19+.15*z,z],.038,wood,.03,5);
    }
    rod([x,2.03,-1.55],[x,2.5,1.55],.062,pale);
    rod([x,.46,-1.11],[x,.46,1.11],.045,wood);
  }
  for(const z of [-1.14,0,1.14])rod([-1.98,2.27+.15*z,z],[1.98,2.27+.15*z,z],.053,wood);
  for(let i=0;i<30;i++){
    const x=i*.14-2.1,tone=['#526c6b','#668282','#657a74','#777e71'][i%4];
    const pt=(dx,z)=>[x+dx,2.39+.15*z+(dx===.07?.031:0),z];
    for(const a of [0,.07])quad(pt(a,-1.53),pt(a+.07,-1.53),pt(a+.07,1.53),pt(a,1.53),tone);
  }
  // Hang the drying net from the end beam. Leave the seaward face open.
  const knot=(i,j)=>[-1.72+.04*Math.sin(j+i*1.5),2.06+.021*i-j*.155-.16*Math.sin(i*Math.PI/12),-.96+i*.16];
  for(let i=0;i<12;i++){
    for(let j=0;j<8;j++){
      rod(knot(i,j),knot(i+1,j+1),.009,'#296960',.009,3);
      rod(knot(i+1,j),knot(i,j+1),.009,'#255348',.009,3);
    }
    if(i%2===0){
      const [x,y,z]=knot(i,0);
      rod([x,y,z],[x,y+.13,z],.066,i%4?'#c26436':'#dbc888',.065,6);
    }
  }
  for(let j=0;j<10;j++)box(0,.55+j*.135,-1.14,3.47,.092,.044,j%3?wood:pale);
  for(let i=0;i<5;i++)box(0,.61,-.99+i*.16,3.46,.06,.148,i%2?wood:pale);
  for(const x of [-1.4,0,1.4])box(x,.051,-.67,.14,1.08,.51,wood);
  for(let i=0;i<3;i++){
    const x=-1+i*.9;
    box(x,.81,-.62,.73,.34,.52,i===0?'#286a6e':'#c3b899');
    box(x,.988,-.62,.759,.048,.56,'#ebe5ce');
    box(x,.84,-.35,.25,.057,.02,'#403832');
  }
}

// Split bamboo screens hang outside the two side windows. The doorway stays free.
export function porchScreens({rod,box}){
  for(const side of [-1,1]){
    const x=2.18*side;
    const bottom=side>0?1.61:2.18;
    rod([x-1.08,2.67,3.38],[x+1.08,2.67,3.38],.074,'#876040',.074,7);
    for(let j=0;j<20;j++){
      const y=2.59-j*.052;
      if(y>bottom)box(x,y,3.38,2.04,.041,.026,j%3?'#b99561':'#986835');
    }
    for(const dx of [-.91,-.36,.36,.91]){
      rod([x+dx,2.71,3.42],[x+dx,bottom,3.42],.011,'#65523a',.011,4);
    }
    box(x,bottom,3.38,2.08,.054,.058,'#604532');
  }
}

// Tapered precast poles, dark cable clips and two spans sharing their anchor heights.
export function powerLine(poles){
  const b=detailBuilder(),{rod,box}=b;
  const wire='#302f2c',cement='#bcb6a7';
  for(const [i,p] of poles.entries()){
    const {x,h:y,z}=p;
    rod([x,y-.32,z],[x,y+6.34,z],.185,cement,.098,6);
    for(let j=0;j<9;j++)box(x,y+.41+.46*j,z-.139+j*.005,.068,.28,.027,'#5f5e54');
    box(x,y+5.9,z,.73,.069,.08,wire);
    for(const side of [-1,1]){
      const dx=side*.28;
      rod([x+dx,y+5.9,z],[x+dx,y+6.05,z],.04,'#574939');
      if(!i)continue;
      const prev=poles[i-1];
      const point=t=>[prev.x+(x-prev.x)*t+dx,prev.h+(y-prev.h)*t+6.05-(2.6+.44*side)*t*(1-t),prev.z+(z-prev.z)*t];
      for(let j=0;j<12;j++)rod(point(j/12),point((j+1)/12),.013,wire,.013,4);
    }
  }
  return b.finish();
}
