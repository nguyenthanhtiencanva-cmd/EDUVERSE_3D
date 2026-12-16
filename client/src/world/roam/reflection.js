import {Matrix4,UnsignedByteType} from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

// Dùng camera phản xạ của Three, giữ lưới sóng và vệt nước riêng.
export function tidalMirror(quality){
  const uniforms={mirrorMap:{value:null},mirrorMatrix:{value:new Matrix4()},mirrorWeight:{value:0}};
  if(quality==='low')return {uniforms,draw:()=>{},dispose:()=>{}};
  const n=quality==='high'?768:448;
  const mirror=new Reflector(undefined,{textureWidth:n,textureHeight:n,multisample:0,clipBias:.0001});
  const texture=mirror.getRenderTarget().texture;
  uniforms.mirrorMap.value=texture;
  const inverse=new Matrix4();
  let last=-Infinity;
  function draw(renderer,scene,camera,plane,p){
    const height=camera.position.y-p.clock.tide;
    const time=p.seconds;
    if(height<.14||height>16||p.room?.inside){uniforms.mirrorWeight.value=0;return;}
    if(uniforms.mirrorWeight.value&&time-last<1/(quality==='high'?30:18))return;
    if(!renderer.extensions.has('EXT_color_buffer_float'))texture.type=UnsignedByteType;
    mirror.matrixWorld.copy(plane.matrixWorld);
    plane.visible=false;
    try{
      mirror.onBeforeRender(renderer,scene,camera);
      // Giữ hình chiếu cố định theo thế giới giữa hai lần vẽ.
      uniforms.mirrorMatrix.value.multiplyMatrices(mirror.material.uniforms.textureMatrix.value,inverse.copy(plane.matrixWorld).invert());
      uniforms.mirrorWeight.value=1;
      last=time;
    }finally{plane.visible=true;}
  }
  return {draw,uniforms,dispose(){mirror.geometry.dispose();mirror.dispose();}};
}
