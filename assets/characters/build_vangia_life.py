"""Cảng Vạn Gia. Dựng bốn vai từ các GLB Meshy đã lưu, đơn vị mét, 30 fps.

Chạy Blender 5.3 ở chế độ nền với --factory-startup. Xem docs/cang-van-gia/nhan-vat.
"""
import argparse
import json
import sys
from pathlib import Path
from math import sin, cos, sqrt, pi, radians, exp

import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import build_vangia_guides as G

SOURCES = {'angler': 'ngu_dan', 'dock': 'ngu_dan', 'vendor': 'ban_hang', 'guest': 'khach_du_lich'}
BASKET = HERE.parent / 'props/vg_basket.glb'
V = Vector
ZERO = V((0, 0, 0))
LENGTH = 2.92
SEA_Z = -3.5
RED, DARK, WOOD, BRASS = 'C73F2B', '172635', 'C18A53', 'E5AE52'
TEAL, IVORY, SKY = '137B77', 'F4E9C9', '59C1D2'
SIDES = [('Left', 1), ('Right', -1)]


def rot(axis, angle):
    if isinstance(axis, str):
        axis = {'X': (1,0,0), 'Y': (0,1,0), 'Z': (0,0,1)}[axis]
    return Quaternion(axis, radians(angle))


def add_bones(rig, anchors):
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name, origin in anchors.items():
        bone = rig.data.edit_bones.new(name)
        bone.head = origin
        bone.tail = V(origin) + V((0, .06, 0))
    bpy.ops.object.mode_set(mode='OBJECT')


class Pose:
    """Xoay trong hệ của rig, rồi chuyển về hệ cục bộ của từng khớp."""
    def __init__(self, rig):
        self.rig = rig
        self.joints = rig.data.bones
        self.q = {}
        self.loc = {}

    def head(self, name):
        bone = self.joints[name]
        if not bone.parent:
            return self.loc.get(name, bone.head_local)
        return self.head(bone.parent.name) + self.orientation(bone.parent.name) @ (bone.head_local - bone.parent.head_local)

    def orientation(self, name):
        if name in self.q:
            return self.q[name]
        parent = self.joints[name].parent
        return self.orientation(parent.name) if parent else Quaternion()

    def place(self, name, point, q=None):
        self.loc[name] = V(point)
        self.q[name] = q or Quaternion()

    def aim(self, a, b, direction):
        segment = self.joints[b].head_local - self.joints[a].head_local
        self.q[a] = segment.rotation_difference(V(direction))

    def bend(self, a, b, c, target, pole):
        # Hai đoạn xương có độ dài cố định. Pole chọn hướng khuỷu hoặc đầu gối.
        start = self.head(a)
        da = (self.joints[b].head_local - self.joints[a].head_local).length
        db = (self.joints[c].head_local - self.joints[b].head_local).length
        delta = V(target) - start
        axis = delta.normalized()
        reach = max(abs(da-db)+.001, min(da+db-.001, delta.length))
        projection = (da*da - db*db + reach*reach) / (2*reach)
        side = (V(pole) - axis*axis.dot(V(pole))).normalized()
        pivot = start + axis*projection + side*sqrt(max(0, da*da-projection*projection))
        self.aim(a, b, pivot-start)
        self.aim(b, c, start + axis*reach - pivot)

    def palm(self, side, sign, point, direction, pole, twist=0):
        axis = V(direction).normalized()
        original = V((.034*sign, -.030, -.105)).normalized()
        q = rot(axis, twist) @ original.rotation_difference(axis)
        self.bend(side+'Arm', side+'ForeArm', side+'Hand', V(point) - axis*.088, pole)
        self.q[side+'Hand'] = q

    def insert(self, frame, previous):
        for name, rotation in self.q.items():
            bone = self.joints[name]
            parent_rot = self.orientation(bone.parent.name) if bone.parent else Quaternion()
            rest = bone.matrix_local.to_quaternion()
            local = rest.inverted() @ parent_rot.inverted() @ rotation @ rest
            if name in previous and previous[name].dot(local) < 0:
                local.negate()
            previous[name] = local
            pb = self.rig.pose.bones[name]
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = local
            pb.keyframe_insert('rotation_quaternion', frame=frame)
            if name in self.loc:
                pb.location = rest.inverted() @ (self.loc[name] - bone.head_local)
                pb.keyframe_insert('location', frame=frame)


