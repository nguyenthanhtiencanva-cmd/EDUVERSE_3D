import paint2026 from '../../education/mui-ngoc-observations.json' with {type:'json'};
import {Color} from 'three';
import {detailBuilder} from '../vangia/detailGeometry.js';
import {staircase} from './cabinMotion.js';
import {quayY,plazaY,colors,fenders} from './harbors.js';

const paint=(rgb,k=1)=>new Color(...rgb.map(v=>Math.min(1,k*v/255))).convertSRGBToLinear();
const concrete=paint(colors.quay,1.24),gold=paint(colors.truss,1.16),tile=paint(colors.tile);
const steel='#899999',rust='#99513d',iron='#363f44',tar='#22242a',rope='#968268';
const lime='#efe9d5',red='#aa4933',green='#225f68',blue='#185784',glass='#29424d';

function tire({rod,quad},x,y,z,yaw,r=.36){
  const pt=(a,d,w)=>[x+Math.cos(a)*d*Math.cos(yaw)+w*Math.sin(yaw),y+Math.sin(a)*d,
    z-Math.cos(a)*d*Math.sin(yaw)+w*Math.cos(yaw)];
  const section=[[.54,-.15],[.54,.15],[.86,.241],[1,.16],[1,-.16],[.86,-.241]];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8;
    for(let k=0;k<6;k++){
      const [d,w]=section[k],[e,v]=section[(k+1)%6];
      quad(pt(a,d*r,w*r),pt(b,d*r,w*r),pt(b,e*r,v*r),pt(a,e*r,v*r),k===3?'#303337':tar);
    }
  }
  rod(pt(1.55,.58*r,.23*r),pt(1.6,1.79*r,-.25*r),.019,rope);
}
function rail(g,x,z,endX,endZ,y,y1=y){
  const {rod}=g,n=Math.ceil(Math.hypot(endX-x,endZ-z)/1.86);
  for(let i=0;i<=n;i++){
    const t=i/n,u=x+(endX-x)*t,v=z+(endZ-z)*t,h=y+(y1-y)*t;
    rod([u,h-.04,v],[u,h+.96,v],.041,rust,.036,7);
    rod([u,h+.32,v],[u,h+.81,v],.042,steel);
  }
  for(const h of [.39,.927])rod([x,y+h,z],[endX,y1+h,endZ],.034,steel,.034,8);
}
function cleat({rod},x,y,z){
  rod([x,y,z],[x,y+.24,z],.092,iron,.064,8);
  rod([x-.157,y+.24,z],[x+.158,y+.24,z],.057,iron);
}
// Irregular angular riprap. Each piece has its own water stain from the quay shader.
function riprap({quad,tri},ground,x,z,count,dx,dz){
  let seed=492;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rocks=['#888477','#858789','#8e8578','#686963','#aa927a','#a29d91'];
  for(let j=0;j<count;j++){
    const px=x+dx*rand(),pz=z+dz*rand(),py=ground(px,pz);
    const s=.13+rand()*.34;
    const stone=rocks[j%rocks.length];
    const peak=[px+.15*s,py+s*(.19+rand()*.59),pz];
    const rim=[],low=[];
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.35*rand(),r=s*(.62+.42*rand());
      const u=r*Math.cos(a),v=r*.76*Math.sin(a);
      rim.push([px+u,py+(.05+.28*rand())*s,pz+v]);
      low.push([px+u*1.21,py-s*1.15,pz+v*1.19]);
    }
    for(let i=0;i<6;i++){
      const k=(i+1)%6;
      tri(rim[k],rim[i],peak,stone);
      quad(low[i],rim[i],rim[k],low[k],stone);
    }
  }
}
function buoy({rod},x,y,z,sign){
  const v=a=>[x,y+.295*Math.cos(a),z+.295*Math.sin(a)];
  for(let i=0;i<24;i++)rod(v(i*Math.PI/12),v((i+1)*Math.PI/12),.0705,i%6<2?lime:'#e35224',.0705,7);
  for(const d of [-.26,.26])rod([x-sign*.065,y+.15,z+d],[x,y+.42,z+d],.018,rope);
}
function mooringLine({rod},x,y,z){
  for(let i=0;i<60;i++){
    const v=k=>[x+(.17+.002*k)*Math.cos(k*.41),y+.037+.00023*k,z+(.14+.002*k)*Math.sin(k*.41)];
    rod(v(i),v(i+1),.024,'#ad9362',.024,5);
  }
}
function bench({box},x,y,z){
  for(let i=-2;i<=2;i++)box(x,y+.432,z+i*.115,2.2,.055,.106,'#936044');
  for(let i=0;i<3;i++)box(x,y+.64+i*.121,z+.289,2.2,.11,.058,'#a87351');
  for(const side of [-.82,.82])box(x+side,y+.194,z,.09,.421,.54,iron);
}

