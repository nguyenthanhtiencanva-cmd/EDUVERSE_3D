import {Color} from 'three';
import {detailBuilder} from '../vangia/detailGeometry.js';
import {finish,blocks,shore,parapets,planters,mast,mooringPosts,ramp,slope,board} from './vanGia.js';

const ivory='#eee5ce',iron='#748485',charcoal='#293335',windowGlass='#284652';
const mix=(a,b,k)=>new Color(a).lerp(new Color(b),k);
const wall=mix(finish.cream,'#fce1aa',.6),brick=mix(finish.bricks,'#ad4731',.46);
const stone=mix(finish.mud,'#acaba0',.51);
const slab='#b3b1a5';

function roof({quad,tri,rod},x,y,z,w,d,h){
  const a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;
  const l=[a+d*.31,y+h,z],r=[b-d*.31,y+h,z];
  for(const e of [f,g]){
    quad([a,y,e],[b,y,e],r,l,brick);
    for(let u=a+.28;u<b;u+=.28){
      const k=Math.min(1,Math.min(u-a,b-u)/(.31*d));
      rod([u,y,e],[u,y+h*k,e+(z-e)*k],.024,'#ca7957',.024,4);
    }
  }
  for(const [u,v] of [[a,l],[b,r]]){
    tri([u,y,f],[u,y,g],v,brick);
    for(const e of [f,g])rod([u,y,e],v,.065,'#e29768');
  }
  rod(l,r,.078,'#a6452a');
}

function facade(g,lot,ground){
  const {box,rod,quad,tri}=g;
  const {u:x,z,width:w,depth:d,floors,style}=lot;
  const y=ground(x,z),top=y+3.14*floors,f=z-d/2;
  const hall=style==='hall',hotel=style==='inn',gable=style==='gable';
  const tint=style==='grey'?'#bbc2c0':style==='white'?'#e4e6e2':hall?'#e7b18b':wall;
  box(x,(top+y)/2-.39,z,w,top-y+.78,d,tint);
  box(x,y+.16,z,w+.12,.51,d+.1,'#73766e');
  for(const side of [-1,1]){
    const edge=x+side*w*.5;
    for(let j=0;j<floors;j++){
      for(const k of [-1,0,1]){
        box(edge,y+1.68+3.14*j,z+k*d*.29,.039,1.48,.87,windowGlass);
        box(edge+side*.029,y+1.67+3.14*j,z+k*d*.29,.06,1.5,.038,ivory);
      }
    }
    rod([edge+side*.07,y,f+.21],[edge+side*.07,top,f+.21],.062,iron);
    box(edge-side*.21,top-.5,f,.35,1.43,.56,ivory);
    for(const e of [f+.57,z+d*.5-.53])box(edge,y+(top-y)/2,e,.15,top-y,.29,ivory);
  }
  for(let j=0;j<floors;j++){
    const b=y+j*3.14;
    box(x,b+3.01,z,w+.29,.19,d+.31,ivory);
    const n=hall?7:gable?8:hotel?5:3;
    for(let k=0;k<n;k++){
      const t=x+w*((k+.5)/n-.5),mid=Math.abs(t-x)<w*.29;
      const door=!j&&mid,h=door?2.62:1.56,c=b+(door?1.31:1.68);
      const wide=hall&&mid?w/n-.11:w/n*.58;
      box(t,c,f-.068,wide+.125,h+.158,.147,ivory);
      box(t,c,f-.157,wide,h,.053,windowGlass);
      box(t,c,f-.19,.043,h,.044,'#bac3b9');
      box(t,c+h*.27,f-.19,wide,.057,.037,ivory);
      box(t,b+.86,f-.193,wide+.24,.089,.28,door?charcoal:ivory);
    }
    if(j&&style!=='white'){
      const width=w*(hall?.74:hotel?.94:.86);
      box(x,b,f-.53,width,.16,1.06,ivory);
      box(x,b+.91,f-1,width,.081,.082,iron);
      for(let k=0;k<=16;k++)box(x+width*(k/16-.5),b+.47,f-1,.038,.85,.041,charcoal);
      if(hall)box(x,b+.19,f-1.03,width,.72,.12,'#9f3830');
      if(hotel)for(let k=-2;k<3;k++)box(x+k*width/5,b+1.54,f-.88,.16,3.1,.16,ivory);
    }
  }
  if(hall){
    for(const side of [-1,1]){
      box(x+side*w*.368,y+4.85,f-.64,.65,9.68,1.14,'#e6bf90');
      box(x+side*w*.373,y+4.61,f-1.23,.25,9.23,.064,finish.bricks);
    }
    box(x,y+3.05,f-1,8.4,.26,2.34,ivory);
    box(x,top+.16,z,w+.37,.38,d+.61,ivory);
    box(x,top+.5,z,w*.54,.61,d*.54,finish.bricks);
    rod([x,top+.63,z],[x,top+4,z],.052,iron);
    quad([x,top+3.92,z],[x-1.65,top+3.52,z+.19],[x-1.65,top+2.57,z+.19],[x,top+2.9,z],'#ab211a');
    // A five-point star on the cloth, lifted slightly towards the water.
    const at=i=>{
      const a=i*Math.PI/5,r=i%2?.104:.26;
      return [x-.82+r*Math.sin(a),top+3.226+r*Math.cos(a),z+.06-.115*r*Math.sin(a)];
    };
    for(let i=0;i<10;i++)tri([x-.82,top+3.226,z+.06],at(i),at(i+1),'#ffcc23');
  }else if(gable||hotel){
    roof(g,x,top+.11,z,w+.75,d+.77,hotel?1.4:1.75);
    const v=x+(hotel?-2.12:1.3),h=top+.28;
    for(const sign of [-1,1]){
      box(v+sign*1.65,y+(h-y)*.5,f-.99,.32,h-y,.42,wall);
      quad([v+sign*1.99,h,f-1.63],[v+sign*1.99,h,z],[v,h+1.48,z],[v,h+1.48,f-1.63],brick);
    }
    tri([v-2,h,f-1.63],[v+2,h,f-1.63],[v,h+1.48,f-1.63],wall);
    box(v,h+.46,f-1.68,.61,.54,.12,windowGlass);
  }else{
    box(x,top+.06,z,w+.52,.23,d+.64,ivory);
    box(x,top+.56,z+.18,w*.42,1.12,d*.41,'#b4b8b2');
    rod([x+.28,top+1.13,z],[x+.28,top+1.93,z],.47,iron,.47,10);
  }
  if(!hall&&style!=='white'){
    quad([x-w*.46,y+2.89,f-.16],[x+w*.46,y+2.89,f-.16],
      [x+w*.46,y+2.47,f-1.78],[x-w*.46,y+2.47,f-1.78],hotel?'#a46845':'#376562');
  }
}