def bake(rig, clip, duration, sample, step=3):
    rig.animation_data_create()
    action = bpy.data.actions.new(clip)
    action.use_fake_user = True
    rig.animation_data.action = action
    previous = {}
    for frame in range(0, duration+1, step):
        p = Pose(rig)
        sample(p, frame/duration)
        p.insert(frame+1, previous)
    rig.animation_data.action = None


def select_clip(rig, name, frame=1):
    rig.animation_data.action = bpy.data.actions[name]
    rig.animation_data.action_slot = rig.animation_data.action.slots[0]
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()


def angler_pose(p, t, clip):
    phase = 2*pi*t
    def pulse(center, width):
        return exp(-((t-center)/width)**2) if clip == 'Jig' else 0
    pull = pulse(.47, .095) + .34*pulse(.68, .13)
    bite = pulse(.22, .036) + .8*pulse(.32, .025)
    tension = pulse(.405, .073) - .27*pulse(.55, .048)
    glance = sin(pi*t)**2 if clip == 'Listen' else 0
    breathing = sin(phase)
    p.place('Hips', (0, .022, .526))
    for side, s in SIDES:
        foot = p.joints[side+'Foot'].head_local
        p.bend(side+'UpLeg', side+'Leg', side+'Foot',
               (s*.17, -.39 + s*.045, foot.z+.0048), (s*.14, -1, .86))
        p.q[side+'Foot'] = Quaternion()
    p.q['Spine02'] = rot('X', -10 + 6*pull + breathing*.8)
    p.q['Spine01'] = rot('X', -14 + 9*pull + breathing)
    p.q['Spine'] = rot('Z', 4 + 7*glance) @ rot('X', -16 + 11*pull + breathing)
    p.q['neck'] = rot('Z', 7 + 16*glance) @ rot('X', -4 + 8*pull)
    p.q['Head'] = rot('Z', 7+4*sin(phase)+43*glance) @ rot('X', -7+7*pull+15*glance+2*cos(phase*2))
    # Cán, máy câu và tay phải cùng theo một điểm nắm. Tay còn lại nằm trên núm quay.
    grip = V((-.054, -.356 + .021*pull, .692 + .008*breathing + .096*pull))
    tilt = 14 + .46*breathing - bite*1.3 + 17*pull
    axis = rot('Z', -9) @ rot('X', -tilt)
    p.place('Rod', grip, axis)
    tip = grip + axis @ V((0, -LENGTH, 0)) + V((0, 0, -.078 - .27*tension))
    p.place('Tip', tip, axis)
    p.palm('Right', -1, grip, (.64, -.59, -.34+pull*.23), (-1,.1,-.85), 18)
    knob = grip + axis @ V((.110, -.068, -.069+.006*sin(phase*2)))
    p.palm('Left', 1, knob, (-.4, -.79, -.43), (1,0,-.93), -18)
    # Phao dập dềnh quanh cao độ nước, nhấp chìm trước khi tay nhấc cần.
    level = SEA_Z+.015 + .019*sin(phase*3) - .12*bite + .11*pull
    p.place('Float', (tip.x+.10+.04*sin(phase), -3.56 + .58*pull+.063*cos(phase), level))