// Repeated at the existing full-scale terminal along the inner face of the pontoon.
export function pontoonFenders(){
  const g=detailBuilder();
  for(const x of [-12,-9,-6,-3,0,12,15,18,21,24]){
    tire(g,x,-2.84,-25.86,0,.37);
    tire(g,x+.11,-3.51,-25.86,0,.35);
    cleat(g,x,-2.5,-26.24);
    g.rod([x,-2.31,-26.24],[x,-2.66,-25.78],.021,rope);
  }
  return g.finish();
}

export function islandJetty(ground=()=>0){
  const g=detailBuilder(),{box,rod}=g;
  box(5.25,quayY-1.8,2.95,17.5,3.635,5.9,concrete);
  for(const [start,end,level] of [[0,5.8,0],[5.8,6.16,1],[6.16,6.52,2],[6.52,11.6,3]]){
    const y=quayY-.136*level;
    box(2.7,y-.33,-(start+end)*.5,3.4,.65,end-start,paint(colors.quay));
    box(2.7,y-.055,-(start+end)*.5,3.43,.124,end-start,'#c8c3b6');
    if(level)box(2.7,y-.066,-start+.01,3.42,.13,.033,'#63b7ae');
  }
  // T-head on piles. Retain the existing service-boat berth on the east.
  box(-2.2,quayY-.725,-10.1,6.4,.634,3,concrete);
  box(-2.2,quayY-.45,-10.1,6.43,.096,3.02,'#c8c3b6');
  for(const u of [-4.88,-2.21,.13,1.57,3.84]){
    for(const w of u<1?[9.04,11.21]:[.78,3.65,5.93,8.91,11.21]){
      const h=w>5.8?quayY-.408:quayY;
      rod([u,-5.98,-w],[u,h-.32,-w],.21,concrete,.23,8);
      box(u,h-.63,-w,.67,.54,.69,concrete);
      rod([u,-.56,-w],[u,.16,-w],.227,'#505143',.225,8);
    }
  }
  rail(g,-3.81,-11.49,1.08,-11.49,quayY-.408);
  rail(g,-5.28,-8.72,1,-8.72,quayY-.408);
  rail(g,-5.28,-8.72,-5.28,-11.49,quayY-.408);
  for(const x of [-3.57,-2.65,-.45]){
    tire(g,x,.37,-11.72,0,.34);
    cleat(g,x,quayY-.408,-11.2);
  }
  for(const side of [-1,1]){
    const x=2.7+side*1.62;
    rail(g,x,0,x,-5.72,quayY);
    rail(g,x,-5.72,x,-6.86,quayY,quayY-.408);
    rail(g,x,-6.86,x,-8.57,quayY-.408);
    fenders.forEach((w,i)=>{
      if(side<0&&w>8.45)return;
      const y=quayY-(w>6?.408:0);
      const u=2.7+side*1.808;
      tire(g,u,y-.391,-w,side*Math.PI/2,.365);
      tire(g,u,y-1.037,-w-.073*Math.sin(i),side*Math.PI/2,.332);
      rod([x,y+.09,-w+.21],[u,y-.33,-w],.022,rope);
      cleat(g,x,y,-w+.24);
    });
  }
  buoy(g,1.015,quayY+.56,-3.3,-1);
  mooringLine(g,3.83,quayY-.408,-10.86);
  riprap(g,ground,4.62,-.04,195,10.67,-1.62);
  riprap(g,ground,-5.21,-.05,142,5.79,-1.65);
  // Rope, insulated fish boxes and mooring hardware along the waiting-room edge.
  for(const [x,y,z] of [[12.3,0,1.3],[13.22,0,1.19],[13.14,.54,1.19]]){
    box(x,quayY+y+.24,z,.854,.48,.69,'#dad8c2');
    box(x,quayY+y+.497,z,.864,.082,.70,'#f4f1e2');
    for(const side of [-1,1])box(x+side*.248,quayY+y+.27,z,.048,.554,.718,blue);
  }
  rail(g,1.1,-11.49,4.3,-11.49,quayY-.408);
  bench(g,12.66,quayY,3.66);
  return g.finish();
}

