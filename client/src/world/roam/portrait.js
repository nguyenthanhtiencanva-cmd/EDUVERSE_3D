import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector3} from 'three';

// Chỉ số hộ ổn định khi thay đổi khoảng cách vẽ và tái sử dụng cùng bộ xương.
export function identityFor(id){
  const noise=k=>Math.sin((id+7)*(k*17.493+1.294));
  const age=id===-2?.1:id===-1?.66:id===3?.95:.5+.46*noise(6);
  return {shape:[noise(1),noise(2),noise(3),noise(4)],tone:[noise(5),age,noise(7),1]};
}
export const portraits=Array.from({length:84},(_,i)=>identityFor(i-2));

export function templeLocks(body,female){
  const i=body.skeleton.bones.findIndex(o=>o.name==='Head');
  const head=body.skeleton.bones[i];
  const toHead=body.skeleton.boneInverses[i].clone().multiply(body.bindMatrix);
  const points=[],colors=[];
  // Mỗi lọn là dải thuôn bám xương đầu, từ vành mũ xuống thái dương.
  for(const sign of [-1,1])for(let k=0;k<42;k++){
    const f=k/41;
    const length=(female?.084:.054)+(female?.016:.007)*Math.sin(11*k)+.008*f;
    const color=new Color(k%7===0?'#715340':k%3?'#241b1a':'#39291c');
    function edge(t,d){
      const width=(1-t*.95)*.00184;
      const x=(female?.069:.08)+f*(female?.025:.014)+Math.sin(3.6*t+f)*.006+width*d;
      const y=(female?.876:.843)-length*t;
      const z=(female?.102:.063)-f*.043+.008*Math.sin(4*t+.08*k)-.018*t;
      return new Vector3(sign*x,y,z).applyMatrix4(toHead).toArray();
    }
    for(let j=0;j<6;j++){
      const a=edge(j/6,-1),b=edge(j/6,1),c=edge((j+1)/6,1),d=edge((j+1)/6,-1);
      for(const v of [a,b,c,a,c,d]){points.push(...v);colors.push(color.r,color.g,color.b);}
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const mat=new MeshStandardMaterial({vertexColors:true,roughness:.43,side:DoubleSide});
  const locks=new Mesh(g,mat);
  locks.name='TempleLocks';
  head.add(locks);
  return {update(near,tone){
    locks.visible=near;
    mat.color.setRGB(.8+tone[1]*1.9,.8+tone[1]*2.4,.8+tone[1]*2.8);
    mat.emissive.setRGB(.033,.031,.028).multiplyScalar(Math.max(0,tone[1]-.56)*3.9);
  },dispose(){head.remove(locks);g.dispose();mat.dispose();}};
}