def fishing_gear(kit, seat):
    kit.box((0, -.025, seat-.019), (.335,.345,.038), RED, 'Deck', rounding=.012)
    for s in (-1, 1):
        for t in (-1, 1):
            kit.loft([[(s*cx+a*w, -.025+t*cx+b*w, z) for a,b in ((1,1),(-1,1),(-1,-1),(1,-1))]
                      for z,cx,w in [(0,.156,.017),(.020,.155,.019),(seat-.025,.13,.024)]],
                     ['852D27',RED], 'Deck')
        kit.box((s*.148,-.025,.119),(.022,.302,.030),RED,'Deck')
        kit.box((0,-.025+s*.145,.146),(.30,.025,.031),RED,'Deck')
    # Dây, cán và ngọn cần có trọng số riêng.
    segments = [(-.24,.021),(-.22,.022),(-.20,.019),(.115,.018),(.134,.019),(.16,.013)]
    colors = [BRASS, DARK, WOOD, BRASS, DARK]
    for d in [.34,.68,1.02,1.35,1.68,2.02,2.34,2.62,2.88]:
        r = .013-.008*d/LENGTH
        segments.extend([(d,r),(d+.024,r)])
        colors.extend([DARK, 'D4742B'])
    segments.append((LENGTH,.004))
    colors.append(IVORY)
    start = len(kit.vertices)
    kit.loft([[(r*cos(i*pi/5), -d, r*sin(i*pi/5)) for i in range(10)] for d,r in segments], colors, 'Rod')
    for i in range(start, len(kit.vertices)):
        w = max(0, -kit.vertices[i][1]/LENGTH)**2.7
        kit.weights[i] = {'Rod': 1-w, 'Tip': w}
    kit.tube((0,-.068,-.005),(0,-.068,-.076),.012,DARK,'Rod')
    kit.tube((-.031,-.068,-.072),(.037,-.068,-.072),.046,TEAL,'Rod',16)
    kit.tube((.031,-.068,-.072),(.047,-.068,-.072),.036,BRASS,'Rod',16)
    kit.tube((.04,-.068,-.072),(.111,-.068,-.072),.009,DARK,'Rod')
    kit.tube((.102,-.068,-.091),(.102,-.068,-.049),.014,WOOD,'Rod')
    # Hai đầu dây luôn theo ngọn cần và phao, kể cả lúc đổi clip.
    kit.tube((0,-LENGTH,-.002),(0,-LENGTH,SEA_Z+.087),.0023,'C9D9CE',
             lambda z: {'Tip' if z > -1 else 'Float': 1}, 6)
    kit.loft([G.oval(0,-LENGTH,SEA_Z+dz,r,r,12) for dz,r in [
        (-.092,.006),(-.041,.021),(-.013,.036),(.017,.038),(.053,.019),(.091,.009)]],
        [DARK,IVORY,BRASS,'EE4228','F55B27'], 'Float')


def basket():
    before = set(bpy.data.objects)
    assert bpy.ops.import_scene.gltf(filepath=str(BASKET)) == {'FINISHED'}
    ob = next(o for o in bpy.data.objects if o not in before and o.type=='MESH')
    ob.name = 'CatchBasket'
    ob.data.transform(Matrix.Scale(.64,4))
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
    bm.to_mesh(ob.data)
    bm.free()
    ob.location = (.464,-.045,0)
    return ob


def make_angler(body, rig):
    add_bones(rig, {'Deck': ZERO, 'Rod': ZERO, 'Tip': (0,-LENGTH,0), 'Float': (0,-LENGTH,SEA_Z)})
    for name, duration in [('Idle',180),('Jig',120),('Listen',120)]:
        bake(rig, name, duration, lambda p,t: angler_pose(p,t,name))
    select_clip(rig,'Idle')
    evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    hips = [v.co.z for v in evaluated.data.vertices if abs(v.co.x)<.156 and -.15 < v.co.y < .125 and v.co.z > .20]
    seat = min(hips) + .012
    print('SEAT', seat)
    kit = G.Outfit()
    fishing_gear(kit, seat)
    return [kit.build('Tackle',rig), basket()]