export function mainlandApron(ground=()=>0){
  const g=detailBuilder(),{box,rod}=g;
  box(0,plazaY-1.82,8.7,14.4,3.64,9.4,concrete);
  box(0,plazaY,8.7,14.42,.034,9.4,tile);
  box(-8.9,plazaY-1.8,9.5,3.4,3.6,3,concrete);
  for(let i=0;i<12;i++)box(-8.9,plazaY-.18*(i+1)-1.52,8-(i+.5)*.58,3.4,3.04,.58,concrete);
  rail(g,-10.53,8,-10.53,1.04,plazaY,plazaY-2.16);
  riprap(g,ground,-10.71,5.82,105,-4.26,-2.4);
  riprap(g,ground,7.34,5.79,170,6.57,-2.36);
  // Keep rocks below the shoulders. The tidal gangway owns the middle strip.
  for(const x of [-7.01,1.81])riprap(g,ground,x,3.96,70,5.2,-1.26);
  for(const d of [-1,1]){
    rail(g,d*1.29,4.13,d*7.14,4.13,plazaY);
    bench(g,d*(d<0?5.3:4.99),plazaY,7);
    for(let i=0;i<3;i++){
      const x=d*(1.37+i*.64);
      rod([x,plazaY,4.8],[x,plazaY+1.81,4.8],.044,steel);
      if(i<2)for(let k=1;k<4;k++)rod([x,plazaY+.46*k,4.8],[x+d*.64,plazaY+.46*k,4.8],.018,iron);
    }
  }
  // Ticket window on the tiled apron. Leave the centre clear to the gangway.
  const desk=-2.68;
  box(desk,plazaY+.48,5.59,1.92,.94,.5,green);
  for(let i=0;i<16;i++)box(desk-.9+i*.12,plazaY+.49,5.849,.103,.78,.033,'#287570');
  box(desk,plazaY+.996,5.59,2,.076,.61,'#c59663');
  box(desk-.54,plazaY+1.092,5.58,.47,.14,.31,'#dadbd3');
  box(desk-.54,plazaY+1.159,5.69,.31,.025,.069,tar);
  for(let i=0;i<4;i++)box(desk+.47,plazaY+1.05+i*.024,5.71,.24,.016,.14,i%2?lime:'#ecb43a');
  for(const x of [desk-.91,desk+.91])rod([x,plazaY,5.5],[x,plazaY+2.54,5.5],.046,green);
  for(let j=0;j<13;j++){
    const x=desk+(j-6)*.182,c=j%2?'#f7e7bf':'#cd5d31';
    box(x,plazaY+2.59,5.11,.182,.068,2.05,c);
    box(x,plazaY+2.511,6.11,.182,.136,.061,c);
  }
  box(desk,plazaY+2.16,5.55,1.68,.63,.08,green);
  return g.finish();
}

