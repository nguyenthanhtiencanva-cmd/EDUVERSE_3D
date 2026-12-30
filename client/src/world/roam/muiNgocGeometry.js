import {Color} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {detailBuilder} from '../vangia/detailGeometry.js';
import {buildings,loads,walls,yardY as y,face,slipHeight,rim,street,streetAt,roadScale,dividers} from './muiNgoc.js';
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
  // The passenger forecourt opens into a second apron to the south-east.
  // Cut the strips at every corner so they follow the same curve as the wall.
  const start=u=>u>=-10.6&&u< -7.2?11:u>=-7.2&&u<7.2?13.4:
    u>=35&&u<48?face(u)+1.45:face(u)+.35;
  const cuts=[...new Set([-84,-10.6,-7.2,7.2,35,48,92,...rim.map(([x])=>x),
    ...Array.from({length:45},(_,i)=>4*i-84)])].filter(v=>v>=-84&&v<=92).sort((a,b)=>a-b);
  const back=u=>streetAt(u)+6;
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],d=start(a+.0001),e=start(b-.0001);
    const tone=a>=35&&a<48?tint(swatch.sand,iron,.34):a<-52?'#c7b287':
      a>=34?'#a09d90':tint('#c6b8a6','#b7b19f',.47+.21*Math.sin(i*2));
    quad([a,y-.011,d],[a,y-.011,back(a)],[b,y-.011,back(b)],[b,y-.011,e],tone);
    if(a<32)quad([a,y-.009,d],[a,y-.009,back(a)],[a+.019,y-.009,back(a)],[a+.019,y-.009,d],'#95897c');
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
  // A concrete road with a narrow shoulder, curved through the opening in the trees.
  const edge=(u,z,d,h)=>[u,y+h,z+d*roadScale(u)];
  for(let i=1;i<street.length;i++){
    const [a,b]=street[i-1],[c,d]=street[i];
    const line=(lo,hi,height,paint)=>quad(edge(a,b,lo,height),edge(c,d,lo,height),
      edge(c,d,hi,height),edge(a,b,hi,height),paint);
    line(-4.84,4.84,.002,'#a49784');
    line(-3.72,3.72,.016,'#88877e');
    line(3.53,3.72,.028,'#b8b6ad');
    if(a>18||c< -12)line(-3.72,-3.52,.028,'#c0beb3');
    if(i%2===0){
      const [u,,z]=edge(a,b,4.48,0);
      rod([u,y,z],[u,y+6.31,z],.124,iron,.061);
      rod([u,y+5.91,z],[u,y+6.54,z-1.46],.041,iron);
      box(u,y+6.54,z-1.64,.38,.165,.87,'#596363');
      box(u,y+6.46,z-1.64,.31,.038,.71,'#fff3c1');
    }
  }
  // Low boundary of the second court, broken at the entrance and pedestrian paths.
  for(const [[a,b],[c,d]] of dividers){
    for(let i=0;i<6;i++){
      const t=i/6;
      box(a+(c-a)*t,y+.49,b+(d-b)*t,.25,1,.25,lime);
    }
    for(const h of [.18,.81])rod([a,y+h,b],[c,y+h,d],h>.5?.062:.18,iron,undefined,4);
  }
}

