"""Run only in factory-startup Blender. Static, textured props and scans."""
import bpy
import json
import sys
from pathlib import Path

source, out, qa_dir = map(Path, sys.argv[sys.argv.index('--')+1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
if source.suffix.lower()=='.obj':
    status = bpy.ops.wm.obj_import(filepath=str(source))
elif source.suffix.lower()=='.glb':
    status = bpy.ops.import_scene.gltf(filepath=str(source))
else:
    raise ValueError('Blender nhận OBJ hoặc GLB. Nạp Gaussian PLY trực tiếp trong web.')
if 'FINISHED' not in status:
    raise RuntimeError('Không thể nhập mô hình.')
meshes = [o for o in bpy.context.scene.objects if o.type=='MESH']
if not meshes or any(o.modifiers.get('Armature') or o.find_armature() for o in meshes):
    raise ValueError('Cần mô hình tĩnh có bề mặt.')
tris = 0
for o in meshes:
    if not o.data.polygons or o.data.validate():
        raise ValueError(f'Lưới rỗng hoặc không hợp lệ: {o.name}')
    tris += sum(len(p.vertices)-2 for p in o.data.polygons)
if tris>300000:
    raise ValueError('Quá 300.000 tam giác. Hãy chia cảnh hoặc giảm lưới trước khi xuất.')
report = dict(triangles=tris,objects=len(meshes),materials=len(bpy.data.materials))
if (qa_dir/'qa_check.py').is_file():
    sys.path.insert(0,str(qa_dir))
    import qa_check
    report['qa'] = qa_check.run(objects=[o.name for o in meshes], profile='game')
else:
    print('Thiếu blender-asset-qa, chỉ kiểm tra lưới cơ bản.')
out.with_suffix('.qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2,default=str))
print('Kiểm tra lưới',tris,'tam giác',report.get('qa',{}).get('warnings',[]))
if not report.get('qa',{}).get('pass',True):
    raise ValueError('Cần sửa các lỗi trong mesh.qa.json trước khi xuất.')
result = bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
if 'FINISHED' not in result:
    raise RuntimeError('Lỗi xuất web GLB')