def shoot(role, folder, clip, portrait=False, side=False):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 6 if not portrait else 12
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'WEBP' if portrait else 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.quality = 92
    sc.render.resolution_percentage = 100
    sc.render.resolution_x, sc.render.resolution_y = (600,600) if portrait else (720,720)
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.world = bpy.data.worlds.new('Fill')
    sc.world.color = (.42,.47,.56)
    objs = []
    def aim(ob, pos, point):
        sc.collection.objects.link(ob)
        objs.append(ob)
        ob.location = pos
        ob.rotation_euler = (V(point)-V(pos)).to_track_quat('-Z','Y').to_euler()
    for pos, energy, color in [((-2,-3,3),140,(1,.86,.77)),((2,-3,1.25),112,(.80,.9,1)),((1.5,2,3),216,(1,.93,.82))]:
        light = bpy.data.lights.new('Softbox','AREA')
        light.energy,light.size,light.color = energy,2.4,color
        aim(bpy.data.objects.new('Softbox',light),pos,(0,0,1))
    camera = bpy.data.cameras.new('Studio')
    camera.type = 'ORTHO'
    sc.camera = bpy.data.objects.new('Studio',camera)
    camera.ortho_scale = .77 if portrait else 1.66 if role=='angler' else 1.87
    z = {'angler':.998,'vendor':1.22,'guest':1.26,'dock':1.31,'minh':1.41}[role] if portrait else (.67 if role=='angler' else .81)
    y = -.19 if role=='angler' else 0
    theta = (-1.29 if side else .58) if not portrait else .03
    aim(sc.camera,(4*sin(theta),y-4*cos(theta),z+(.48 if not portrait else -.06)),(0,y,z))
    sc.render.filepath = str(folder / (role+'_'+clip+('.webp' if portrait else '.png')))
    assert bpy.ops.render.render(write_still=True) == {'FINISHED'}
    for ob in objs:
        bpy.data.objects.remove(ob,do_unlink=True)


def audit(role, rig, parts, args):
    for key in ['asset-qa','animation','game-optimization']:
        sys.path.insert(0,str(args.skills / ('blender-'+key) / 'scripts'))
    import qa_check, review_shots, mesh_stats, loop_check
    names = [o.name for o in parts]
    select_clip(rig,'Idle')
    report = {'loops':{}, 'stats':mesh_stats.run(objects=names,budget='web')}
    clips = sorted(bpy.data.actions.keys()) if role=='minh' else ['Idle','Walk']
    for clip in clips:
        if clip in bpy.data.actions:
            report['loops'][clip] = loop_check.run(object=rig.name,action=clip,fix=True)
    select_clip(rig,'Idle')
    # Các chi tiết COLOR_0 không dùng UV. Xét UV riêng trên các lưới có ảnh.
    report['uv'] = qa_check.run(objects=[parts[0].name], eps=.0002,tol=.003)
    report['qa'] = qa_check.run(objects=names[:2],eps=.00018,tol=.003,uv=False)
    if role=='angler':
        # Thúng đặt cạnh ghế là một vật độc lập, có mặt tiếp đất và UV riêng.
        report['basket'] = qa_check.run(objects=names[2:],eps=.00018,tol=.003)
        print('REPORT basket',report['basket']['errors'],report['basket']['warnings'])
    (args.qa/(role+'.json')).write_text(json.dumps(report,indent=2,default=str))
    print('REPORT', role,report['stats']['total_tris'],report['qa']['errors'][:10],report['qa']['warnings'][:6],
          report['uv']['errors'][:4],flush=True)
    if args.review:
        for mode in ('random','wire'):
            review_shots.run(objects=names,mode=mode,res=300,out=str(args.qa/(role+'_'+mode+'.png')))
    return (all(report[k]['pass'] for k in ('qa','uv','basket') if k in report)
            and all(result['loops'] for result in report['loops'].values()))


