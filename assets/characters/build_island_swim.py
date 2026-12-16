"""Blender -b --factory-startup -P build_island_swim.py -- <skills> <review_dir> [review]"""
from pathlib import Path
import sys,bpy,bmesh
skills,out,*review=sys.argv[sys.argv.index('--')+1:]
sys.path.insert(0,str(Path(skills)/'blender-asset-qa/scripts'))
import qa_check,review_shots
root=Path(__file__).resolve().parents[2]
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a new background Blender process')
for gender,hem in [('male',.555),('female',.53)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source=root/f'assets/web-models/tourist_{gender}.glb'
    assert bpy.ops.import_scene.gltf(filepath=str(source))=={'FINISHED'}
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    shorts=bpy.data.objects['Bottom_jeans']
    rig.animation_data_clear()
    for b in rig.pose.bones:b.matrix_basis.identity()
    for ob in list(bpy.context.scene.objects):
        if ob not in (rig,shorts):bpy.data.objects.remove(ob,do_unlink=True)
    bpy.context.view_layer.update()
    bm=bmesh.new()
    bm.from_mesh(shorts.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
        plane_co=(0,0,hem),plane_no=(0,0,1),dist=.00001,clear_inner=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(shorts.data)
    bm.free()
    shorts.name='Boardshorts'
    shorts.data.materials.clear()
    material=bpy.data.materials.new('OceanFabric')
    material.diffuse_color=(.015,.058,.093,1)
    shorts.data.materials.append(material)
    for f in shorts.data.polygons:f.material_index=0
    for v in shorts.data.vertices:
        groups=sorted([(g.group,g.weight) for g in v.groups],key=lambda t:-t[1])
        for idx,w in groups[4:]:shorts.vertex_groups[idx].remove([v.index])
        total=sum(w for idx,w in groups[:4])
        for idx,w in groups[:4]:shorts.vertex_groups[idx].add([v.index],w/total,'REPLACE')
    shorts.data.update()
    qa=qa_check.run(objects=[shorts.name],profile='game')
    print('CHECK',gender,str(qa)[:820])
    assert qa['pass'],qa['errors']
    if review:
        for mode in ['random','wire']:
            review_shots.run(objects=[shorts.name],mode=mode,out=str(Path(out)/f'shorts-{gender}-{mode}.png'),res=216)
    path=root/f'client/src/assets/models/swim_{gender}.glb'
    assert bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,
        export_rest_position_armature=True,export_materials='EXPORT')=={'FINISHED'}

