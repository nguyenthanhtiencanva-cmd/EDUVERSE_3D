// Only self-contained assets. No URLs, external texture fetches or raw camera files.
export const maxBytes=80*1024*1024;
export function inspectAsset(bytes){
  if(bytes.byteLength>maxBytes||bytes.byteLength<24)throw Error('Tệp trống hoặc quá 80 MiB.');
  const view=new DataView(bytes);
  const text=(offset,len)=>new TextDecoder().decode(new Uint8Array(bytes,offset,len));
  if(text(0,4)==='glTF'){
    const len=view.getUint32(12,true);
    if(view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength||
       len>bytes.byteLength-20||text(16,4)!=='JSON')throw Error('Cấu trúc GLB không hợp lệ.');
    const doc=JSON.parse(text(20,len));
    if(!doc.meshes?.length||doc.buffers?.length!==1||doc.buffers[0].uri!=null||
        doc.images?.some(item=>item.uri!=null)||doc.extensionsRequired?.length)
      throw Error('Cần GLB độc lập, ảnh nhúng, không dùng bộ giải nén ngoài.');
    return 'GLB';
  }
  const hdr=text(0,Math.min(bytes.byteLength,16384));
  const end=hdr.match(/^end_header\r?\n/m);
  if(!end||!/^ply\r?\nformat binary_little_endian 1.0\r?\n/.test(hdr))throw Error('Chọn GLB hoặc Gaussian PLY nhị phân.');
  const head=hdr.slice(0,end.index);
  const count=Number(head.match(/^element vertex (\d+)\s*$/m)?.[1]);
  const props=[...head.matchAll(/^property float (\w+)\s*$/gm)].map(m=>m[1]);
  if(!count||count>600000||props.length>65||props.length!==head.match(/^property /gm)?.length||
     !'x y z f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'.split(' ').every(k=>props.includes(k))||
     end.index+end[0].length+count*props.length*4!==bytes.byteLength)
    throw Error('Cần Gaussian PLY chưa nén, tối đa 600.000 điểm. Không dùng PLY thô của COLMAP.');
  return 'Gaussian';
}

export function anchorAt(p,{distance,side}){
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
  return {x:p.x+distance*sin-side*cos,z:p.z+distance*cos+side*sin};
}