def prepare_2026(body, rig, role):
    # The playable avatar is seen close up. The port cast shares a smaller
    # per-person budget with their props, including the chair and fishing kit.
    for ob in bpy.context.scene.objects[:]:
        if ob not in (body, rig):
            bpy.data.objects.remove(ob, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=body
    body.select_set(True)
    weights=body.vertex_groups.new(name='detail')
    for v in body.data.vertices:
        x,y,z=v.co
        face=z>(1.38 if role=='angler' else 1.31) and y<0 and abs(x)<.1
        hand=abs(x)>.32 and z<.89
        weights.add([v.index],.09 if face else .34 if hand else 1.,'REPLACE')
    dec=body.modifiers.new('Web','DECIMATE')
    target = {'angler':11600, 'minh':17500}.get(role,13500)
    dec.ratio=target/len(body.data.polygons)
    dec.vertex_group=weights.name
    dec.vertex_group_factor=3
    dec.use_collapse_triangulate=True
    body.modifiers.move(len(body.modifiers)-1,0)
    bpy.ops.object.modifier_apply(modifier=dec.name)
    body.vertex_groups.remove(body.vertex_groups['detail'])
    bpy.ops.object.vertex_group_clean(group_select_mode='ALL',limit=.009,keep_single=True)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4)
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    for mod in body.modifiers:
        if mod.type=='ARMATURE':
            mod.use_deform_preserve_volume=False
    bpy.context.view_layer.update()
    print('Body triangles',len(body.data.polygons),flush=True)