// The hinge is at the tile edge. Stretch along Z as the free end follows the tide.
export function gangway(){
  const {rod,box,finish}=detailBuilder();
  box(0,-.13,-5,2.23,.222,10,iron);
  for(let i=0;i<56;i++)box(0,-.028,-(i+.5)*10/56,2.17,.072,.169,i%3?'#846955':'#745747');
  for(const x of [-1.07,1.07]){
    for(const y of [-.14,.88])box(x,y,-5,.105,.105,10.04,gold);
    for(let i=0;i<16;i++){
      const y=i%2?.88:-.14;
      rod([x,y,-i*.625],[x,.74-y,-(i+1)*.625],.054,gold,.054,5);
    }
    for(const z of [0,-5,-10])box(x,.37,z,.08,1.12,.08,gold);
  }
  return finish();
}
export function floatingDeck(){
  const g=detailBuilder(),{box,rod}=g;
  box(-1,-.65,-7.5,13.92,1.08,2.96,'#2b9999');
  for(let i=0;i<14;i++)box(-1,-.066,-6.11-i*.214,14,.137,.203,i%3?'#795e4b':'#6c5342');
  for(const x of [-7.91,5.91]){
    rail(g,x,-6.05,x,-8.96,0);
    rod([x,0,-8.75],[x,2.77,-8.75],.042,rust);
    cleat(g,x,0,-6.32);
  }
  for(const x of [-7.44,-5,-3.4,.29,3.54,5.56]){
    tire(g,x,-.29,-9.084,Math.PI,.314);
    cleat(g,x,0,-8.87);
  }
  mooringLine(g,-6.84,0,-6.64);
  for(const [x,dx] of [[-7.9,-3.5],[.23,3.56]])rail(g,x,-8.9,dx,-8.9,0);
  return g.finish();
}

export function waitingRoom(mainland){
  const {box,rod,quad,tri,finish}=detailBuilder();
  const w=mainland?5.12:4.14;
  const eave=3.17;
  box(0,1.46,.24,2*w,2.92,3.18,mainland?'#f6deb0':'#f1e3bb');
  box(0,.23,.22,w*2+.1,.46,3.35,'#727773');
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=side*(1.54+i*(w-1.99)/2);
      box(x,1.64,-1.39,.88,1.48,.11,glass);
      for(const h of [.89,1.94,2.4])box(x,h,-1.454,.94,.044,.052,lime);
      box(x,1.65,-1.453,.034,1.5,.048,lime);
    }
    for(const x of [1.04,w-.22])box(side*x,1.54,-1.58,.158,3.08,.24,lime);
    box(side*w,1.59,.07,.085,1.72,2.53,glass);
    for(let z=-1;z<1.6;z+=.56)box(side*(w+.05),1.59,z,.052,1.78,.032,lime);
    const x=side*(w+.48);
    tri([x,eave,-2.73],[x,eave,2.31],[x,eave+1.12,.13],lime);
    for(const z of [-2.51,1.87])rod([side*(w-.23),0,z],[side*(w-.23),3.24,z],.063,steel);
    for(const i of [-.02,.17,.33])box(side*(w-.2),i+.24,-2.51,.2,.06,.2,green);
  }
  for(const z of [-2.73,2.31]){
    const d=w+.48;
    quad([-d,eave,z],[d,eave,z],[d,eave+1.12,.13],[-d,eave+1.12,.13],mainland?'#8da58a':red);
    for(let i=0;i<=64;i++){
      const x=(i/32-1)*d;
      rod([x,eave,z],[x,eave+1.12,.13],.022,mainland?'#a8b999':'#c4724f',.022,4);
    }
  }
  box(0,3.03,-.11,w*2+.98,.26,5.09,lime);
  box(0,2.92,-2.61,2*w+.9,.156,.12,green);
  box(0,1.29,-1.412,1.69,2.58,.12,'#344b51');
  for(const x of [-.836,0,.836])box(x,1.28,-1.487,.059,2.56,.069,steel);
  for(const x of [-.13,.13])rod([x,1,-1.53],[x,1.36,-1.53],.022,lime);
  return finish();
}

