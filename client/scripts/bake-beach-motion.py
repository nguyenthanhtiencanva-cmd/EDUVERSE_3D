"""Blender -b --factory-startup -P scripts/bake-beach-motion.py -- /path/to/blender-animation/scripts
Bake only joint rotations. The runtime reuses both original MPFB skins and their bind matrices.
"""
import sys, json, math, struct
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Quaternion, Matrix, Vector

sys.path.insert(0,sys.argv[sys.argv.index('--')+1])
import loop_check
root=Path(__file__).resolve().parents[2]
frames=48
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)

def skeleton(gender):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=30
    data=(root/f'assets/web-models/tourist_{gender}.glb').read_bytes()
    doc=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    arm=bpy.data.armatures.new('Beach')
    ob=bpy.data.objects.new(gender,arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    bpy.ops.object.mode_set(mode='EDIT')
    rest={}
    def visit(i,parent,world):
        node=doc['nodes'][i]
        if 'mesh' in node:return
        x,y,z,w=node.get('rotation',[0,0,0,1])
        rot=Quaternion((w,x,y,z)).normalized()
        m=world@Matrix.LocRotScale(Vector(node.get('translation',[0,0,0])),rot,None)
        if node['name'].endswith('_Rig'):
            for child in node['children']:visit(child,None,m)
            return
        b=arm.edit_bones.new(node['name'])
        b.parent=parent
        b.tail=(0,.1,0)
        b.matrix=m
        rest[b.name]=rot
        for child in node.get('children',[]):visit(child,b,m)
    for i in doc['scenes'][0]['nodes']:
        visit(i,None,Matrix.Rotation(pi/2,4,'X'))
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob,rest

def pose(phase,crawl):
    # Coordinates in the standing avatar frame. +Y is forward once pitched into the water.
    q={}
    roll=.38*sin(phase-.43) if crawl else .08*sin(phase)
    breath=(.5+.5*cos(phase-4.55))**5 if crawl else 0
    q['Spine']=Quaternion(Y,roll*.33)
    q['Spine02']=Quaternion(Y,roll*.67)@Quaternion(X,-.05 if crawl else -.09)
    q['neck']=Quaternion(Y,-.36*breath)@Quaternion(X,-.29 if crawl else -.08)
    q['Head']=Quaternion(Y,-.64*breath+.05*sin(phase))@Quaternion(X,-.21-.13*breath if crawl else -.04)
    for side,d in [('Left',1),('Right',-1)]:
        a=phase+(0 if d==1 else pi)
        if crawl:
            # Catch, pull, push and bent-elbow recovery. The wrist trails the elbow.
            angle=a-.27*sin(a)
            recovery=(.5-.5*sin(a))**3
            spread=.18+.54*recovery+.17*sin(a)**2
            upper=Quaternion(X,angle+pi)@Quaternion(Z,d*spread)
            bend=.15+.78*max(0,sin(a))**2+.91*recovery*(1-.32*cos(a))
            lower=Quaternion(X,angle+pi+bend)@Quaternion(Z,-d*(.12+.18*recovery))
            thigh=Vector((d*.075,-1,.205*sin(3*a)))
            shin=Vector((d*.042,-1,.26*sin(3*a-.74)-.13))
            foot=Vector((d*.045,-1,.24*sin(3*a-1.13)+.18))
        else:
            upper=Quaternion(Z,d*(1.23+.17*sin(2*a)))@Quaternion(X,-.31)
            lower=Quaternion(Z,d*(.67+.46*sin(2*a+.6)))@Quaternion(X,-.84-.29*cos(2*a))
            thigh=Vector((d*(.41+.18*cos(a)),-.82,.59+.34*sin(a)))
            shin=Vector((d*(.12-.27*cos(a)),-1,-.58-.37*sin(a-.84)))
            foot=Vector((d*.22,-.82,.63+.22*sin(a)))
        q[side+'Arm']=upper
        q[side+'ForeArm']=upper.inverted()@lower
        q[side+'Hand']=Quaternion(X,.13+.12*sin(a))
        for part,v in [('UpLeg',thigh),('Leg',shin),('Foot',foot)]:
            q[side+part]=v.normalized()
    return q

def bake(ob,rest,name):
    ob.animation_data_clear()
    bones=ob.pose.bones
    tracks={}
    previous={}
    for frame in range(frames+1):
        bpy.context.scene.frame_set(frame+1)
        pose_data=pose(math.tau*frame/frames,name=='Crawl')
        for key,r in pose_data.items():
            b=bones[key]
            bind=b.bone.matrix_local.to_quaternion()
            if isinstance(r,Vector):
                parent=b.parent.matrix.to_quaternion()
                desired=Quaternion(X,pi/2)@r
                local=parent.inverted()@desired
                delta=(rest[key]@Vector(Y)).rotation_difference(local)
                q=rest[key].inverted()@delta@rest[key]
            else:
                # Relative rotation expressed in the glTF avatar axes.
                basis=Quaternion(X,-pi/2)@bind
                q=basis.inverted()@r@basis
            b.rotation_mode='QUATERNION'
            q.normalize()
            if key in previous and previous[key].dot(q)<0:q.negate()
            previous[key]=q
            b.rotation_quaternion=q
            b.keyframe_insert(data_path='rotation_quaternion',frame=frame+1)
            if isinstance(r,Vector):bpy.context.view_layer.update()
            v=(rest[key]@q).normalized()
            tracks.setdefault(key,[]).extend(round(a*32767) for a in (v.x,v.y,v.z,v.w))
    action=ob.animation_data.action
    action.name=name
    action.use_fake_user=True
    report=loop_check.run(object=ob.name,frames=(1,frames+1))
    print('SEAM',name,report['loops'],report['hitches'])
    assert report['loops'] and not report['hitches'],report
    return tracks

out={'fps':30,'frames':frames}
for gender in ['male','female']:
    ob,rest=skeleton(gender)
    out[gender]={name:bake(ob,rest,name) for name in ['Crawl','Tread']}
target=root/'client/src/world/roam/beach-motion.json'
target.write_text(json.dumps(out,separators=(',',':'))+'\n')
print('Baked',target.stat().st_size)
