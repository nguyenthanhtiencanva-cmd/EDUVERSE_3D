import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAsset,anchorAt} from '../src/world/roam/surveyAsset.js';

function glb(uri){
  const json=JSON.stringify({asset:{version:'2.0'},meshes:[{}],buffers:[{byteLength:4}],images:[{uri}]});
  const body=json.padEnd(Math.ceil(json.length/4)*4);
  const buffer=new ArrayBuffer(28+body.length+4);
  new Uint32Array(buffer,0,5).set([0x46546c67,2,buffer.byteLength,body.length,0x4e4f534a]);
  new Uint8Array(buffer,20,body.length).set(new TextEncoder().encode(body));
  new Uint32Array(buffer,20+body.length,2).set([4,0x004e4942]);
  return buffer;
}

test('Khảo sát chỉ nhận GLB tự chứa, từ chối ảnh ngoài và GLB cắt cụt',()=>{
  assert.equal(inspectAsset(glb()),'GLB');
  assert.throws(()=>inspectAsset(glb('https://example.org/texture.jpg')),/nhúng/);
  assert.throws(()=>inspectAsset(glb().slice(0,-1)),/GLB/);
});

test('Phân biệt Gaussian PLY, điểm thô COLMAP và tệp thiếu dữ liệu',()=>{
  const fields='x y z opacity rot_0 rot_1 rot_2 rot_3 scale_0 scale_1 scale_2 f_dc_0 f_dc_1 f_dc_2'.split(' ');
  function ply(props){
    const bytes=new TextEncoder().encode(['ply','format binary_little_endian 1.0','element vertex 1',
      ...props.map(k=>'property float '+k),'end_header',''].join('\n'));
    const buffer=new Uint8Array(bytes.length+4*props.length);
    buffer.set(bytes);
    return buffer.buffer;
  }
  assert.equal(inspectAsset(ply(fields)),'Gaussian');
  assert.throws(()=>inspectAsset(ply(fields.slice(0,3))),/Gaussian/);
  assert.throws(()=>inspectAsset(ply(fields).slice(0,-4)),/Gaussian/);
});

test('Đặt vật thể theo hướng nhìn khi xoay ở bãi',()=>{
  const pose={x:1,z:2,yaw:0},offset={distance:6,side:2};
  assert.deepEqual(anchorAt(pose,offset),{x:-1,z:8});
  const p=anchorAt({...pose,yaw:Math.PI/2},offset);
  assert.ok(Math.hypot(p.x-7,p.z-4)<1e-5);
});
