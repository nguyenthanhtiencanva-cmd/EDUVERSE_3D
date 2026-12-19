// Giàn lưới và sọt tre. Dùng chung hình học cho các cụm ven biển.
const bamboo='#be8950',sea='#1b726f',rope='#c99754',ink='#473727';
function basket(rod,x,y,z,r){
  rod([x,y,z],[x,y+.46,z],r*.75,'#996435',r,12);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,s=Math.sin(a)*r,c=Math.cos(a)*r;
    rod([x+.76*s,y,z+.76*c],[x+s,y+.48,z+c],.014,bamboo,.014,4);
  }
  for(const h of [.12,.33,.47])rod([x,y+h,z],[x,y+h+.025,z],r*(.8+.54*h),h>.4?ink:rope,undefined,12);
}
export function netRack({rod,box}){
  for(const x of [-1.59,1.59]){
    rod([x,-.82,0],[x,2.05,-.04],.066,bamboo);
    for(const y of [1.7,1.76,1.82])rod([x,y,0],[x,y+.041,0],.089,ink);
  }
  rod([-1.84,1.78,0],[1.84,1.78,0],.059,rope);
  const point=(i,j)=>[i*.15-1.498,1.76-j*.152-.22*Math.sin(i*Math.PI/20),.045+.11*Math.sin(i*1.34+j*.18)];
  for(let i=0;i<=20;i++){
    for(let j=0;j<8;j++){
      if(i<20)rod(point(i,j),point(i+1,j+1),.009,sea,.009,3);
      if(i>0)rod(point(i,j),point(i-1,j+1),.009,'#195456',.009,3);
    }
    if(i%2===0){
      const [x,y,z]=point(i,0);
      rod([x-.067,y,z],[x+.067,y,z],.076,i%4?'#ed762d':'#f5e9bd',.064,8);
      rod(point(i,0),[x,1.8,0],.013,rope);
    }
  }
  basket(rod,1.14,-.11,.29,.38);
  box(-1.12,.08,.25,.77,.42,.55,sea);
  for(let i=0;i<4;i++)box(-1.12,.02+.09*i,.535,.8,.04,.04,'#54988d');
}
export function gear({rod,box}){
  for(const side of [-1,1]){
    basket(rod,side*2.91,.38,2.67,.34);
    rod([side*2.47,2.19,3.31],[side*2.47,3.29,3.31],.016,rope);
    for(let j=0;j<12;j++){
      const pt=i=>[side*2.47+.36*Math.cos(i*Math.PI/6),1.91+.36*Math.sin(i*Math.PI/6),3.31];
      rod(pt(j),pt(j+1),.084,j%3?'#d75025':'#ffe7ae',.084,6);
    }
    box(side*1.86,.57,2.77,.79,.39,.69,sea);
  }
  // Sào tre, dây phơi và áo đi biển ở đầu hồi.
  for(const z of [-2,1.4])rod([3.61,-.42,z],[3.61,2.66,z],.043,bamboo);
  rod([3.61,2.62,-2],[3.61,2.62,1.4],.012,ink);
  for(let i=0;i<3;i++)box(3.64,2.13,-1.42+1.1*i,.048,.97,.71,['#386d92','#c76a28','#f0e5ca'][i]);
}
export function granite({tri}){
  const rings=[];
  for(let j=0;j<4;j++){
    const r=[.65,.94,.78,.37][j],row=[];
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9+.26*j,d=r*(1+.13*Math.sin(i*23+j*33));
      row.push([d*Math.cos(a)+.08*j,[-1.3,.02,.49,.79][j]+.09*Math.sin(i*4.75+j),d*.87*Math.sin(a)]);
    }
    rings.push(row);
  }
  for(let i=0;i<9;i++){
    const k=(i+1)%9;
    for(let j=0;j<3;j++){
      const a=rings[j],b=rings[j+1],c=['#594f42','#877763','#af9a81'][j];
      tri(a[i],b[i],a[k],c);tri(a[k],b[i],b[k],i%2?c:'#837666');
    }
    tri(rings[3][i],[.21,.84,0],rings[3][k],'#c2af98');
  }
}

// Xuồng gỗ nhỏ kê trên hai đà. Trục X dọc thân, Z dương hướng ra biển.
export function woodenSkiff({box,rod,quad}){
  const plank=['#513323','#815236','#966746','#926443','#6c4031','#366564'];
  const rib=(t,f,side)=>{
    const w=.67*(1-.95*t**2)*(.47+.53*Math.sqrt(f));
    return [2.13*t,.073+.54*f+t*t*(.12+.12*f)-.046*t,side*w];
  };
  for(const x of [-1.2,1.2]){
    rod([x,.164,-.96],[x,-.112,.96],.111,ink,.11,8);
    box(x,.125,0,.165,.136,.61,'#704632');
  }
  for(let k=0;k<18;k++){
    const a=k/9-1,b=(k+1)/9-1;
    quad(rib(a,0,-1),rib(a,0,1),rib(b,0,1),rib(b,0,-1),ink);
    for(const side of [-1,1]){
      for(let i=0;i<6;i++){
        const f=i/6,g=(i+1)/6;
        const r=rib(a,f,side),s=rib(a,g,side);
        quad(r,s,rib(b,g,side),rib(b,f,side),plank[i]);
        if(i===5)rod(s,rib(b,g,side),.038,'#b98b60',.038,5);
        if(k%3===0){
          r[2]*=.94;s[2]*=.94;
          rod(r,s,.029,'#603d28',.029,4);
        }
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++)quad(rib(side,i/6,-1),rib(side,i/6,1),
      rib(side,(i+1)/6,1),rib(side,(i+1)/6,-1),plank[i]);
    rod([side*2.13,.16,0],[side*2.13,.97,0],.058,ink);
  }
  for(const x of [-1.23,0,1.23])box(x,.46,.0,.26,.061,1.19-.23*x*x,'#b78251');
  // Mái chèo, thúng tre, dây thừng cuộn trên mạn.
  rod([-.86,.54,-.34],[1.83,.84,.12],.027,bamboo,.034,7);
  quad([1.48,.81,.17],[1.85,.86,.23],[1.85,.86,.01],[1.48,.81,.02],'#a97242');
  basket(rod,-.64,.11,.03,.36);
  for(let i=0;i<56;i++){
    const pt=j=>[1.21+.11*Math.cos(j*.52),.52+.004*j,.09+.15*Math.sin(j*.52)];
    rod(pt(i),pt(i+1),.015,rope,.015,4);
  }
}

// The upper corners are fitted to both hands at runtime. Y points down from the grip.
export function handNet({rod}){
  const node=(k,j)=>[k/8-.5,-.087*j-.074*Math.sin(k*Math.PI/8),.048*Math.sin(j*.93+k*.82)];
  for(let i=0;i<=8;i++){
    if(i<8){
      rod(node(i,0),node(i+1,0),.012,rope,.012,4);
      rod(node(i,6),node(i+1,6),.01,ink,.01,4);
    }
    if(i%2===0)rod(node(i,0),node(i,.56),.029,i%4?'#f98a43':'#ede6c5',.029,6);
    for(let j=0;j<6;j++){
      if(i<8)rod(node(i,j),node(i+1,j+1),.0055,sea,.0055,3);
      if(i>0)rod(node(i,j),node(i-1,j+1),.0055,'#225953',.0055,3);
    }
  }
}