function streetHouse({quad,box,rod,tri},[x,z,w,d,floors,finish],i){
  const h=y+floors*2.94,a=x-w/2,b=x+w/2,f=z-d/2;
  const station=finish==='station',shed=finish==='shed',tile=finish==='tile';
  const wall=station?plaster:[lime,'#b6ceca','#d6c698','#e2dfd5','#91aeab','#b9c8cd'][i%6];
  box(x,(y+h)/2-.49,z,w,h-y+.98,d,wall);
  box(x,y+.09,z,w+.06,.48,d+.06,'#7e8983');
  box(x,h-.021,z,w+.43,.2,d+.41,lime);
  const paint=tile?i%2?'#af5844':'#9e4c38':finish==='green'?'#8faca0':finish==='flat'?'#a6a398':
    ['#546671','#637c86','#637884','#465968','#698a91'][i%5];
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
  const peak=h+(tile?1.47:finish==='flat'?.14:.67);
  if(i>6&&i<buildings.length-6){
    // Secondary frontages share a lighter mesh with hipped, flat or corrugated roofs.
    const inset=tile?1.82:0;
    for(const side of [-1,1]){
      const edge=z+side*(d/2+.28),end=x+side*(w/2+.16);
      quad([a-.16,h+.11,edge],[b+.16,h+.11,edge],[b+.16-inset,peak,z],[a-.16+inset,peak,z],paint);
      tri([end,h+.11,f-.28],[end,h+.11,z+d/2+.28],[end-side*inset,peak,z],paint);
      for(let k=0;k<floors;k++)box(x+side*w*.276,y+k*2.94+1.64,f-.031,1.4,1.37,.065,smoke);
      box(end-side*.14,h-1.47,z,.06,1.3,1.5,smoke);
    }
    box(x,y+1.22,f-.03,1.79,2.48,.085,'#43636a');
    if(floors>1){
      box(x,y+2.97,f-.49,w,.17,1.07,lime);
      box(x,y+3.36,f-1,w,.62,.072,iron);
    }else quad([a,y+2.67,f],[b,y+2.67,f],[b,y+2.41,f-1.29],[a,y+2.41,f-1.29],paint);
    if(finish==='flat'){
      // Shallow parapets, stair enclosure and cylindrical rooftop water storage.
      for(const s of [-1,1]){
        box(x+s*(w/2-.02),peak+.18,z,.15,.36,d+.21,lime);
        box(x,peak+.18,z+s*(d/2-.02),w,.36,.15,lime);
      }
      box(x+1.17,peak+.86,z+2.01,2.92,1.72,2.77,wall);
      box(x+1.17,peak+1.75,z+2.01,3.26,.13,3.04,paint);
      rod([x-1.55,peak,z+2],[x-1.55,peak+1.56,z+2],.68,'#aab8ba',.68,10);
      box(x-1.55,peak+1.56,z+2,.99,.07,.99,iron);
    }else{
      box(x,peak+.021,z,w-2*inset,.05,.135,tint(paint,lime,.21));
      if(!tile)for(let k=1;k<10;k++){
        const u=a+k*w/10;
        for(const s of [-1,1])quad([u,peak+.009,z],[u+.058,peak+.009,z],
          [u+.058,h+.12,z+s*d*.5],[u,h+.12,z+s*d*.5],tint(paint,lime,.13));
      }
    }
    return;
  }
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
  // White parking bay ends, aligned with the south wall.
  for(let i=0;i<=6;i++){
    const a=-4.39-i*2.78,b=15.32+i*1.36;
    quad([a+.98,y+.004,b-2.15],[a-1.03,y+.004,b+2.31],[a-.96,y+.004,b+2.34],[a+1.05,y+.004,b-2.12],'#e1dac6');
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

// Sedans and crossovers share a wheelbase with the shuttle vans.
export function parkedCar(paint,tall){
  const {box,rod,quad,finish}=detailBuilder();
  const glass='#1b343e',trim='#263339',top=tall?1.72:1.46;
  const rear=tall?-2.09:-1.54;
  const cabin=tall?-1.62:-1.05;
  box(0,.397,0,1.77,.286,4.4,trim);
  box(0,.699,0,1.809,.473,4.42,paint);
  box(0,.937,0,1.76,.085,4.25,paint);
  box(0,top,(cabin+.56)*.5,1.49,.087,.61-cabin,paint);
  for(const sign of [-1,1]){
    const z=sign<0?rear:1.39,t=sign<0?cabin:.56;
    quad([-.862,.978,z],[.862,.978,z],[.718,top,t],[-.718,top,t],glass);
    const x=.87*sign;
    quad([x,.977,rear],[x,.977,1.39],[sign*.73,top,.56],[sign*.73,top,cabin],glass);
    for(const [a,b] of [[1.39,.56],[-.46,-.46],[rear,cabin]])
      rod([x,.977,a],[sign*.734,top,b],.049,paint,.053,5);
    box(sign*.948,1.066,.803,.232,.109,.18,paint);
    for(const v of [-1.02,-.06])box(sign*.915,.854,v,.021,.035,.237,iron);
    box(sign*.626,.817,2.216,.44,.118,.043,'#ecf4ef');
    box(sign*.684,.797,-2.216,.382,.176,.047,'#ac2a24');
    box(0,.486,sign*2.219,1.68,.106,.064,paint);
    box(0,.61,sign*2.25,.395,.112,.023,lime);
    if(tall)rod([sign*.651,top+.064,-1.59],[sign*.651,top+.064,.49],.032,iron);
  }
  box(0,.75,2.211,.78,.224,.039,trim);
  for(let j=0;j<3;j++)box(0,.69+.068*j,2.24,.7,.015,.01,iron);
  return finish();
}

export function waterfront(){
  const g=detailBuilder();
  promenade(g);
  workyard(g);
  const meshes=buildings.map(([u,z,w,d,floors,finish,yaw],i)=>{
    const local=detailBuilder();
    streetHouse(local,[0,0,w,d,floors,finish],i);
    return local.finish().rotateY(yaw).translate(u,0,z);
  });
  meshes.push(g.finish());
  const result=mergeGeometries(meshes);
  meshes.forEach(m=>m.dispose());
  return result;
}
