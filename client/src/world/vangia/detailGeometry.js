import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

// Gộp chi tiết tĩnh cùng vật liệu thành một lưới, kích thước tính bằng mét.
export function detailBuilder() {
  const positions = [], colors = [];
  const color = new Color();
  function tri(a,b,c,tint) {
    color.set(tint);
    positions.push(...a,...b,...c);
    for (let i=0; i<3; i++) colors.push(color.r,color.g,color.b);
  }
  function quad(a,b,c,d,tint) {
    tri(a,b,c,tint);
    tri(a,c,d,tint);
  }
  function box(x,y,z,w,h,d,tint) {
    const a=x-w*.5,b=x+w*.5,c=y-h*.5,e=y+h*.5,f=z-d*.5,g=z+d*.5;
    quad([a,c,f],[a,e,f],[b,e,f],[b,c,f],tint);
    quad([a,c,g],[b,c,g],[b,e,g],[a,e,g],tint);
    quad([a,e,g],[b,e,g],[b,e,f],[a,e,f],tint);
    quad([a,c,f],[b,c,f],[b,c,g],[a,c,g],tint);
    quad([a,c,f],[a,c,g],[a,e,g],[a,e,f],tint);
    quad([b,c,g],[b,c,f],[b,e,f],[b,e,g],tint);
  }
  function rod(a,b,r,tint,rEnd=r,sides=6) {
    const axis = new Vector3().fromArray(b).sub(new Vector3().fromArray(a)).normalize();
    const u = new Vector3(0,1,0);
    if (Math.abs(axis.y)>.95) u.set(1,0,0);
    u.cross(axis).normalize();
    const v = new Vector3().crossVectors(axis,u);
    let prev,top;
    for(let j=0;j<=sides;j++){
      const angle = j*Math.PI*2/sides;
      const radial = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
      const base = new Vector3().fromArray(a).addScaledVector(radial,r).toArray();
      const end = new Vector3().fromArray(b).addScaledVector(radial,rEnd).toArray();
      if(j) quad(prev,base,end,top,tint);
      prev=base;
      top=end;
    }
  }
  function finish() {
    const geo = new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
  return { box,tri,quad,rod,finish };
}

// Quầy sát tường ki-ốt, phía sau chị bán nước. Mặt quầy gốc cao 1 m.
function drinksCounter(box, rod) {
  const oak = '#af6236', frame = '#114446', cream = '#ffeac2';
  box(-31,1.6,25.96,5.14,1.35,.07,'#152d31');
  for (const x of [-33.58,-31.8,-30.64,-28.42]) box(x,1.63,25.89,.065,1.35,.14,frame);
  for (const y of [.07,.89,2.23]) box(-31,y,25.92,5.8,.08,.15,frame);
  for (let i=0;i<45;i++) box(-33.86+i*.13,.48,25.944,.121,.77,.098,
    ['#9e522f','#b27448','#bc7148','#a75e38'][i%4]);
  for (let i=0;i<14;i++) {
    const tint = i%2 ? cream : frame;
    box(-34.25+i*.5,2.41,25.2,.5,.24,1.65,tint);
    box(-34.25+i*.5,2.27,24.39,.5,.24,.06,tint);
  }
  // Chai nước hai tầng trên kệ, cốc giấy và dừa tươi.
  for (const x of [-32.68,-29.47]) {
    box(x,1.43,25.87,1.67,.045,.21,oak);
    for(let i=0;i<10;i++) {
      const a=x-.695+i*.155, y=1.46, z=25.88;
      const c=['#5da093','#2c6875','#ab572e'][Math.floor(i/4)];
      rod([a,y,z],[a,y+.23,z],.056,c);
      rod([a,y+.23,z],[a,y+.29,z],.056,c,.022);
      rod([a,y+.29,z],[a,y+.33,z],.023,cream);
      rod([a,y+.07,z],[a,y+.16,z],.059,i%3 ? cream : '#e8b448');
    }
  }
  for(let i=0;i<5;i++) {
    const x=-29.27+i*.17;
    rod([x,1,25.88],[x,1.145,25.88],.045,cream,.066,9);
    rod([x,1.145,25.88],[x,1.16,25.88],.067,frame,.063,9);
  }
  for(let i=0;i<5;i++) {
    const a=-31.86+.25*(i%3)+.125*Math.floor(i/3), y=1.09+.188*Math.floor(i/3);
    const c=i%2 ? '#88a335' : '#a2b547';
    rod([a,y-.09,25.83],[a,y,25.83],.073,c,.121,10);
    rod([a,y,25.83],[a,y+.083,25.83],.121,c,.102,10);
    rod([a,y+.083,25.83],[a,y+.132,25.83],.102,cream,.027,10);
  }
}

// Mặt tiền phía biển ở z=28, dưới mái đua z=22. Không lấn vào đường qua quảng trường.
export function terminalDetails() {
  const {box,rod,finish} = detailBuilder();
  drinksCounter(box,rod);
  const trim = '#234455', pale = '#e5dfcf', wood = '#ae6940', grey = '#779196';
  // Dải lam gỗ dưới mái, trục cột và giằng thép.
  box(4,8.27,22.13,56,.22,.78,trim);
  box(4,10.54,22.18,56.4,.16,1.25,trim);
  box(4,8.12,22.04,56,.09,1.04,wood);
  for(let i=0;i<110;i++) box(-23.25+i*.5,9.35,24.9,.18,.29,5.45,wood);
  for(const x of [-24,-12,4,20,32]) {
    for (const s of [-1,1]) {
      rod([x,5.7,23.4],[x+2.34*s,9.26,23.4],.14,pale,.095,8);
      rod([x,6.8,23.4],[x+1.27*s,9.26,26.9],.102,grey,.09);
    }
    for(const y of [.28,5.68,6.84]) rod([x,y-.1,23.4],[x,y+.1,23.4],.373,trim,.373,12);
  }
  for(const x of [-20,-14,-8,-2,4,10,16,22,28]) {
    box(x,4.44,27.29,5.96,.2,1.25,trim);
    box(x,4.25,26.67,5.95,.16,.12,wood);
    for(let j=0;j<4;j++) box(x,7.28+j*.31,27.54,5.97,.078,.56,grey);
  }
  for (const x of [-19.8,-18.9,-18,-17.1,-16.2,24.2,25.1,26,26.9,27.8]) {
    box(x,4.36,27.06,.34,8.36,.84,wood);
    box(x,4.35,26.62,.19,8.34,.05,'#d8a169');
  }
  // Cửa lùa, tay nắm, ô kính trên cửa và mái sảnh.
  for(const x of [-6,4,14]){
    box(x,3.34,25.23,7.9,.18,5.08,trim);
    box(x,3.47,25.35,7.96,.09,4.98,grey);
    box(x,3.09,27.35,6.09,.37,.67,wood);
    for(const s of [-1,1]){
      rod([x+s*3.38,3.48,22.9],[x+s*3.38,5.91,27.72],.035,trim);
    }
  }
  // Các mảng lam ở hai đầu mái giữ khoảng trống cho tên nhà ga hiện có.
  for(const x of [-23.5,-22.9,-22.3,-21.7,-21.1,-20.5,28.5,29.1,29.7,30.3,30.9,31.5]){
    box(x,9.42,21.55,.24,1.96,.34,trim);
  }
  return finish();
}

export function terminalLights() {
  const {box,finish}=detailBuilder();
  for(const x of [-6,4,14]) box(x,3.23,22.68,7.42,.072,.074,'#ffdb94');
  for(let x=-22;x<31;x+=4) box(x,8.045,21.95,3.76,.035,.092,'#ffdb94');
  for(const x of [-24,-12,4,20,32]) box(x,3.18,23.045,.065,5.34,.06,'#ffc277');
  return finish();
}

// Thân cong, cuống và lá chét tách rời để đón gió và đổ bóng.
export function coconutTree(simplified=false) {
  const {rod,quad,finish}=detailBuilder();
  const bark = ['#77513d','#926e53','#826346','#665041'];
  const stem = t=>[.66*t*t,t*6.45,.3*t*t];
  const segments=simplified?12:30;
  for(let i=0;i<segments;i++) {
    const t=i/segments;
    rod(stem(t),stem((i+1)/segments),.205-.09*t,bark[i%4],.187-.09*t,8);
  }
  const greens = ['#477739','#638733','#456a32','#538348','#73943a','#386d3d'];
  for(let f=0;f<14;f++) {
    const angle=f*2.39996, c=Math.cos(angle),s=Math.sin(angle);
    const len=3.12-.066*f, rise= .92+f*.13;
    const point=(t,side=0,drop=0)=>[.66+c*t*len-s*side,6.43+rise*t*(2-t)-2.23*t*t+f*.018-drop,.3+s*t*len+c*side];
    const count=simplified?9:21;
    for(let j=0;j<count;j++) {
      const t=j/count, u=(j+1)/count;
      const w=.54*Math.sin(Math.PI*(.06+t*.93))**.68;
      if(!simplified && j%3===0) rod(point(t),point(Math.min(1,t+3/count)),.041*(1-t), '#868632',.025*(1-t),4);
      for(const side of [-1,1]){
        const color=greens[(f+Number(side>0)+Math.floor(j/5))%greens.length];
        const distal=t+.13*(1-t)+.04;
        const droop=w*(.59+.12*Math.cos(j*12.34+f));
        quad(point(t),point(u),point(distal+.74/count,w*.88*side,droop),point(distal,w*side,droop+.06),color);
      }
    }
  }
  return finish();
}

export const PALMS = [
  [-26,20,1.18],[-8,20,.92],[22,20,1.05],[42,20,1.12],
  [-22,12.8,.9],[-5,7.2,.84],[17,6.3,.99],[23,6.4,.9],[45,6.6,.95],
  [56,10,.92],[63,10.5,1.21],[71,14,1.05],[81,14,.95],[91,15,1.1],
  [-42,29,1.14],[-47,38,.94],[-52,48,1.06],[-57,59,.93],
];
