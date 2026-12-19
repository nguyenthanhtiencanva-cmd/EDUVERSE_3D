import {detailBuilder} from '../vangia/detailGeometry.js';
import {hen,profile} from './coastLife.js';
import {yard} from './household.js';
import {dist} from './island.js';

// Vegetation follows the dry contour rather than a straight line in world space.
// Keep the path from the bike, work area and service yards open.
export function dunePlants(land,low){
  const vines=[],pandanus=[];
  function place(group,u,v,size,angle,clearance){
    if(Math.abs(u)<5||u>9&&u<24&&v> -4.7&&v<2.9)return;
    const q=yard(hen,u,v);
    const h=land.height(q.x,q.z);
    if(h<1.26||h>2.65||land.road(q.x,q.z)<4.6+clearance)return;
    if(land.nearby(q).some(o=>dist(q,o)<o.radius+clearance))return;
    group.push({...q,h,size,yaw:angle});
  }
  for(let i=-110;i<=110;i++){
    const u=i*.69+.22*Math.sin(i*76);
    const drift=.5*Math.sin(.32*u)+.34*Math.cos(1.2*u);
    const v=profile(land,hen,u,1.73+.14*drift);
    if(i%6===1||i%6===-1){
      place(pandanus,u,v-2.43+.71*Math.sin(i*28),.84+.24*Math.cos(i*41),i*2.4,1.03);
    }
    if(drift<-.5||low&&i%2)continue;
    for(let j=0;j<3;j++){
      if(j===0&&drift<.04)continue;
      const t=i*71+j*27;
      place(vines,u+.35*Math.cos(t),v+.93-j*.92+.26*Math.sin(t),
        .91+.18*Math.sin(i*36+j*4),t,.46);
    }
  }
  return {vines,pandanus};
}

// Paired lobes on trailing stems, pale throats and folded purple corollas.
export function creepers(low){
  const {tri,rod,quad,finish}=detailBuilder();
  for(let j=0;j<3;j++){
    const a=j*2.094,c=Math.cos(a),s=Math.sin(a);
    const stem=t=>[c*t+s*.084*Math.sin(t*6),.081+.044*t,s*t-c*.084*Math.sin(t*6)];
    const count=low?4:7;
    for(let i=0;i<count;i++){
      const t=(i+.1)*.81/count;
      const p=stem(t),b=a+(i%2?1:-1)*1.21;
      const w=.086+.033*Math.sin(i*72+j),l=.15+.044*Math.cos(i*67);
      const pt=(x,y,z)=>[p[0]+l*z*Math.cos(b)+w*x*Math.sin(b),p[1]+y,p[2]+l*z*Math.sin(b)-w*x*Math.cos(b)];
      const tone=['#5a832e','#42732b','#779b39','#427335','#649135'][(i+2*j)%5];
      if(i+1<count){
        const q=stem(t+.81/count);
        quad(p,pt(.12,0,0),[q[0]+.008,q[1],q[2]+.009],q,'#736839');
      }
      if(!low){
        for(let k=0;k<3;k++){
          const d=(k-1)*.44+.32*Math.sin(i*15);
          tri(pt(d-.08,-.06,-.35),pt(d+.08,-.06,-.35),pt(2*d,.11+.09*Math.sin(i*24+k*4),-.84),'#899144');
        }
      }
      for(const side of [-1,1]){
        const tip=pt(.39*side,.088,1),far=pt(side,.055,.59);
        tri(p,far,pt(0,.075,.65),tone);
        quad(pt(0,.075,.65),far,tip,pt(0,.083,.83),tone);
      }
    }
  }
  {
    const x=.28,z=.12;
    const throat=[x,.17,z];
    rod([x,.06,z],throat,.009,'#748934',.012,4);
    for(let i=0;i<10;i++){
      const rim=k=>[x+.059*Math.sin(k*.62832),.24+.011*(k%2),z+.06*Math.cos(k*.62832)];
      const cup=k=>[x+.019*Math.sin(k*.62832),.21,z+.019*Math.cos(k*.62832)];
      tri(throat,cup(i),cup(i+1),'#fff0e9');
      quad(cup(i),rim(i),rim(i+1),cup(i+1),i%2?'#ca5baf':'#aa408f');
    }
  }
  return finish();
}

export function screwPine(low){
  const {tri,quad,rod,finish}=detailBuilder();
  for(let i=0;i<5;i++){
    const a=i*1.257;
    rod([.33*Math.cos(a),-.13,.33*Math.sin(a)],[0,.65,0],.029,'#8b6543',.068,5);
  }
  const n=low?27:51;
  for(let i=0;i<n;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),f=i/n;
    const l=(1.15-.8*f)*(.86+.21*Math.sin(i*33));
    const blade=(t,side)=>{
      const r=l*t*(.46+.54*t),w=side*.06*(1-t*t);
      return [r*c+w*s,.44+.24*f+t*(1.42+.15*f)-t*t*(.57+1.04*(1-f)),r*s-w*c];
    };
    const color=i<5?'#a58443':['#517828','#507132','#759c31','#78933a'][i%4];
    const m=low?3:6;
    for(let j=0;j<m;j++){
      const t=j/m,k=(j+1)/m;
      if(j===m-1)tri(blade(t,-1),blade(t,1),blade(k,0),color);
      else quad(blade(t,-1),blade(t,1),blade(k,1),blade(k,-1),j===0?'#394821':color);
    }
  }
  return finish();
}
