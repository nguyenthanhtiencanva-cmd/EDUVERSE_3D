import {MathUtils} from 'three';
import {dist,roads} from './island.js';
import {bearing,offset,turn} from './journey.js';

export function traffic(){
  const fleet=[];
  for(const path of roads.filter(line=>line.kind==='main'&&line.connected)){
    const cumulative=[0];
    for(let j=1;j<path.length;j++)cumulative.push(cumulative[j-1]+dist(path[j],path[j-1]));
    const length=cumulative.at(-1);
    if(length<130)continue;
    const count=Math.ceil(length/285);
    for(let i=0;i<count;i++){
      fleet.push({path,cumulative,length,junctions:path.flatMap((n,j)=>n.links.size>2?[cumulative[j]]:[]),along:(i+.27)*length/count,sign:i%2?-1:1,speed:7});
    }
  }
  return fleet;
}
function position(car,s){
  const {path,cumulative}=car;
  let j=1;
  while(j<path.length-1&&cumulative[j]<s)j++;
  const a=path[j-1],b=path[j];
  const t=MathUtils.clamp((s-cumulative[j-1])/(cumulative[j]-cumulative[j-1]||1),0,1);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
// Cùng một bước mô phỏng cho cảnh và kiểm thử. Làn phải, giảm ga ở ngã rẽ, nhường xe vào nút.
export function stepFleet(cars,p,dt,wet=0){
  p.traffic.length=0;
  for(const car of cars){
    const {along:s,sign}=car;
    const center=position(car,s);
    car.visible=dist(center,p)<184;
    if(!car.visible)continue;
    const a=position(car,s-3*sign),b=position(car,s+3*sign);
    const yaw=bearing(a,b),q=offset(center,yaw-Math.PI/2,1.84);
    const body=car.body={...q,yaw,width:1.86,length:4.6,front:offset(q,yaw,1.43),rear:offset(q,yaw,-1.43)};
    p.traffic.push(body);
  }
  for(const car of cars){
    let speed=8.1-2*wet;
    if(car.visible){
      const {along:s,sign,body:q}=car;
      const junction=car.junctions.some(t=>Math.abs(t-s)<14);
      const bend=Math.abs(turn(q.yaw,bearing(position(car,s+sign*3),position(car,s+sign*10))));
      if(junction||bend>.4)speed*=.59;
      const c=Math.cos(q.yaw),sn=Math.sin(q.yaw);
      function avoid(o,width,gap){
        if(o===q)return;
        const x=o.x-q.x,z=o.z-q.z;
        const forward=x*sn+z*c,lateral=Math.abs(x*c-z*sn);
        if(forward>0&&forward<14&&lateral<width)speed=Math.min(speed,Math.max(0,(forward-gap)*1.23));
      }
      avoid(p,1.61,4.8);avoid(p.bike,1.61,4.8);
      // Xe đã qua vạch nhường phải thoát nút, tránh phanh chắn ngang hướng rẽ của xe máy.
      const crossing=car.junctions.some(t=>Math.abs(t-s)<5.3);
      if(p.auto&&junction&&!crossing){
        let a=p;
        for(const n of p.line){
          const steps=Math.ceil(dist(a,n));
          for(let j=1;j<=steps;j++)avoid({x:a.x+(n.x-a.x)*j/steps,z:a.z+(n.z-a.z)*j/steps},1.58,6.5);
          if(dist(n,p)>31)break;
          a=n;
        }
      }
      for(const other of p.traffic)avoid(other,2.03,6.7);
      car.braking=speed<car.speed-.26||speed<.3;
      car.speed=MathUtils.damp(car.speed,speed,speed<car.speed?7:1.45,dt);
      q.vx=sn*car.speed;q.vz=c*car.speed;
    }else if(dt>0)car.speed=speed;
    car.along+=car.sign*car.speed*dt;
    if(car.along<0||car.along>car.length){
      car.along=MathUtils.clamp(car.along,0,car.length);
      car.sign*=-1;
      car.speed=0;
    }
  }
}