function revetment({rod,box,quad}){
  for(let i=1;i<shore.length;i++){
    const [a,b]=shore[i-1],[c,d]=shore[i];
    if(a< -116||a>=49||a===-55||a===-3.5)continue;
    const y=a< -40?1.34:1.266;
    const p=(t,h,z)=>[a+t*(c-a),y+h,b+t*(d-b)+z];
    // Horizontally staggered stone courses on the sloping quay.
    const n=Math.ceil(Math.hypot(c-a,d-b)/1.06);
    for(let j=0;j<9;j++){
      const h=.05-.36*j,shift=j%2*.49;
      for(let k=0;k<n+(j%2);k++){
        const l=Math.max(0,(k-shift)/n),r=Math.min(1,(k+1-shift)/n);
        const tone=.45+.17*Math.sin(k*31+j*17);
        quad(p(l,h,-j*.124),p(r,h,-j*.124),p(r,h-.36,-(j+1)*.124),p(l,h-.36,-(j+1)*.124),mix(finish.mud,stone,tone));
      }
    }
    quad(p(0,0,0),p(1,0,0),p(1,0,4.21),p(0,0,4.21),slab);
    rod(p(0,.081,.11),p(1,.081,.11),.138,'#c4bca8',.138,4);
  }
  for(const {a,b,c,d,distance} of parapets){
    const n=Math.ceil(distance/2.73);
    for(let j=0;j<=n;j++){
      const x=a+(c-a)*j/n,z=b+(d-b)*j/n+.14;
      box(x,1.584,z,.17,.57,.19,'#d5cfb9');
      box(x,1.88,z,.19,.084,.22,'#9c4236');
    }
    rod([a,1.76,b+.14],[c,1.76,d+.14],.052,iron);
  }
}

