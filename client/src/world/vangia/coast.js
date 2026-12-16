import { detailBuilder } from './detailGeometry.js';
import { road, ROAD_END, beachZone, beachPoint, ridgeAt, shoreAt, SHADE, nearestBeach } from './islandTerrain.js';

// Nền, lề, dải cây và bãi cát bám cùng đường tâm với mô phỏng xe.
export function coastalRoad(){
  const {box,rod,quad,tri,finish}=detailBuilder();
  const palms=[], shrubs=[];
  let seed=49;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  function point(s,w,h=0){
    const v=road(s,w);
    v[1]+=h;
    return v;
  }
  function verge(s){
    const [x,y,z]=road(s);
    const w=shoreAt(s);
    const inner=Math.max(y+2.6,ridgeAt(s,false)),outer=Math.max(inner+1,ridgeAt(s,true));
    return [[x,-6,z-186],[x,outer,z-112],[x,inner,z-47],
      point(s,-13,-.16),point(s,-5,-.03),point(s,-3.6),point(s,3.6),
      point(s,7),beachPoint(s,10),beachPoint(s,w-9),beachPoint(s,w-2.5),
      beachPoint(s,w),beachPoint(s,w+7)];
  }
  const tones=['#295649','#346742','#547738','#73934b','#bda579','#53585b','#baa683','#c4ab75','#e5c28c','#efd6a0','#bfa273','#a28961'];
  let last=verge(-40);
  for(let s=-38;s<=ROAD_END+32;s+=2){
    const v=verge(s);
    for(let j=0;j<tones.length;j++)quad(last[j],last[j+1],v[j+1],v[j],tones[j]);
    last=v;
    for(const w of [-3.26,0,3.26]){
      if(w===0 && s%6!==0)continue;
      const m=(d,k)=>point(s+d,w+k,.015);
      quad(m(-2,-.062),m(-2,.062),m(0,.062),m(0,-.062),w?'#e4dfc7':'#ffd567');
    }
    if(s%6===0 && !beachZone(s)){
      const [x,y,z]=road(s,4.51);
      box(x,y+.33,z,.14,.79,.14,'#ebdfce');
      box(x,y+.677,z,.15,.156,.15,'#b44028');
      if(s>296 && !beachZone(s-6))rod([x,y+.49,z],point(s-6,4.51,.49),.083,'#b8c1be');
    }
    if(s%10===0 && s<ROAD_END-12){
      palms.push([...point(s,-5.74-random()*2,-.09),.76+random()*.67]);
      if(!beachZone(s))palms.push([...point(s+2,6.5),.65+random()*.45]);
      else if(Math.abs(s-nearestBeach(s).station)>68)palms.push([...beachPoint(s,10),.8+random()*.5]);
    }
    for(let k=0;k<4;k++){
      const w=-15-random()*27;
      const height=Math.max(2.6,ridgeAt(s,false)-road(s)[1]);
      shrubs.push([...point(s+random()*2,w,(-w-13)*height/34-.51),1.4+random()*3.8]);
    }
    for(let k=0;k<3;k++){
      const w=k===1 && !beachZone(s)?5.5+random()*1.8:-5-random()*1.9;
      shrubs.push([...point(s+random()*2,w,w>0?-.28:-.01),.24+random()*.78]);
    }
  }
  for(let i=0;i<16;i++){
    const [x,y,z]=road(12+i*30,-11.68);
    if(i===5||i===10||i===11||i>12)continue;
    const roof=['#a04e36','#395b60','#9f5533'][i%3];
    box(x,y+1.39,z,6.5,3.57,5.5,['#ede1b3','#bfced0','#dda675'][i%3]);
    box(x,y+.15,z+3.12,6.63,.3,1.3,'#b4ae98');
    for(const side of [-1,1]){
      quad([x-3.65,y+3.1,z+3.35*side],[x-3.65,y+4.22,z],[x+3.65,y+4.22,z],[x+3.65,y+3.1,z+3.35*side],roof);
      tri([x+side*3.25,y+3.12,z-3],[x+side*3.25,y+4.21,z],[x+side*3.25,y+3.12,z+3],'#d4be97');
      box(x+2*side,y+1.7,z+2.77,1.36,1.41,.12,'#234656');
      box(x+2*side,y+1.7,z+2.86,.06,1.42,.04,'#e7d5a7');
      box(x+3*side,y+1.54,z+3.53,.125,2.98,.125,'#85614a');
    }
    box(x,y+1.47,z+2.77,1.24,2.41,.12,'#654435');
  }
  for(const [i,{s,w:offset,east}] of SHADE.entries()){
    const [x,sand,w]=beachPoint(s,offset);
    rod([x,sand-.22,w],[x,sand+2.53,w],.043,'#76583e');
    const edge=a=>[x+1.57*Math.sin(a),sand+1.91,w+1.57*Math.cos(a)];
    for(let j=0;j<12;j++)tri([x,sand+2.53,w],edge(j*.523599),edge((j+1)*.523599),j%2?'#fff1ce':east?'#148894':'#e56b37');
    // Ghế nghỉ đặt theo cặp dưới tán ô, lưng ghế hướng về phía đường.
    for(const side of [-1,1]){
      const u=x+side*.87;
      for(const j of [-1,1]){
        const a=u+j*.321;
        rod([a,sand+.35,w-.17],[a,sand+.84,w-.74],.033,'#855339');
        rod([a,sand+.35,w-.17],[a,sand+.28,w+.97],.033,'#855339');
        for(const k of [0,.82])rod([a,sand-.54,w+k],[a,sand+.33,w+k],.026,'#604637');
      }
      const fabric=i%3?'#f7efce':'#65b9b5';
      quad([u-.31,sand+.35,w-.17],[u+.31,sand+.35,w-.17],[u+.31,sand+.84,w-.74],[u-.31,sand+.84,w-.74],fabric);
      quad([u-.31,sand+.28,w+.97],[u+.31,sand+.28,w+.97],[u+.31,sand+.35,w-.17],[u-.31,sand+.35,w-.17],fabric);
    }
  }
  for(let i=0;i<19;i++){
    const x=1380+random()*780,z=170+random()*330,r=30+random()*65;
    const ring=(j,k)=>{
      const a=j*Math.PI/8;
      const width=r*k*(1+.08*Math.sin(3*a+i)+.11*Math.cos(a*2));
      return [x+width*Math.sin(a),k===1?-5:r*(.16+.055*Math.sin(a*3+i)),z+width*Math.cos(a)];
    };
    for(let j=0;j<16;j++){
      const a=ring(j,.46),b=ring(j+1,.46);
      quad(ring(j,1),ring(j+1,1),b,a,'#365c54');
      tri(a,b,[x+r*.16,r*.32,z],'#45765b');
    }
  }
  return {geo:finish(),palms,shrubs};
}