export function coaster(){
  const {box,quad,rod,finish}=detailBuilder();
  const ribs=[[-10.85,1.61,0],[-8,2.26,0],[6.94,2.26,0],[9.17,1.83,.35],[11.1,.06,.74]];
  for(let i=1;i<ribs.length;i++){
    const at=(j,d,side)=>{
      const [z,w,y]=ribs[j];
      return [side*(w+(d<0?-.24:0)),y+d,z];
    };
    for(const side of [-1,1]){
      const band=(h,tint,top)=>quad(at(i-1,h,side),at(i,h,side),at(i,top,side),at(i-1,top,side),tint);
      band(-1.2,'#814332',.37);band(.37,'#253b41',1.31);band(1.31,steel,1.42);
    }
    quad(at(i-1,1.42,-1),at(i-1,1.42,1),at(i,1.42,1),at(i,1.42,-1),'#826c5d');
  }
  box(0,.12,-10.85,3.22,2.58, .08,'#283635');
  box(0,2.54,-7.83,3.83,2.28,4.04,lime);
  box(0,3.72,-7.33,4.21,.88,3.31,glass);
  box(0,4.21,-7.33,4.35,.19,3.54,lime);
  box(.63,4.63,-9.6,.89,2.4,.89,iron);
  for(const z of [-2.98,1.65,6.27]){
    box(0,1.84,z,3.56,.84,4.39,rust);
    box(0,2.28,z,3.6,.12,4.4,'#847871');
  }
  for(const z of [-5.4,8.52]){
    rod([0,1.74,z],[0,6.15,z],.081,steel,.04);
    rod([0,6.04,z],[0,2.25,2.35],.024,iron);
  }
  return finish();
}

