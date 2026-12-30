import {Color} from 'three';
import {detailBuilder} from '../vangia/detailGeometry.js';
import {buildings,loads,walls,yardY as y,face,slipHeight} from './muiNgoc.js';
import swatch from '../../education/mui-ngoc-observations.json' with {type:'json'};

const lime='#e6e1d0',smoke='#30454b',dark='#232c2c',iron='#87918f',ruby='#b63629';
const tint=(a,b,k)=>new Color(a).lerp(new Color(b),k);
const concrete=tint(swatch.wall,'#bfbab0',.49);
const plaster=tint(swatch.plaster,'#f8e4ae',.78);
const roof=tint(swatch.roof,'#568179',.59);

function promenade({box,rod,quad}){
  // Top of coping, sloping salt line, two continuous rails and the red post caps.
  for(const {x,z,a,b,length} of walls){
    const point=(t,h,d=0)=>[x+(a-x)*t,y+h,z+(b-z)*t+d];
    const n=Math.ceil(length/2.45);
    quad(point(0,0),point(1,0),point(1,-2.98,-1.13),point(0,-2.98,-1.13),swatch.wall);
    quad(point(0,0),point(1,0),point(1,0,3),point(0,0,3),concrete);
    quad(point(0,.15),point(1,.15),point(1,0),point(0,0),lime);
    quad(point(0,.15),point(1,.15),point(1,.15,.42),point(0,.15,.42),lime);
    for(const level of [.48,.91])
      rod(point(0,level,.19),point(1,level,.19),.104,lime,.104,4);
    for(let j=0;j<=n;j++){
      if(j===n&&a!==-10.6&&a!==35&&a!==52)continue;
      const [u,,d]=point(j/n,0,.19);
      box(u,y+.54,d,.22,1.08,.24,lime);
      box(u,y+1.09,d,.225,.065,.245,ruby);
      const p=point(j/n,-1.78,-.68);
      rod(point(j/n,-.04),p,.025,'#525c58',.028,4);
    }
  }
  // Fill from the top edge of the quay to the road, leaving the passenger stairs clear.
  const start=u=>u>=-10.6&&u< -7.2?11:u>=-7.2&&u<7.2?13.4:
    u>=35&&u<48?face(u)+1.45:face(u)+.35;
  for(let i=-22;i<53;i++){
    const split=[i,...[-10.6,-7.2,7.2].filter(k=>k>i&&k<i+1),i+1];
    for(let k=1;k<split.length;k++){
      const a=split[k-1],b=split[k],d=start(a+.0001),e=start(b-.0001);
      const back=Math.max(i<0?30.5:21.2,d+2.9,e+2.9);
      const tone=i>=35&&i<48?tint(swatch.sand,iron,.34):'#baafa0';
      quad([a,y-.011,d],[a,y-.011,back],[b,y-.011,back],[b,y-.011,e],tone);
      if(i%4===0)rod([a,y-.012,d],[a,y-.012,back],.012,'#796f66',.012,4);
    }
  }
  // Slipway under the unloading area.
  for(const [u,v] of [[35,41],[41,48]]){
    const edge=(x,k)=>{
      const z=face(x)+1.45-5.3*k;
      return [x,slipHeight(x,z),z];
    };
    quad(edge(u,0),edge(v,0),edge(v,1),edge(u,1),swatch.sand);
    for(let i=1;i<14;i++)rod(edge(u,i/14),edge(v,i/14),.018,concrete,.018,4);
  }
  for(const x of [35,48]){
    const a=face(x)-3.85,b=face(x)+1.45;
    quad([x,-2.1,a],[x,slipHeight(x,a),a],[x,slipHeight(x,b),b],[x,-2.1,b],concrete);
  }
  for(const x of [35.2,39.46,43.82,47.74]){
    const z=face(x)+1.57;
    rod([x,y,z],[x,y+.36,z],.097,dark,.093,8);
    rod([x-.15,y+.27,z],[x+.15,y+.27,z],.064,iron);
  }
  box(22,y-.043,17.8,56,.088,4.86,'#9d9e96');
  for(const z of [15.38,20.22])box(22,y+.02,z,56,.092,.19,lime);
  for(let i=-5;i<50;i+=5){
    box(i,y+.003,17.8,.03,.022,4.7,'#666960');
    for(const z of [16,19.6])box(i+.43,y+.007,z,.71,.019,.06,'#d2ccb4');
  }
  for(const u of [-7.1,7.94,22.1,34.56,49.7]){
    const h=y+5.64;
    rod([u,y,15],[u,h,15],.092,iron,.048);
    for(const side of [-1,1]){
      rod([u,h-.58,15],[u,h+.09,15+side*.58],.042,iron);
      box(u,h+.09,15+side*.86,.29,.16,.75,'#787e7d');
      box(u,h,15+side*.86,.235,.044,.62,'#fff5ca');
    }
  }
}

