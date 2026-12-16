"""Blender -b --factory-startup -P build_island_rider.py -- <skills_dir> <review_dir> [review]"""
import bpy,bmesh,sys,math
from pathlib import Path
from mathutils import Vector,Quaternion
skills,out,*preview=sys.argv[sys.argv.index('--')+1:]
sys.path.insert(0, str(Path(skills)/'blender-asset-qa/scripts'))
import qa_check,review_shots
root=Path(__file__).resolve().parents[2]
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a fresh background Blender session')
bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(filepath=str(root/'assets/web-models/tourist_meshy.glb'))=={'FINISHED'}
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.vertex_groups)
body.name='IslandVisitor'
rig.animation_data_clear()
for b in rig.pose.bones:b.matrix_basis.identity()
bpy.context.view_layer.update()
# Join glTF vertex splits, retaining the per-corner UV data. Remove disconnected scanning debris.
bm=bmesh.new()
bm.from_mesh(body.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
unseen=set(bm.verts)
while unseen:
    part=[unseen.pop()]
    for v in part:
        for edge in v.link_edges:
            n=edge.other_vert(v)
            if n in unseen:
                unseen.remove(n)
                part.append(n)
    if len(part)<100:
        bmesh.ops.delete(bm,geom=part,context='VERTS')
for edge in list(bm.edges):
    if edge.is_valid and len(edge.link_faces)>2:
        extra=sorted(edge.link_faces,key=lambda f:f.calc_area(),reverse=True)[2:]
        bmesh.ops.delete(bm,geom=extra,context='FACES')
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
for edge in list(bm.edges):
    if edge.is_valid and len(edge.link_faces)==2 and not edge.is_contiguous:
        bmesh.ops.delete(bm,geom=[min(edge.link_faces,key=lambda f:f.calc_area())],context='FACES')
bmesh.ops.smooth_vert(bm,verts=list(bm.verts),factor=.18,use_axis_x=True,use_axis_y=True,use_axis_z=True)
# Relax tiny double folds left by the scan without moving the UV seams elsewhere.
from mathutils.bvhtree import BVHTree
bm.transform(body.matrix_world)
for i in range(10):
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    tree=BVHTree.FromBMesh(bm)
    folds=set()
    trim=set()
    for face in bm.faces:
        centre=face.calc_center_median()
        for p in [centre]+[centre.lerp(v.co,.6) for v in face.verts]:
            for _,n,j,d in tree.find_nearest_range(p,.00105):
                other=bm.faces[j]
                if face==other or abs(face.normal.dot(n))<.9989 or set(face.verts).intersection(other.verts):continue
                if qa_check._point_in_tri(p-n*n.dot(p-other.verts[0].co),*[v.co for v in other.verts],n):
                    trim.add(min((face,other),key=lambda f:f.calc_area()))
                    folds.update(face.verts)
                    folds.update(other.verts)
    if not folds:break
    if i>=3:
        bmesh.ops.delete(bm,geom=list(trim),context='FACES')
        continue
    bmesh.ops.smooth_vert(bm,verts=list(folds),factor=.32,use_axis_x=True,use_axis_y=True,use_axis_z=True)
bm.transform(body.matrix_world.inverted())
bm.to_mesh(body.data)
bm.free()
body.data.update()
rig.animation_data_clear()
bones=rig.pose.bones
for b in bones:
    b.matrix_basis.identity()
    b.rotation_mode='QUATERNION'
bpy.context.view_layer.update()
report=qa_check.run(objects=[body.name],profile='game')
print('QA',str(report)[:1100])
assert report['pass'], report['errors']
# Aim each segment in armature space. The rest axes of the Meshy left/right bones differ.
def point(name,end,direction):
    b=bones[name]
    rest=b.bone.matrix_local.to_quaternion()
    shaft=bones[end].bone.head_local-b.bone.head_local
    rot=shaft.rotation_difference(Vector(direction))
    parent=b.parent.matrix.to_quaternion()@b.parent.bone.matrix_local.to_quaternion().inverted()
    b.rotation_quaternion=rest.inverted()@parent.inverted()@rot@rest
    bpy.context.view_layer.update()

scene=bpy.context.scene
scene.render.fps=24
for clip in ['Ride','Swim','Eat']:
    rig.animation_data_clear()
    last={}
    for frame in range(1,34,2):
        scene.frame_set(frame)
        u=math.tau*(frame-1)/32
        for b in bones:b.matrix_basis.identity()
        bpy.context.view_layer.update()
        swim=clip=='Swim'
        eating=clip=='Eat'
        # Hai nhịp đưa thìa lên miệng, giữ một chút ở giữa rồi hạ tay.
        bite=(.5-.5*math.cos(u))**1.36
        point('Spine02','Spine01',(0,-.04 if swim else (-.26+.16*bite) if eating else -.21+.028*math.sin(u),1))
        point('Head','head_end',(0,.86 if swim else (-.40+.16*bite) if eating else -.12,1))
        for side,d in [('Left',1),('Right',-1)]:
            a=u+(0 if d>0 else math.pi)
            c,s=math.cos(a),math.sin(a)
            if eating:
                thigh=(d*.14,-1,-.093)
                shin=(d*.04,.12,-1)
                arm=(d*.17,-.63,-.8)
                fore=(-d*.24,-1,.06)
                if side=='Right':
                    arm=(-.14,-.87-.08*bite,-.71+.07*bite)
                    fore=(.39,-1+.50*bite,.26+.58*bite)
            elif swim:
                arm=(d*(.44-.18*c),-.83*s,c)
                fore=(d*.17,-.83*s-.21,c+.12)
                thigh=(d*.11,.28*math.sin(3*a),-1)
                shin=(d*.06,.4*math.sin(3*a-.86)+.18,-1)
            else:
                arm=(d*.34,-.61,-.78)
                fore=(d*.11,-1,.014)
                thigh=(d*.27,-1,-.29)
                shin=(d*.025,.32,-1)
            point(side+'Arm',side+'ForeArm',arm)
            point(side+'ForeArm',side+'Hand',fore)
            point(side+'UpLeg',side+'Leg',thigh)
            point(side+'Leg',side+'Foot',shin)
            point(side+'Foot',side+'ToeBase',(d*.12,-.22,-1) if swim else (d*.1,-1,-.62))
        for b in bones:
            if b.name in last and b.rotation_quaternion.dot(last[b.name])<0:b.rotation_quaternion.negate()
            last[b.name]=b.rotation_quaternion.copy()
            b.keyframe_insert(data_path='rotation_quaternion',frame=frame)
    act=rig.animation_data.action
    act.name=clip
    act.use_fake_user=True
    if preview:
        scene.frame_set(17 if clip=="Eat" else 5)
        for mode in ['random','wire']:
            review_shots.run(objects=[body.name],mode=mode,out=str(Path(out)/(clip+mode+'.png')),res=260)
rig.animation_data.action=bpy.data.actions['Idle']
scene.frame_set(1)
print('CLIPS',[a.name for a in bpy.data.actions])
assert bpy.ops.export_scene.gltf(filepath=str(root/'client/src/assets/models/island_rider.glb'),
    export_format='GLB',export_animation_mode='ACTIONS',export_force_sampling=True,
    export_rest_position_armature=True,export_image_format='AUTO')=={'FINISHED'}