// Enclosed GRP launch with rear boarding, lifejackets on the seats and twin outboards.
export function expressBoat(){
  const {quad,box,rod,tri,finish}=detailBuilder();
  const ribs=[[-3.83,1.09,0],[-2.8,1.21,0],[.8,1.23,.033],[2.19,1.12,.12],[3.4,.67,.29],[4.18,.045,.49]];
  for(const sign of [-1,1]){
    function ring([z,w,r]){
      const x=sign*w;
      return [[0,-.61+r,z],[x*.86,-.22+r,z],[x,.12+r,z],[x,.59+r,z],[x,.66+r,z],
        [x,.77+r,z],[x*.93,.83+r,z],[x*.88,.44+r*.18,z],[0,.44+r*.18,z]];
    }
    for(let i=1;i<ribs.length;i++){
      const a=ring(ribs[i-1]),b=ring(ribs[i]);
      [iron,red,new Color(paint2026.launch).lerp(new Color('#ffc347'),.84),blue,tar,lime,lime,'#aba89b'].forEach((t,j)=>quad(a[j],a[j+1],b[j+1],b[j],t));
    }
    const pt=(y,z)=>[sign*(1.13-.095*(y-.82)),y,z];
    // Offset doorways line up with the pontoon in either direction.
    const frames=[[-2.81,-2.66],[-1.61,-1.52],[-.49,-.45],[.28,.28],[1.72,1.04]];
    const door=sign>0?1:3;
    for(const [i,[z,top]] of frames.entries()){
      rod(pt(.78,z),pt(2.46,top),.069,lime);
      if(i===door||i===frames.length-1)continue;
      const [next,roof]=frames[i+1];
      quad(pt(.81,z),pt(.81,next),pt(2.43,roof),pt(2.43,top),glass);
      rod(pt(1,z),pt(1,next),.033,steel);
    }
    box(sign*1.19,.811,sign>0?-1.08:.71,.4,.097,.92,tar);
    box(sign*1.38,.85,sign>0?-1.08:.71,.038,.042,.91,'#ffb733');
    rod([sign*.87,.91,2.24],[sign*.28,1.36,3.71],.024,steel);
    for(let i=0;i<4;i++){
      if(sign>0&&i===1||sign<0&&i===3)continue;
      const z=-2.22+i*.83;
      box(sign*.585,.69,z,.607,.19,.53,'#ce7532');
      box(sign*.585,1.02,z-.22,.607,.64,.146,'#f17627');
      box(sign*.585,1.02,z-.14,.612,.082,.026,'#643922');
    }
    buoy({rod},sign*1.196,1.48,-2.19,sign);
    for(const z of [1.91,2.44,2.94,3.44]){
      const x=sign*(1.05-.51*(z-1.91));
      rod([x,.84+.17*(z-1.91),z],[x,1.05+.20*(z-1.91),z],.022,steel);
    }
    box(sign*.48,.11,-4.04,.61,1.11,.59,'#333944');
    box(sign*.48,.59,-4.07,.67,.65,.73,'#4f5760');
    box(sign*.48,.58,-4.45,.53,.064,.021,lime);
    rod([sign*.99,.72,-3.7],[sign*.96,1.03,-3.32],.027,steel);
  }
  box(0,.21,-3.8,2.17,1.02,.09,lime);
  // Non-slip aisle, a centre opening in the windscreen and two transom steps.
  box(0,.453,-.61,.526,.026,3.32,'#697775');
  for(const s of [-1,1]){
    for(let i=0;i<2;i++){
      const y=.597+i*.17,z=s*(2.42+i*.476);
      box(0,y,z,1.64,.33,.49,'#859394');
      box(0,y+.174,z,1.63,.026,.45,tar);
      box(0,y+.19,z-.194*s,1.58,.014,.038,'#efa633');
    }
    const z=s===1?-1.08:.71;
    box(s*.799,.565,z,.45,.205,.73,steel);
    box(s*.799,.673,z,.44,.016,.71,tar);
    quad([s*1.1,.79,1.76],[s*.36,.79,1.76],[s*.36,2.44,1.09],[s*.98,2.44,1.09],glass);
    for(const x of [.36,1])rod([s*x*1.11,.76,1.76],[s*x*.99,2.45,1.09],.045,lime);
    rod([s*.93,2.6,-2.84],[s*.93,2.6,.95],.039,steel);
    rod([s*.93,2.58,.9],[s*.93,2.76,1.46],.03,steel);
    for(const post of [-2.7,-.55,1])rod([s*.84,2.34,post],[s*.84,2.4,post],.021,steel);
    rod([s*.84,2.34,-2.7],[s*.84,2.34,1],.021,steel);
    box(s*.97,2.54,.83,.14,.115,.18,s>0?'#e7372b':'#36a879');
  }
  for(let j=0;j<14;j++){
    const spoke=i=>[.585+.157*Math.sin(i*Math.PI/7),1.172+.157*Math.cos(i*Math.PI/7),.712];
    rod(spoke(j),spoke(j+1),.016,tar);
    if(j%5===0)rod(spoke(j),[.585,1.172,.758],.013,steel);
  }
  rod([.585,1.172,.75],[.677,1.141,1.05],.041,tar);
  box(.71,1.014,1.12,.56,.85,.36,'#345660');
  box(.71,1.458,1.13,.56,.054,.4,'#233136');
  box(.71,1.49,1.11,.24,.03,.17,'#8cc6cc');
  box(0,2.49,-.82,2.16,.166,4.28,'#f6c151');
  box(0,2.58,-.82,1.91,.064,4.02,'#f8f6ec');
  box(0,2.67,.74,.71,.13,.49,lime);
  rod([0,2.7,.74],[0,3.3,.74],.036,steel,.019);
  box(.18,3.13,.74,.37,.22,.023,'#cd2821');
  for(let i=0;i<10;i++){
    const star=j=>[.18+(j%2?.025:.074)*Math.sin(j*Math.PI/5),3.13+(j%2?.025:.074)*Math.cos(j*Math.PI/5),.754];
    tri([.18,3.13,.754],star(i),star(i+1),'#ffdc4c');
  }
  return finish();
}