function streetHouse({quad,box,rod,tri},[x,z,w,d,floors,finish],i){
  const h=y+floors*2.94,a=x-w/2,b=x+w/2,f=z-d/2;
  const station=finish==='station',shed=finish==='shed',tile=finish==='tile';
  const wall=station?plaster:[lime,'#b6ceca','#d6c698','#e2dfd5','#91aeab','#b9c8cd'][i%6];
  box(x,(y+h)/2-.49,z,w,h-y+.98,d,wall);
  box(x,y+.09,z,w+.06,.48,d+.06,'#7e8983');
  box(x,h-.021,z,w+.43,.2,d+.41,lime);
  const paint=tile?i%2?'#b34737':'#923d36':i%3?roof:tint(swatch.tin,iron,.59);
  if(station){
    // Two-storey landmark on the edge of the paved yard, not the passenger shelter.
    box(x,h+.32,z,w+.04,.54,d,'#d9c495');
    box(x,h+.4,f-.39,4.28,1.31,1.65,plaster);
    box(x,h-.27,f-.47,3.45,.83,.12,smoke);
    for(const side of [-1,1]){
      box(x+1.77*side,y+3.27,f-.51,.74,6.55,.95,tint(swatch.column,'#e3a795',.54));
      for(let j=0;j<4;j++)for(let k=0;k<2;k++){
        const u=x+side*(2.74+j*.98),l=y+1.65+2.78*k;
        box(u,l,f-.06,.69,1.68,.16,lime);
        box(u,l,f-.15,.57,1.52,.03,'#2b5152');
        for(const off of [.05,.46])box(u,l+off,f-.18,.6,.036,.035,lime);
      }
    }
    box(x,h+.98,z,4.54,.21,d+2,lime);
    box(x,y+2.98,f-.74,3.55,.24,1.37,plaster);
    box(x,y+4.33,f-.33,2.73,1.47,.13,smoke);
    for(let j=-2;j<3;j++)box(x+j*.67,y+4.33,f-.42,.042,1.49,.048,lime);
    box(x,y+1.36,f-.135,2.86,2.72,.32,'#283534');
    rod([x,h+1,z],[x,h+3.58,z],.032,iron);
    quad([x,h+3.4,z],[x-1.43,h+3.13,z+.19],[x-1.43,h+2.26,z+.19],[x,h+2.54,z],ruby);
    return;
  }
  const peak=h+(tile?1.47:.67);
  if(i%3===1){
    const u=x+1.13;
    for(const side of [-1,1]){
      box(u+side*.48,peak+.15,z,.047,.86,.77,iron);
      box(u+side*.48,peak+.31,z,.108,.12,1.02,'#556369');
    }
    rod([u-.69,peak+.79,z],[u+.69,peak+.79,z],.467,'#b2bdbd',.467,12);
    for(const k of [-.62,-.23,.23,.62])rod([u+k,peak+.79,z],[u+k+.047,peak+.79,z],.491,lime,.491,12);
    for(const s of [-1,1]){
      for(let j=0;j<12;j++){
        const pt=a=>[u+s*.69,peak+.79+.467*Math.sin(a),z+.467*Math.cos(a)];
        tri([u+s*.69,peak+.79,z],pt(j*Math.PI/6),pt((j+1)*Math.PI/6),'#a2acaa');
      }
    }
  }
  for(const side of [-1,1]){
    const edge=z+side*(d*.5+.39),u=x+side*(w*.5+.17);
    quad([a-.18,h+.1,edge],[b+.18,h+.1,edge],[b+.18,peak,z],[a-.18,peak,z],paint);
    tri([u,h+.1,f-.39],[u,h+.1,z+d*.5+.39],[u,peak,z],wall);
    for(let j=0;j<11;j++){
      const v=a+j*w/10;
      rod([v,h+.1,edge],[v,peak,z],.035,tint(paint,lime,.16),.029,4);
    }
    box(x+side*(w*.5+.012),y+1.68,z, .035,1.4,1.1,smoke);
  }
  for(let j=0;j<floors;j++){
    const l=y+2.94*j;
    for(const s of [-1,1]){
      const u=x+s*w*.306;
      box(u,l+1.53,f-.051,1.19,1.39,.13,smoke);
      box(u,l+1.53,f-.133,.062,1.42,.065,lime);
      box(u,l+2,f-.133,1.21,.045,.058,lime);
      box(u,l+.84,f-.13,1.33,.088,.25,lime);
    }
    box(x,l+1.14,f-.05,1.28,2.27,.18,'#38545a');
    if(j){
      box(x,l,f-.49,w+.12,.17,1.06,lime);
      for(const h of [.34,.84])box(x,l+h,f-.95,w,.074,.068,iron);
      for(let k=-3;k<=3;k++)box(x+k*w/6,l+.44,f-.95,.048,.88,.052,'#474c47');
    }
  }
  if(floors>1&&i%2===0){
    const u=x+w*.51;
    box(u,y+4.6,z-.67,.42,.65,1.03,'#c2c0ad');
    rod([u+.21,y+4.6,z-.67],[u+.23,y+4.6,z-.67],.254,smoke,.254,10);
    rod([u,y+4.5,z-.03],[u,y,z-.03],.041,iron);
  }
  if(shed||i%4===2){
    quad([a,y+2.71,f],[b,y+2.71,f],[b,y+2.31,f-1.62],[a,y+2.31,f-1.62],roof);
    for(const u of [a+.03,b-.03])rod([u,y,f-1.59],[u,y+2.34,f-1.59],.043,iron);
  }
}

