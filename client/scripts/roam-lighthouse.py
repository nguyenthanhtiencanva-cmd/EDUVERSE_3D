"""Web exterior based on assets/landmarks/rebuild_lighthouse.py, in metres.
Run with Blender --background --factory-startup --python-exit-code 1 -P scripts/roam-lighthouse.py.
"""
from pathlib import Path
import math as m
import sys
import bpy
import bmesh

root=Path(__file__).resolve().parents[2]
target=root/'client/src/assets/models/dao_hai_dang.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
verts,faces,colors=[],[],[]
ochre,ivory,brass,metal,stone,glass=range(6)
def xyz(r,a,z):
    return (r*m.cos(a),r*m.sin(a),z)
def solid(rows,caps=True):
    # Each closed section is a ring of vertices with matching positions around the Z axis.
    base=len(verts)
    count=len(rows[0][0])
    for j,(points,color) in enumerate(rows):
        verts.extend(points)
        if not j:
            if caps:
                faces.append(list(reversed(range(base,base+count))))
                colors.append(color)
            continue
        for i in range(count):
            a=base+(j-1)*count+i
            b=base+(j-1)*count+(i+1)%count
            faces.append((a,b,b+count,a+count))
            colors.append(color)
    if caps:
        faces.append(list(range(len(verts)-count,len(verts))))
        colors.append(color)
def column(profile,n=48,x=0,y=0):
    solid([([(x+r*m.cos(i*m.tau/n),y+r*m.sin(i*m.tau/n),z) for i in range(n)],color)
           for z,r,color in profile])
def hoop(radius,z,thick,color):
    points=[(radius-thick,z-thick),(radius+thick,z-thick),(radius+thick,z+thick),(radius-thick,z+thick)]
    base=len(verts)
    for i in range(48):
        for r,h in points:verts.append(xyz(r,i*m.tau/48,h))
    for i in range(48):
        for k in range(4):
            a=base+4*i;b=base+4*((i+1)%48)
            l=(k+1)%4
            faces.append((a+k,b+k,b+l,a+l))
            colors.append(color)
column([(0,4.36,stone),(.92,4.3,stone),(.96,4.48,ivory),(1.11,4.48,ivory)])
column([(1.07,1.65,ochre),(5.29,1.55,ochre),(5.31,4.35,ivory),(5.5,4.35,ivory),
    (5.54,4.28,brass),(5.76,4.28,brass),(5.81,4.5,ivory),(6.12,4.5,ivory),
    (6.13,1.56,ivory),(18.52,1.11,ochre),(18.71,1.32,ivory),
    (19.14,2.08,ivory),(19.35,2.08,ivory),(19.36,1.04,ivory),(20.39,1.04,ivory),
    (20.4,.96,metal),(21.83,.96,glass),(21.91,1.19,metal),(22.03,1.19,metal),
    (22.67,.17,metal),(22.76,.033,metal),(24,.022,metal)])
for i in range(8):
    a=i*m.pi/4
    x,y,_=xyz(4.04,a,0)
    column([(1.09,.32,ivory),(1.46,.31,ivory),(1.51,.24,ivory),(4.52,.24,ivory),(4.79,.36,ivory),(5.4,.36,ivory)],8,x,y)
    # Tapered opening between adjacent piers, circular upper edge.
    rows=[]
    for j in range(17):
        t=m.pi*j/16
        angle=a+(1-m.cos(t))*m.pi/8
        h=3.19+1.47*m.sin(t)
        rows.append(([xyz(3.86,angle,h),xyz(4.24,angle,h),xyz(4.24,angle,5.37),xyz(3.86,angle,5.37)],ivory))
    solid(rows,caps=False)
    x,y,_=xyz(.96,a,0)
    column([(20.36,.048,metal),(21.91,.048,metal)],6,x,y)
for n,r,h,top in [(48,4.06,1.1,1.99),(48,4.29,6.1,6.74),(32,1.98,19.34,20.18)]:
    hoop(r,top,.067,ivory)
    for i in range(n):
        if h<2 and i%6==0:continue
        x,y,_=xyz(r,i*m.tau/n,0)
        column([(h,.046,ivory),(top,.039,ivory)],5,x,y)
for i in range(4):
    angle=i*m.pi/2+m.pi/4
    solid([([xyz(r+u,angle+v,z) for u,v in [(-.08,-.09),(.1,-.09),(.1,.09),(-.08,.09)]],ivory)
           for z,r in [(6.11,1.56),(18.63,1.1)]])
for z in [6.36,10,14.4,18.48]:
    hoop(1.56-(z-6.13)*.036,z,.089,ivory)
for z in [7.3,11.25,15.46]:
    r=1.56-(z-6.13)*.036
    solid([([xyz(r+u,v,h) for u,v in [(-.05,-.15),(.044,-.15),(.044,.15),(-.05,.15)]],glass)
           for h in [z-.38,z+.38]])
mesh=bpy.data.meshes.new('Thap den')
mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('SM_VinhThuc_Lantern',mesh)
bpy.context.collection.objects.link(obj)
# Keep the painted trim and masonry in one draw call. A corner attribute preserves
# the hard paint boundary even when coincident vertices are welded below.
palette=[(.78,.57,.31),(.94,.907,.836),(.54,.28,.084),(.11,.13,.14),(.097,.108,.113),(.044,.142,.194)]
paint=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
for f,index in zip(mesh.polygons,colors):
    for k in f.loop_indices:
        paint.data[k].color=(*palette[index],1)

for name,roughness,metallic in [('M_Limewash',.8,0),('M_Lantern',.28,.38)]:
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    colour=nodes.new('ShaderNodeVertexColor')
    colour.layer_name='Paint'
    mat.node_tree.links.new(colour.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=roughness
    bsdf.inputs['Metallic'].default_value=metallic
    mesh.materials.append(mat)
for f,index in zip(mesh.polygons,colors):
    f.material_index=int(index in (metal,glass))
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
uv=bm.loops.layers.uv.new()
tiles=m.ceil(m.sqrt(len(bm.faces)))
for index,face in enumerate(bm.faces):
    axis=max(range(3),key=lambda i:abs(face.normal[i]))
    points=[tuple(v for i,v in enumerate(loop.vert.co) if i!=axis) for loop in face.loops]
    low=list(map(min,zip(*points)))
    span=max(max(values)-start for values,start in zip(zip(*points),low))
    cell=(index%tiles,index//tiles)
    for loop,point in zip(face.loops,points):
        loop[uv].uv=tuple((c+.06+.88*(v-start)/span)/tiles for c,v,start in zip(cell,point,low))
bm.to_mesh(mesh)
bm.free()
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
bpy.context.view_layer.update()
assert 23<obj.dimensions.z<25 and 8<obj.dimensions.x<10
if '--qa' in sys.argv:
    sys.path.insert(0,sys.argv[sys.argv.index('--qa')+1])
    import qa_check
    report=qa_check.run(objects=[obj.name],profile='game')
    print('Tower QA',report['pass'],report['errors'],report['warnings'])
    assert report['pass']
result=bpy.ops.export_scene.gltf(filepath=str(target),use_selection=True,export_format='GLB',
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6)
assert result=={'FINISHED'}
print('Tower exported',obj.dimensions,target.stat().st_size)