// A two-deck passenger ferry for the simulated crossing. Local +Z is the bow.
export function passengerFerry(){
  const g=detailBuilder(),{box,quad,tri,rod,finish}=g;
  const hull='#0e5764',deck='#bb9470',white='#faf5e5',orange='#e88225';
  const ribs=[[-6.65,1.93],[-5.64,2.28],[3.7,2.28],[5.72,2.11],[6.74,1.67]];
  for(const s of [-1,1]){
    const ring=([z,w])=>[[0,-.81,z],[s*w*.86,-.68,z],[s*w,-.1,z],[s*w,.5,z],
      [s*w,.64,z],[s*w,.84,z],[s*w,.94,z],[0,.94,z]];
    const paint=[iron,red,hull,orange,hull,tar,deck];
    for(let i=1;i<ribs.length;i++){
      const a=ring(ribs[i-1]),b=ring(ribs[i]);
      paint.forEach((t,j)=>quad(a[j],a[j+1],b[j+1],b[j],t));
    }
    for(const end of [ribs[0],ribs.at(-1)]){
      const a=ring(end);
      for(let j=1;j<6;j++)quad(a[j],a[j+1],[0,a[j+1][1],end[0]],[0,a[j][1],end[0]],paint[j]);
    }
    // Rub rail, fenders and slatted vehicle gates at both ends.
    for(let i=0;i<5;i++)tire(g,s*2.33,.54,-5.23+i*2.24,Math.PI/2,.38);
    rail(g,s*2.18,-5.6,s*2.18,4.5,.94);
    rail(g,s*2.18,4.5,s*1.51,6.46,.94);
    rail(g,s*2.18,-5.6,s*1.62,-6.46,.94);
    for(const z of [-5.91,5.84])cleat(g,s*1.42,.94,z);
    for(const side of [-1,1]){
      box(side*1.063,1.48,s*6.51,.92,1.12,.12,hull);
      for(let i=0;i<4;i++)box(side*(.72+i*.222),1.51,s*6.58,.078,1.04,.045,i%2?orange:iron);
    }
    // Lower saloon, and a continuous passage to port of the wheelhouse.
    for(let i=0;i<6;i++){
      const z=-2.5+i;
      box(s*1.804,2.27,z,.036,.94,.86,glass);
      box(s*1.831,2.26,z,.021,.051,.88,steel);
      box(s*1.89,1.62,z,.09,.086,1.02,hull);
    }
    rail(g,s*2,-3.19,s*2,3.19,3.24);
    for(const z of [-2.72,2.72])buoy(g,s*2.08,3.76,z,s);
    for(const z of [-2.23,-1.55,-.87,-.19]){
      box(s*1.53,3.64,z,.65,.13,.62,deck);
      box(s*1.83,3.89,z,.094,.53,.62,hull);
      box(s*1.46,3.44,z,.085,.42,.074,steel);
    }
    for(const z of [-2.87,-.84,2.87])rod([s*1.94,1,z],[s*1.94,3.17,z],.047,white);
    const {low,high,count,start,end}=staircase;
    const dz=(start-end)/count;
    for(let i=0;i<count;i++){
      const y=low+(high-low)*(i+1)/count,z=s*(start-dz*(i+.5));
      box(0,y-.114,z,1.1,.228,dz+.006,white);
      box(0,y-.023,z,1.11,.047,dz+.008,steel);
      box(0,y+.003,z+s*dz*.4,1.11,.012,.039,'#ffbc43');
    }
    for(const sign of [-1,1]){
      const x=sign*.57;
      rail(g,x,s*start,x,s*end,low+.06,high);
      rail(g,x,s*end,sign*2,s*end,high);
      rod([x,low+.99,s*start],[x,high+.93,s*end],.045,orange);
      box(sign*1.15,2.19,s*3.095,.86,.88,.04,glass);
    }
    const cx=.855;
    box(cx+s*.875,4.52,1.82,.04,.83,1.98,glass);
    box(cx+s*.9,4.51,1.82,.05,.94,.075,white);
    box(cx+s*.91,5.21,2.66,.21,.17,.29,s>0?'#ce3828':'#219f63');
    for(const x of [-.4,.4])box(cx+x,4.5,1.82+s*1.09,.71,.83,.045,glass);
  }
  box(0,2.03,0,3.59,2.19,6.15,white);
  box(0,3.13,0,4.35,.205,6.5,hull);
  box(0,3.24,0,4.19,.026,6.5,deck);
  for(let i=-15;i<=15;i++)box(0,3.254,i*.21,4.16,.003,.009,'#896749');
  box(.855,4.17,1.82,1.73,1.84,2.16,white);
  box(.855,5.14,1.82,2,.17,2.42,hull);
  box(.855,5.24,1.82,1.94,.052,2.36,white);
  rod([0,5.24,2],[0,6.98,2],.067,steel,.036);
  rod([-.68,6.02,2],[.68,6.02,2],.048,steel);
  box(0,5.62,2.74,1.1,.16,.28,white);
  rod([0,5.24,2.74],[0,5.58,2.74],.083,iron);
  quad([0,6.92,2],[.85,6.85,1.6],[.85,6.3,1.6],[0,6.37,2],'#d02726');
  const star=i=>{
    const a=i*Math.PI/5,r=i%2?.068:.167;
    return [.425+r*Math.sin(a),6.61+r*Math.cos(a),1.8-r*Math.sin(a)*.4/.85];
  };
  for(const d of [-.004,.004])for(let i=0;i<10;i++){
    const point=j=>{const [x,y,z]=star(j);return [x,y,z+d];};
    tri([.425,6.61,1.8+d],point(i),point(i+1),'#ffdb38');
  }
  return finish();
}