function workyard(g){
  const {box,rod,quad}=g;
  for(const [x,z,w,d,type] of loads){
    if(type==='truck'||type==='van'){
      const van=type==='van',r=van?.335:.421;
      const point=(u,h,v)=>van?[x+v,y+h,z-u]:[x+u,y+h,z+v];
      const block=(u,h,v,a,b,c,t)=>box(...point(u,h,v),van?c:a,b,van?a:c,t);
      const size=van?d:w;
      block(0,.48,0,size,.37,2,smoke);
      block(.79,van?1.29:1.87,0,size-1.55,van?1.54:2.4,2.03,van?lime:'#a4adaa');
      block(.79,van?1.96:3.08,0,size-1.44,.14,2.09,lime);
      block(.79,.78,0,size-1.55,.17,2.07,iron);
      const u=-size/2+.8;
      block(u,1.21,0,1.58,1.45,1.98,lime);
      block(u,1.61,0,1.61,.56,2,smoke);
      block(u,1.98,0,1.62,.16,2.02,lime);
      for(const s of [-1,1]){
        for(let j=0;j<3;j++)block(u+.47+j*.46,1.65,s*1.01,.073,.62,.04,lime);
        if(van)block(.79,1.56,s*1.024,2.67,.59,.051,smoke);
        else for(let i=0;i<23;i++)block(-1.2+i*.18,1.91,s*1.022,.044,2.12,.025,'#909998');
        for(const t of [-1,1]){
          const v=t*(size/2-.94);
          rod(point(v,r,s*.82),point(v,r,s*1.08),r,dark,r,12);
          rod(point(v,r,s*1.08),point(v,r,s*1.1),r*.53,iron,r*.53,10);
        }
      }
      continue;
    }
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      const u=x+(i-2)*w/5,v=z+(j-.5)*d*.45;
      const h=y+.31+.135*Math.sin(i*1.29+j);
      if(type==='nets'){
        const paint=['#297862','#975147','#ac9c81'][(i+j)%3];
        rod([u,y,v],[u,h,v],.27,paint,.24,9);
        const tilt=.13*Math.sin(u*4);
        rod([u,h,v],[u+tilt,h+.125,v],.24,paint,.081,9);
        rod([u+tilt,h+.12,v],[u+tilt+.036,h+.16,v],.077,'#d4c6ac',.041);
        for(let r=1;r<=5;r++){
          const m=y+(h-y)*r/6;
          rod([u,m,v],[u,m+.012,v],.28-.035*r/6,tint(paint,lime,.15),.28-.035*r/6,9);
        }
      }else{
        const paint=[swatch.crate,'#226182','#369379','#ba4936',lime][(i+j)%5];
        for(let k=0;k<1+(i+j)%3;k++){
          const l=y+.326*k;
          box(u,l+.15,v,.49,.31,.51,paint);
          box(u,l+.26,v,.52,.058,.545,paint);
          box(u,l+.31,v,.41,.034,.408,'#746658');
          for(const side of [-1,1]){
            for(let m=-2;m<=2;m++)box(u+.084*m,l+.136,v+side*.26,.039,.141,.019,smoke);
            box(u,l+.21,v+side*.255,.17,.034,.021,dark);
          }
          if(k===(i+j)%3)for(let n=0;n<22;n++){
            const a=2.4*n,r=.164*Math.sqrt(n/22);
            const px=u+Math.cos(a)*r,pz=v+Math.sin(a)*r;
            rod([px-.046,l+.38-r*.3,pz],[px+.047,l+.361-r*.3,pz+.042],.026,
              ['#cec4a7','#a19583','#ded3c6'][n%3],.038,5);
          }
        }
      }
    }
  }
  // Parking strips visible in the oblique flyover, next to the van.
  for(let i=0;i<5;i++){
    const x=-13.24+2.42*i;
    box(x,y,i<1?17.9:17.42,.043,.017,i<1?3.25:4.23,'#ede6d5');
  }
  for(let i=0;i<67;i++){
    const v=11.1+.54*Math.sin(i*.18);
    rod([36+i*.17,y+.027,v],[36.17+i*.17,y+.027,11.1+.54*Math.sin((i+1)*.18)],.027,'#387c93');
  }
  // Wet shell heaps scattered between the sorting baskets, capped to a fixed triangle budget.
  for(let i=0;i<1230;i++){
    const a=i*2.4,r=(.92+.085*Math.sin(i*1.76))*Math.sqrt(i/1230),u=41.9+r*Math.cos(a),v=10.19+.61*r*Math.sin(a);
    const h=y+.039+.21*(1-r)+.021*Math.sin(i*4.26);
    const p=[u-.047,h,v-.022],q=[u+.044,h+.021,v-.045],s=[u+.012,h+.026,v+.043];
    const color=['#b2aba1','#9b7a69','#e1d5b9','#807063'][Math.floor(Math.abs(Math.sin(i*.6))*3.999)];
    g.tri(p,q,s,color);
    g.tri(p,q,[u,h-.053,v],color);
  }
}

export function waterfront(){
  const g=detailBuilder();
  promenade(g);
  buildings.forEach((b,i)=>streetHouse(g,b,i));
  workyard(g);
  return g.finish();
}