def create(role,args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=30
    sc.frame_start=1
    sc.frame_end=181
    modern=role in ('angler','vendor')
    src=(HERE/'port_people/meshy-2026'/(role+'-rig.glb') if modern else
         G.SOURCES/('port_'+SOURCES[role]+'.glb'))
    assert bpy.ops.import_scene.gltf(filepath=str(src)) == {'FINISHED'}
    body=bpy.data.objects['char1']
    rig=body.parent
    G.clean_body(body,rig)
    if modern:
        prepare_2026(body,rig,role)
    rig.name='Life_'+role
    body.name='Body_'+role
    body.data.materials[0].name='MAT_'+body.name
    parts = [body] + (make_angler(body,rig) if role=='angler' else make_people(body,rig,role))
    if modern:
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        print('bounds',role,min(v.co.z for v in ev.data.vertices),max(v.co.z for v in ev.data.vertices))
    passed = audit(role,rig,parts,args)
    if args.inspect or args.review:
        shoot(role,args.qa,'idle')
        action,frame = {'angler':('Jig',58),'dock':('Carry',45),'vendor':('Offer',56),'guest':('Photo',57)}[role]
        select_clip(rig,action,frame)
        shoot(role,args.qa,'motion',side=role=='angler')
        select_clip(rig,'Idle')
        shoot(role,args.qa,'portrait',portrait=True)
    if args.inspect:
        return
    if not passed:
        raise RuntimeError('Lỗi kiểm tra '+role)
    target='port_life_'+role
    for ob in sc.objects:
        ob.select_set(ob in [rig]+parts)
    bpy.context.view_layer.objects.active=rig
    args.output.mkdir(parents=True,exist_ok=True)
    if args.blend_dir:
        args.blend_dir.mkdir(parents=True,exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend_dir/(target+'.blend')), compress=True,copy=True)
    assert bpy.ops.export_scene.gltf(filepath=str(args.output/(target+'.glb')),use_selection=True,
        export_format='GLB',export_image_format='AUTO',export_yup=True,export_animation_mode='ACTIONS',
        export_force_sampling=True,export_anim_slide_to_zero=True) == {'FINISHED'}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--roles',choices=list(SOURCES),nargs='+',default=list(SOURCES))
    parser.add_argument('--qa',type=Path,default=HERE/'reviews'/'van-gia-life')
    parser.add_argument('--output',type=Path,default=G.SOURCES)
    parser.add_argument('--blend-dir',type=Path)
    parser.add_argument('--skills',type=Path,default=Path.home()/'.agents'/'skills')
    parser.add_argument('--inspect',action='store_true')
    parser.add_argument('--review',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    args.qa.mkdir(parents=True,exist_ok=True)
    for role in args.roles:
        create(role,args)


PROPS = {'dock':'LifeRing', 'vendor':'Coconut', 'guest':'CameraBox'}
MOTIONS = {'dock':'Carry', 'vendor':'Offer', 'guest':'Photo'}


def lifering(kit, bone):
    # Áo ghi lê vàng, nẹp tối, hai túi và đai sáng quanh lưng.
    rows = [
        (.855,.191,-.145,.179),(.877,.191,-.145,.179),(.975,.181,-.136,.181),
        (.994,.181,-.137,.182),(1.082,.178,-.136,.186),(1.119,.178,-.132,.187),
        (1.130,.175,-.131,.186),(1.185,.166,-.124,.181),(1.223,.162,-.114,.174),
        (1.263,.156,-.091,.164),(1.30,.145,-.061,.136),(1.317,.111,-.037,.103)]
    amber = 'E59823'
    kit.loft([G.oval(0,(a+b)/2,z,w,(b-a)/2,power=.76) for z,w,a,b in rows],
             [DARK,amber,DARK,amber,IVORY,DARK,amber,amber,amber,amber,DARK],G.spine)
    kit.loft([[(-.009,a-.006,z),(.009,a-.006,z),(.009,a+.003,z),(-.009,a+.003,z)]
              for z,_,a,_ in rows[1:-1]],DARK,G.spine)
    for s in (-1,1):
        kit.box((s*.083,-.13,.935),(.104,.051,.085),'BB6726',G.spine,rounding=.009)
        kit.box((s*.083,-.158,.959),(.105,.009,.028),DARK,G.spine)
    # Bốn đai phản quang trên phao. Tay giữ vành trên.
    rings = []
    for i in range(40):
        a = pi*i/20
        ring = []
        for j in range(10):
            b = pi*j/5
            r = .213+.046*cos(b)
            ring.append(kit.vert((.046*sin(b),r*sin(a),r*cos(a)),bone))
        rings.append(ring)
    for i, row in enumerate(rings):
        prev = rings[i-1]
        for j in range(10):
            kit.face((prev[j-1],prev[j],row[j],row[j-1]),IVORY if 4 <= i%10 <= 6 else 'ED5827')


def camera_kit(kit,bone):
    kit.box((0,0,0),(.181,.065,.098),DARK,bone,rounding=.012)
    kit.box((0,0,.042),(.18,.067,.018),'A3B9BA',bone)
    kit.box((0,0,.061),(.062,.052,.025),DARK,bone)
    kit.box((0,-.028,.061),(.044,.007,.013),IVORY,bone)
    kit.box((-.067,-.034,-.006),(.04,.036,.08),'69402D',bone,rounding=.009)
    kit.tube((-.064,0,.047),(-.064,0,.057),.012,RED,bone,12)
    lens = [(.031,.046),(.05,.046),(.052,.041),(.099,.041),
            (.105,.042),(.112,.038),(.114,.029),(.116,.017)]
    kit.loft([[(r*cos(i*pi/10),-a,r*sin(i*pi/10)) for i in range(20)] for a,r in lens],
             ['B3BEB1',DARK,DARK,BRASS,DARK,'255471','0D283F'],bone)


def coconut(kit,bone):
    # Longitudinal ridges, irregular green husk, two shallow cuts and a flat lid.
    rings=[]
    for z,r in [(-.10,.046),(-.091,.061),(-.074,.077),(-.042,.089),
                (-.011,.093),(.019,.091),(.057,.081),(.066,.078),(.085,.058),(.10,.038)]:
        ring=[]
        for i in range(32):
            angle=i*pi/16
            rad=r*(1+.038*cos(3*angle+z)+.011*sin(7*angle))
            ring.append((rad*cos(angle),rad*sin(angle),z))
        rings.append(ring)
    kit.loft(rings,['57602B','727D33','828F3A','91A342','99A847','9CA949','AFB657','DDCEA2','F4E3C4'],bone)
    for i in range(7*32):
        shade=.95+.07*sin((i%32)*7.3)+.021*cos(i*.43)
        r,g,b,a=kit.colors[i]
        kit.colors[i]=(r*shade,g*shade,b*shade,a)
    kit.tube((0,0,.099),(0,0,.102),.033,'FFFADE',bone,24)
    kit.tube((.012,0,.101),(.012,0,.103),.009,'794321',bone,12)
    kit.tube((.012,0,.099),(.032,0,.196),.005,RED,bone)
    kit.tube((.032,0,.195),(.07,-.016,.219),.005,RED,bone)


def standing_pose(p,t,role,clip):
    phase = 2*pi*t
    active = sin(pi*t)**2 if clip==MOTIONS[role] else 0
    walk = clip=='Walk'
    stride = -sin(phase) if walk else 0
    bob = -.014 - .044*stride**2 if walk else 0
    breath = .004*sin(phase*2)
    p.place('Hips', p.head('Hips') + V((.018*sin(phase) if walk else 0,0,bob)))
    for side,s in SIDES:
        if walk:
            foot = p.joints[side+'Foot'].head_local
            lift = max(0,-cos(phase)*s)
            target = foot + V((-s*.045,-.254*s*stride,.105*lift**2))
            p.bend(side+'UpLeg',side+'Leg',side+'Foot',target,(.07*s,-1,0))
            p.q[side+'Foot'] = rot('X', 14*lift*lift)
        else:
            for part in ('UpLeg','Leg','Foot'):
                p.q[side+part] = Quaternion()
    nod = 4*active*sin(phase) if role=='vendor' else 0
    p.q['Spine'] = rot('Z',4*stride) @ rot('X',breath*90-active*(6 if role=='vendor' else 2))
    p.q['Head'] = rot('Z',4*sin(phase)+active*(16 if role=='dock' else -4)) @ rot('X',-3+nod-8*active*(role=='dock')+sin(2*phase))
    bone = PROPS[role]
    if role=='dock':
        pos = V((.323+.028*active, -.076+.113*stride-.24*active, .566+bob+.20*active+breath))
        p.place(bone,pos,rot('Z',-16-30*active))
        p.palm('Left',1,pos+V((.021,0,.253)),(.28,-.88,-.27),(1,.3,-.45))
        p.aim('RightArm','RightForeArm',(-.23,-.31*stride,-1))
        p.aim('RightForeArm','RightHand',(-.11,-.31-.32*stride,-1))
    elif role=='guest':
        raised = min(1,active*1.5)
        pos = V((0,-.239-.038*sin(raised*pi),1.03+bob+breath+.377*raised))
        p.place(bone,pos,rot('X',-13*(1-raised)))
        for side,s in SIDES:
            p.palm(side,s,pos+V((s*.094,-.012,-.018)),(-s*.46,-.78,.16+.51*raised),(s*.66,.1,-1))
    else:
        pos = V((.032,-.255-.193*active,.982+.116*active+breath))
        p.place(bone,pos)
        for side,s in SIDES:
            p.palm(side,s,pos+V((s*.085,-.003,-.043)),(-s*.39,-.78,.18),(s*.70,0,-1))


def make_people(body,rig,role):
    bone = PROPS[role]
    add_bones(rig,{bone:ZERO})
    clips = [('Idle',150),(MOTIONS[role],108)]
    if role!='vendor':
        clips.append(('Walk',36 if role=='dock' else 30))
    for name, duration in clips:
        # Lấy mẫu từng khung bước chân để vận tốc liên tục qua điểm nối vòng.
        bake(rig,name,duration,lambda p,t: standing_pose(p,t,role,name),step=1 if name=='Walk' else 3)
    select_clip(rig,'Idle')
    kit = G.Outfit()
    {'guest':camera_kit,'dock':lifering,'vendor':coconut}[role](kit,bone)
    props = kit.build('Props_'+role,rig)
    if role=='vendor':
        for face in props.data.polygons:
            if face.index<7*32:
                face.use_smooth=True
    if role=='dock':
        for face in props.data.polygons:
            if face.index < 11*24 or face.index >= len(props.data.polygons)-400:
                face.use_smooth = True
    return [props]


if __name__=='__main__':
    main()