// Low workboats in the June 2026 photographs. Local +Z is the bow.
export function workboat(variant=0){
  const g=detailBuilder(),{quad,box,rod}=g;
  const paint=[paint2026.hull,'#385963','#664239'][variant];
  const tarp=[paint2026.tarp,'#356269','#32687a'][variant];
  const frames=[[-3.74,.99,.14],[-2.67,1.13,.06],[.74,1.16,0],[2.25,1.02,.09],[3.25,.64,.38],[3.84,.05,.69]];
  const section=([z,w,l],s)=>[[0,l-.52,z],[s*w*.79,l-.29,z],[s*w,l+.43,z],
    [s*w,l+.68,z],[s*w,l+.74,z],[s*w*.92,l+.74,z],[s*w*.84,l+.27,z],[0,l+.27,z]];
  for(const s of [-1,1]){
    for(let i=1;i<frames.length;i++){
      const a=section(frames[i-1],s),b=section(frames[i],s);
      [tar,'#4d4843',paint,iron,'#403836','#594a3b','#796b55'].forEach((c,j)=>quad(a[j],a[j+1],b[j+1],b[j],c));
    }
    for(const z of [-2.42,.26,2]){
      tire(g,s*1.158,.49,z,Math.PI/2,.286);
      rod([s*1.16,.76,z],[s*.92,.76,z+.32],.024,rope);
    }
    for(const z of [-3.36,-1.13,1.16])rod([s*1.02,.59,z],[s*1.03,2.03,z],.026,steel);
    quad([0,2.225,-3.53],[s*1.15,2.04,-3.53],[s*1.15,2.04,1.23],[0,2.225,1.23],tarp);
    box(s*.28,1.13,-1.44,.52,.54,.08,glass);
    box(s*.851,1.38,-2.33,.06,.51,1.21,glass);
    for(let j=0;j<7;j++)box(s*.48,.62+j*.065,1.61,.78,.051,.51,j%2?'#3e6558':'#799579');
  }
  box(0,.13,-3.74,1.97,1.3,.08,paint);
  box(0,.67,-3.79,2.06,.092,.14,'#876c51');
  for(const x of [-.68,.68]){
    tire(g,x,.37,-3.86,0,.251);
    rod([x,.66,-3.88],[x,.83,-3.68],.029,rope);
    box(x*.54,1.43,-3.428,.59,.42,.04,glass);
    box(x*.54,1.59,-3.46,.64,.052,.045,iron);
  }
  rod([0,.18,-3.83],[0,1.14,-3.83],.103,'#534838');
  box(0,.89,-3.84,.32,.37,.26,iron);
  for(const z of [-2.87,-2.21,-1.62]){
    rod([-.87,2.12,z],[0,2.244,z],.019,steel);
    rod([.87,2.12,z],[0,2.244,z],.019,steel);
  }
  box(0,1.11,-2.47,1.67,1.58,1.89,paint);
  box(0,1.45,-1.505,1.47,.46,.08,glass);
  box(0,1.92,-2.47,1.85,.136,2.13,iron);
  rod([0,.65,2.55],[0,3.29,2.55],.035,steel);
  rod([0,2.87,2.55],[.15,2.16,-1.19],.012,iron);
  if(variant!==1)quad([0,3.21,2.55],[.1,3.14,2.02],[.1,2.82,2.02],[0,2.9,2.55],red);
  return g.finish();
}
