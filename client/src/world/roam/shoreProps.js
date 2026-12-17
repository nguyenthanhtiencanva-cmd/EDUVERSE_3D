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
