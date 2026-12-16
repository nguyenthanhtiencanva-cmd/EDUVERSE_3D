import {dist} from './island.js';

// Mốc trò chơi theo chiều kim đồng hồ từ bến phía bắc. Đối chiếu với lưới địa hình cục bộ.
export const circuit=[
  [339,-222],[524,-286],[827,-329],[1100,-321],[1356,-343],[1510,-270],
  [1510,-125],[1257,-26],[1064,29],[850,164],[687,268],[596,412],
  [477,581],[369,681],[91,663],[-121,562],[-404,614],[-737,624],
  [-1046,694],[-1309,837],[-1500,992],[-1681,963],[-1782,794],[-1745,542],
  [-1926,476],[-2006,357],[-1872,243],[-1650,153],[-1328,51],[-992,-32],
  [-739,-61],[-517,-26],[-232,-93],[58,-174]
].map(([x,z],i)=>({x,z,name:'Phao '+(i+1)}));
export function seaTarget(p){
  return p.mark==null?p.target:circuit[p.mark];
}
export function startCircuit(p){
  let best=Infinity;
  circuit.forEach((m,i)=>{
    if(dist(p,m)<best){best=dist(p,m);p.mark=i;}
  });
  p.passed=0;
}
export function checkpoint(p){
  if(p.mark==null||dist(p,circuit[p.mark])>22)return;
  p.passed++;
  if(p.passed===circuit.length){
    p.mark=null;
    p.notice='Đã qua tất cả phao quanh đảo';
    p.noticeUntil=p.seconds+5;
  }else p.mark=(p.mark+1)%circuit.length;
}