function ferryApron({box,rod,quad}){
  const {u,z,y,run,width,padWidth,padDepth}=ramp;
  const a=u-width/2,b=u+width/2;
  box(u,y-.53,z+padDepth*.5,padWidth,1.06,padDepth,'#aaa498');
  const p=(x,t)=>[x,slope(t),t];
  quad(p(a,z),p(b,z),p(b,z-run),p(a,z-run),slab);
  for(const x of [a,b]){
    quad(p(x,z),p(x,z-run),[x,-2.19,z-run],[x,-2.19,z],stone);
    for(let i=0;i<12;i++){
      const k=z-run*i/12,j=k-run/12;
      rod(p(x,k),p(x,j),.088,i%2?'#e7e1ce':'#a44532',.088,4);
    }
    box(x,y+.36,z+.26,.17,.72,.17,charcoal);
    box(x,y+.49,z+.26,.19,.19,.19,'#f2b34e');
    box(x,y+.012,z+padDepth*.48,.069,.012,padDepth*.88,ivory);
  }
  for(let j=0;j<38;j++){
    const r=z-.12-j*run/38;
    rod(p(a+.13,r),p(b-.13,r),.019,'#766e62',.019,4);
  }
  for(let i=0;i<4;i++)box(u,y+.01,z+1+i*1.83,.084,.014,1.05,'#d6b962');
  box(board.u,board.y,board.z,3.4,1.29,.114,iron);
  for(const s of [-1,1])box(board.u+1.22*s,y+1.09,board.z,.107,2.21,.107,iron);
  // Parked van off the lane at the top of the ramp.
  const x=-59.25,t=22.81;
  box(x,2.43,t,1.95,1.46,4.1,'#dbd5c5');
  box(x,2.73,t,1.98,.64,4.12,windowGlass);
  box(x,3.16,t,2,.18,4.14,ivory);
  for(const s of [-1,1]){
    for(const v of [-1.28,1.28]){
      rod([x+s*.8,1.69,t+v],[x+s*1.04,1.69,t+v],.36,charcoal,.36,10);
      rod([x+s*1.03,1.69,t+v],[x+s*1.06,1.69,t+v],.208,iron,.208,10);
    }
    for(let j=0;j<5;j++)box(x+s*.99,2.77,t-1.86+j*.88,.063,.65,.08,ivory);
    box(x+s*.65,2,t-2.07,.42,.24,.08,'#fae2af');
  }
  // Weathered post clusters and lateral braces west of the apron.
  for(const {u,z} of mooringPosts){
    const top=u< -100?3.3:1.75;
    for(const s of [-1,1])for(const r of [-1,1]){
      const x=u+1.23*s,t=z+r*1.26;
      rod([x,-6,t],[x,top,t],.128,'#624937');
      rod([x,top-.32,t],[x-s*2.46,top-.32,t],.071,iron);
      rod([x,top-.32,t],[x,top-.32,t-r*2.52],.071,iron);
      rod([x,-.43,t],[x-s*2.46,top-.41,t],.053,iron);
    }
  }
}

function detail(g,ground){
  const {box,rod}=g;
  for(const [u,z] of planters){
    const y=ground(u,z);
    box(u,y+.17,z,1,.35,1,stone);
    box(u,y+.35,z,1.04,.09,1.04,slab);
    box(u,y+.387,z,.86,.06,.86,finish.mud);
  }
  for(const [x,z] of [[-4.65,-11.15],[12.81,1.95],[-26.17,8.96],[-43.86,18.34],[-75,18.91],[37,4.23]]){
    const y=ground(x,z);
    rod([x,y-.21,z],[x,y+5.78,z],.076,iron,.045);
    rod([x,y+5.24,z],[x,y+5.88,z-.65],.043,iron);
    box(x,y+5.87,z-.88,.31,.15,.74,'#566164');
    box(x,y+5.78,z-.88,.27,.069,.68,'#ffe3ad');
  }
  const {u,z}=mast,y=ground(u,z);
  const pin=(i,j)=>{
    const a=i*Math.PI*2/3,d=1.61-j*.113;
    return [u+d*Math.cos(a),y+j*2.78,z+d*Math.sin(a)];
  };
  for(let i=0;i<3;i++)for(let j=0;j<12;j++){
    const paint=j>7&&j%2===1?'#a34d3d':iron;
    rod(pin(i,j),pin(i,j+1),.079,paint,.049);
    rod(pin(i,j),pin(i+1,j),.059,iron);
    rod(pin(i,j),pin(i+1,j+1),.032,iron);
    if(j===8||j===10||j===11){
      const [x,h,b]=pin(i,j);
      box(x,h+.69,b,.28,1.17,.33,'#cbccc0');
    }
  }
}

// Low covered craft in the QTV panorama. Stretched canvas over four transverse ribs.
export function coveredSkiff(){
  const {rod,quad,box,finish}=detailBuilder();
  const sections=[[-2.93,.74,0],[-2,.91,0],[.9,.96,.03],[2.18,.63,.18],[3.06,.07,.31]];
  for(const side of [-1,1]){
    const section=([z,w,r])=>[[0,r-.48,z],[side*w*.81,r-.14,z],[side*w,r+.39,z],
      [side*w,r+.47,z],[side*w*.84,r+.53,z],[0,r+.54,z]];
    for(let i=1;i<sections.length;i++){
      const a=section(sections[i-1]),b=section(sections[i]);
      [charcoal,'#193e62','#d2d7c7','#38608c','#474440'].forEach((c,j)=>quad(a[j],a[j+1],b[j+1],b[j],c));
    }
    const t=z=>[side*.76,.92,z],ridge=z=>[0,1.16,z];
    for(let i=0;i<4;i++){
      const z=-2.27+i*1.18;
      rod([side*.81,.47,z],t(z),.031,iron);
      rod(t(z),ridge(z),.03,iron);
      if(i)quad(t(z-1.18),t(z),ridge(z),ridge(z-1.18),i%2?'#203b63':'#234572');
    }
    rod([side*.64,.29,-2.92],[side*.64,.63,-2.92],.056,'#a5afaf');
  }
  box(0,.24,-2.96,1.47,.51,.068,'#1b3156');
  box(0,.21,-3.11,.41,.82,.39,charcoal);
  return finish();
}

export function vanGiaWaterfront(ground){
  const g=detailBuilder();
  for(const lot of blocks)facade(g,lot,ground);
  revetment(g);
  ferryApron(g);
  detail(g,ground);
  return g.finish();
}
