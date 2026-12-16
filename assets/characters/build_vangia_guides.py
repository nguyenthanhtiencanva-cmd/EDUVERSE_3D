"""Trang phục và cử chỉ nhân vật Cảng Vạn Gia. Blender 5.3, chạy nền.

Blender -b --factory-startup --python-exit-code 1 -P assets/characters/build_vangia_guides.py -- --review
Sau đó chạy npm run models:compress -- port_guide_ trong client/.
Hai GLB Meshy đầu vào giữ nguyên. Tạo lại không gửi yêu cầu API.
"""
import argparse
import json
import sys
from math import cos, pi, radians, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
SOURCES = HERE.parent / 'web-models'
ROLES = {'cano': 'nhan_vien_ben', 'pha': 'ban_hang'}
NAVY, BLACK, SEA = '122940', '11212D', '087D83'
GOLD, LIGHT, ICE = 'FFBA37', 'F3F6E9', 'C1E7E2'
MINT, ORANGE = '31D7BB', 'FC6525'


def linear(hex_color):
    def channel(n):
        v = int(n, 16) / 255.0
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(channel(hex_color[i:i+2]) for i in (0, 2, 4)) + (1,)


def clean_body(obj, rig):
    # Đổi tỉ lệ hình thể và khung xương từ cm sang m. Chuyển động đứng
    # trực riêng cho hai vai. Tệp gốc giữ đủ Idle, Walk và Run của Meshy.
    scale = rig.scale.x
    assert abs(scale - 0.01) < 1e-5 and obj.parent == rig
    conversion = Matrix.Scale(scale, 4)
    rig.data.transform(conversion)
    obj.data.transform(conversion)
    rig.scale = (1, 1, 1)
    rig.animation_data_clear()
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    for pb in rig.pose.bones:
        pb.matrix_basis = Matrix.Identity(4)
    # Bỏ các đỉnh trùng trên đường may, giữ UV riêng trên từng góc mặt.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.00002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.00001)
    # Các tam giác thừa dính một cạnh và các cạnh kẹp giữa hai lớp lưới.
    fins = [f for f in bm.faces if sum(e.is_boundary for e in f.edges) == 2
            or all(len(e.link_faces) >= 3 for e in f.edges)]
    bmesh.ops.delete(bm, geom=fins, context='FACES')
    pinch = [e for e in bm.edges if len(e.link_faces) > 2]
    if pinch:
        bmesh.ops.collapse(bm, edges=pinch, uvs=False)
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if e.is_wire], context='EDGES')
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(e.is_boundary for e in f.edges)], context='FACES')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=3)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.update()
    bpy.context.view_layer.update()


def spine(z):
    # Xương Meshy có thứ tự Spine02 -> Spine01 -> Spine.
    if z <= 0.87:
        return {'Hips': 1}
    for a, b, z0, z1 in [('Hips', 'Spine02', 0.87, 0.99), ('Spine02', 'Spine01', 0.99, 1.10),
                          ('Spine01', 'Spine', 1.10, 1.20)]:
        if z <= z1:
            t = (z - z0) / (z1 - z0)
            return {a: 1 - t, b: t}
    return {'Spine': 1}


class Outfit:
    """Gộp các chi tiết chung một skinned mesh. Dùng COLOR_0, không thêm texture."""
    def __init__(self):
        self.vertices, self.faces, self.weights, self.colors = [], [], [], []

    def vert(self, pos, bone):
        self.vertices.append(pos)
        self.weights.append(bone(pos[2]) if callable(bone) else {bone: 1.0})
        return len(self.vertices) - 1

    def face(self, indices, color):
        self.faces.append(indices)
        self.colors.append(linear(color))

    def loft(self, rings, colors, bone, caps=True):
        rows = [[self.vert(p, bone) for p in row] for row in rings]
        for i, (lower, upper) in enumerate(zip(rows, rows[1:])):
            for j in range(len(lower)):
                color = colors[i] if isinstance(colors, list) else colors
                self.face((lower[j-1], lower[j], upper[j], upper[j-1]), color)
        if caps:
            for row, ring, color in [(rows[0], rings[0], 0), (rows[-1], rings[-1], -1)]:
                center = self.vert(tuple(sum(p[k] for p in ring) / len(ring) for k in range(3)), bone)
                for j in range(len(row)):
                    self.face((row[j-1], row[j], center), colors[color] if isinstance(colors, list) else colors)

    def box(self, center, size, color, bone, tilt=0, rounding=0.002):
        # Mặt hướng ra trước là -Y. Bo góc trên mặt phẳng XZ.
        a, b, h = (n / 2 for n in size)
        r = min(rounding, a * 0.7, h * 0.7)
        ring = [(-a+r, -h), (a-r, -h), (a, -h+r), (a, h-r), (a-r, h), (-a+r, h), (-a, h-r), (-a, -h+r)]
        mat = Matrix.Rotation(tilt, 3, 'X')
        self.loft([[tuple(Vector(center) + mat @ Vector((x, y, z))) for x, z in ring]
                   for y in (-b, b)], color, bone)

    def tube(self, a, b, radius, color, bone, n=8):
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        u = axis.orthogonal().normalized() * radius
        v = axis.cross(u)
        self.loft([[tuple(c + u * cos(i * 2*pi/n) + v * sin(i * 2*pi/n)) for i in range(n)]
                   for c in (a, b)], color, bone)

    def build(self, name, rig):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for poly, color in zip(mesh.polygons, self.colors):
            for i in poly.loop_indices:
                attr.data[i].color = color
        ob = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(ob)
        for i, weights in enumerate(self.weights):
            for bone, weight in weights.items():
                if weight > 0:
                    group = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
                    group.add([i], weight, 'REPLACE')
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        if name == 'Kit_pha':
            # Chỉ làm mượt các mặt bên của áo, giữ các đường biên thiết bị.
            for poly in mesh.polygons:
                if poly.index < 17 * 24:
                    poly.use_smooth = True
        mat = bpy.data.materials.new('MAT_' + name)
        tree = mat.node_tree
        shader = next(node for node in tree.nodes if node.type == 'BSDF_PRINCIPLED')
        shader.inputs['Roughness'].default_value = 0.61
        colors = tree.nodes.new('ShaderNodeVertexColor')
        colors.layer_name = 'Color'
        tree.links.new(colors.outputs['Color'], shader.inputs['Base Color'])
        mesh.materials.append(mat)
        ob.parent = rig
        ob.modifiers.new('Skin', 'ARMATURE').object = rig
        return ob


def badge(kit, y, z, tilt, accent):
    # Mặt huy hiệu cong theo vành mũ, biểu tượng thuyền buồm trên sóng.
    def p(x, depth, height):
        return (x, y + depth + tilt * height, z + height)
    for start, end, radius, color in [(.009,-.003,.021,accent),(-.002,-.005,.0175,NAVY)]:
        kit.loft([[p(radius*cos(i*pi/10), d, radius*sin(i*pi/10)) for i in range(20)]
                  for d in (start,end)], color, 'Head')
    for profile, color in [
        ([(-.011, -.003), (-.001, .012), (-.001, -.003)], LIGHT),
        ([(.002, -.003), (.002, .008), (.010, -.003)], accent),
        ([(-.012, -.005), (.012, -.005), (.007, -.009), (-.007, -.009)], MINT),
    ]:
        kit.loft([[p(x, depth, h) for x, h in profile] for depth in (-.004, -.0065)], color, 'Head')


def radio(kit, x, y, z, bone):
    def part(dx, dy, dz, w, d, h, color):
        kit.box((x+dx, y+dy, z+dz), (w, d, h), color, bone)
    part(0, 0, 0, .054, .036, .096, BLACK)
    part(0, -.018, .025, .042, .004, .02, '486072')
    part(0, -.020, .025, .033, .003, .012, MINT)
    part(-.027, 0, .012, .005, .014, .025, ORANGE)
    for i in range(5):
        part(0, -.018, -.006 - i*.007, .036, .003, .0028, '495866')
    kit.tube((x-.016, y, z+.045), (x-.016, y, z+.13), .004, BLACK, bone)
    kit.tube((x+.012, y, z+.045), (x+.012, y, z+.058), .007, GOLD, bone)


def id_card(kit, x, y, z, bone):
    kit.box((x, y, z), (.079, .019, .055), NAVY, bone)
    kit.box((x, y-.010, z), (.072, .003, .046), LIGHT, bone)
    kit.box((x, y-.012, z+.0145), (.071, .0025, .015), SEA, bone)
    kit.box((x-.020, y-.012, z-.007), (.018, .002, .021), GOLD, bone)
    for i, width in enumerate((.032, .022)):
        kit.box((x+.010, y-.012, z-.004-i*.009), (width, .002, .003), NAVY, bone)


def pier(kit):
    badge(kit, -.094, 1.648, .90, GOLD)
    radio(kit, -.091, -.144, 1.218, 'Spine01')
    id_card(kit, .086, -.137, 1.241, 'Spine01')


def oval(x, y, z, rx, ry, n=24, power=1.0):
    def shape(v):
        return (abs(v)**power) * (1 if v >= 0 else -1)
    return [(x + rx * shape(sin(i*2*pi/n)), y - ry * shape(cos(i*2*pi/n)), z) for i in range(n)]


def ferry(kit):
    # Áo khoác không tay xanh biển, dải ngang sáng, hai cầu vai và viền cổ.
    rows = [
        (.632, .197, -.130, .145), (.661, .198, -.131, .146),
        (.803, .183, -.141, .147), (.834, .177, -.141, .139),
        (.854, .172, -.140, .134), (.867, .171, -.139, .131),
        (.936, .152, -.136, .121), (.963, .151, -.138, .120),
        (.976, .151, -.139, .120), (1.056, .163, -.146, .138),
        (1.094, .166, -.145, .139), (1.122, .166, -.139, .140),
        (1.135, .166, -.135, .141), (1.167, .159, -.114, .139),
        (1.200, .154, -.098, .134), (1.246, .142, -.061, .118),
        (1.264, .132, -.043, .112), (1.275, .097, -.028, .102),
    ]
    kit.loft([oval(0, (front+back)/2, z, rx, (back-front)/2, power=.81)
              for z, rx, front, back in rows],
             [NAVY, '17465A', NAVY, GOLD, SEA, SEA, ICE, NAVY, SEA,
              SEA, ICE, GOLD, SEA, SEA, SEA, NAVY, NAVY], spine)
    # Khóa kéo bám theo độ cong của mặt trước và trọng số cột sống.
    kit.loft([[(-.008, f-.005, z), (.008, f-.005, z), (.008, f+.003, z), (-.008, f+.003, z)]
              for z, _, f, _ in rows[1:-1]], NAVY, spine)
    for side in (-1, 1):
        # Quai áo vắt qua hai vai. Ghép mảng sáng để dễ nhận diện từ sau lưng.
        edges = []
        for y, z in [(-.107,1.151),(-.102,1.170),(-.085,1.198),(-.042,1.251),
                     (-.012,1.272),(.038,1.285),(.090,1.264),(.115,1.231),(.126,1.201),(.108,1.17)]:
            x = side * .104
            edges.append([(x-.023,y,z), (x+.023,y,z), (x+.023,y,z-.025), (x-.023,y,z-.025)])
        kit.loft(edges, [SEA,ICE,SEA,NAVY,SEA,SEA,NAVY,ICE,SEA], 'Spine')
        kit.box((side*.082, -.124, .770), (.103, .043, .084), '143448', 'Hips')
        kit.box((side*.082, -.147, .794), (.105, .009, .024), SEA, 'Hips')
        kit.box((side*.082, -.153, .792), (.017, .006, .012), GOLD, 'Hips')
    kit.box((0, -.146, 1.122), (.014, .008, .027), GOLD, 'Spine01')
    radio(kit, -.087, -.140, 1.063, 'Spine01')
    id_card(kit, .071, -.139, 1.047, 'Spine01')
    kit.loft([oval(0, .005, z, rx, ry) for z, rx, ry in [
        (1.479,.091,.105),(1.484,.090,.101),(1.497,.087,.097),(1.501,.086,.094)]],
        [GOLD, SEA, NAVY], 'Head')
    badge(kit, -.097, 1.505, .81, MINT)
    # Giày bo mũi và đế cao su. Trục mũi hướng theo bàn chân ở tư thế nghỉ.
    for side, bone in [(1, 'LeftFoot'), (-1, 'RightFoot')]:
        shoe = []
        for z, w, length, offset in [(0, .063, .134, -.010), (.014, .068, .136, -.010),
                                      (.022, .068, .135, -.010), (.053, .065, .133, -.010),
                                      (.076, .058, .109, .009), (.095, .055, .075, .03)]:
            shoe.append([(x + side*(.163 - .31*y), y, h) for x, y, h in oval(0, offset, z, w, length, 16, .84)])
        kit.loft(shoe, [NAVY, LIGHT, '143448', '184457', NAVY], bone)


def animate(rig, role):
    """Dựng hai clip tại chỗ, tính vị trí khớp trong hệ tọa độ của rig."""
    sc = bpy.context.scene
    bones = rig.pose.bones
    for name, duration in [('Idle', 120), ('Welcome', 72)]:
        rig.animation_data_create()
        clip = bpy.data.actions.new(name)
        clip.use_fake_user = True
        rig.animation_data.action = clip
        for frame in range(0, duration+1, 3):
            sc.frame_set(frame+1)
            for pb in bones:
                pb.matrix_basis = Matrix.Identity(4)
            bpy.context.view_layer.update()
            phase = frame / duration * pi*2
            # Chào bằng tay phải ở bến ca nô, tay trái ở bến phà.
            greet = 0 if name == 'Idle' else sin(phase*.5)**2
            wave = greet * (2 - greet)
            def turn(bone, axis, angle=0):
                pb = bones[bone]
                matrix = pb.matrix.copy()
                delta = axis if isinstance(axis, Quaternion) else Quaternion(axis, radians(angle))
                rot = delta.to_matrix().to_4x4()
                pb.matrix = Matrix.Translation(matrix.translation) @ rot @ matrix.to_3x3().to_4x4()
                pb.keyframe_insert('rotation_quaternion', frame=frame+1)
                bpy.context.view_layer.update()
            turn('Spine02', (1,0,0), .55*sin(phase) + 1.3*greet)
            turn('Spine', (0,0,1), 1.4*sin(phase) + 3*greet)
            turn('Head', (1,0,0), 1.9*greet + 4*greet*sin(phase*2) - 1.4*cos(phase))
            turn('neck', (0,0,1), 6*sin(phase) if name == 'Idle' else -2*greet)
            for side, sign in [('Left',1), ('Right',-1)]:
                raised = wave if (role=='cano') == (side=='Right') else 0
                def reach(start, end, rest, target):
                    vec = bones[side+end].head - bones[side+start].head
                    direction = Vector(rest).normalized().slerp(Vector(target).normalized(), raised)
                    turn(side+start, vec.rotation_difference(direction))
                reach('Arm', 'ForeArm', (sign*(.21+.012*sin(phase)), .06, -1), (sign*.68, -.55, -.66))
                reach('ForeArm', 'Hand', (sign*.19,-.30,-1), (sign*(.13+.23*sin(phase*3)), -.51, .86))
                turn(side+'Hand', (0,1,0), sign * (3 + raised * 14*sin(phase*3)))
        rig.animation_data.action = None
    rig.animation_data.action = bpy.data.actions['Idle']
    rig.animation_data.action_slot = rig.animation_data.action.slots[0]
    sc.frame_set(1)


def build(role):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 30
    sc.frame_start, sc.frame_end = 1, 121
    assert bpy.ops.import_scene.gltf(filepath=str(SOURCES / ('port_' + ROLES[role] + '.glb'))) == {'FINISHED'}
    body = bpy.data.objects['char1']
    rig = body.parent
    clean_body(body, rig)
    if role == 'pha':
        # Thu gọn vạt áo bên trong và phần bàn chân nằm trong giày.
        for v in body.data.vertices:
            p = v.co
            if p.z < .078:
                p.x = .86*p.x + .14*(.16 if p.x > 0 else -.16)
                p.y *= .85
                p.z = p.z*.88 + .008
            elif .60 < p.z < .91 and abs(p.x) < .21:
                p.x *= .935
                p.y *= .91
    animate(rig, role)
    rig.name = 'Guide_' + role
    body.name = 'Body_' + role
    body.data.materials[0].name = 'MAT_' + body.name
    kit = Outfit()
    (pier if role == 'cano' else ferry)(kit)
    gear = kit.build('Kit_' + role, rig)
    sc.frame_set(1)
    bpy.context.view_layer.update()
    return body, gear, rig


def render(role, out, portrait=False, yaw=.28):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.cycles.device = 'CPU'
    sc.render.film_transparent = True
    sc.render.resolution_percentage = 100
    sc.render.resolution_x, sc.render.resolution_y = (640, 640) if portrait else (610, 780)
    sc.render.image_settings.file_format = 'WEBP' if portrait else 'PNG'
    sc.render.image_settings.quality = 92
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    objs = []
    sc.world = bpy.data.worlds.new('Fill')
    sc.world.color = (.38, .43, .51)
    def aim(obj, position, target):
        sc.collection.objects.link(obj)
        objs.append(obj)
        obj.location = position
        obj.rotation_euler = (Vector(target) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    for coord, power, color in [((-2, -3, 3), 170, (1,.84,.73)), ((2,-2,1.4), 80, (.8,.9,1)),
                                 ((1,1,3), 240, (1,.93,.78))]:
        light = bpy.data.lights.new('Softbox', 'AREA')
        light.energy, light.size, light.color = power, 2.0, color
        aim(bpy.data.objects.new('Softbox', light), coord, (0,0,1))
    cam = bpy.data.cameras.new('Review')
    cam.type = 'ORTHO'
    cam.ortho_scale = .77 if portrait else 1.88
    sc.camera = bpy.data.objects.new('Review', cam)
    target = (0, 0, (1.352 if role=='cano' else 1.218) if portrait else .8)
    aim(sc.camera, (4*sin(yaw), -4*cos(yaw), target[2] + (.06 if portrait else .36)), target)
    sc.render.filepath = str(out)
    assert bpy.ops.render.render(write_still=True) == {'FINISHED'}
    for ob in objs:
        bpy.data.objects.remove(ob, do_unlink=True)


def audit(body, gear, rig, out, skill_dir, review):
    sys.dont_write_bytecode = True
    for key in ['asset-qa', 'game-optimization', 'animation']:
        sys.path.insert(0, str(skill_dir / ('blender-' + key) / 'scripts'))
    import qa_check, mesh_stats, loop_check, review_shots
    names = [body.name, gear.name]
    report = {'stats': mesh_stats.run(objects=names, budget='web'),
              'loop': loop_check.run(object=rig.name, action='Idle', fix=True)}
    # Kiểm tra UV trên thân. Phụ kiện chỉ dùng màu đỉnh, không cần UV.
    report['uv_body'] = qa_check.run(objects=[body.name], eps=.0002, tol=.009)
    report['qa'] = qa_check.run(objects=names, eps=.0002, tol=.003, uv=False)
    (out / (rig.name+'.json')).write_text(json.dumps(report, indent=2, default=str))
    print('QA', report['qa']['errors'][:8], report['qa']['warnings'][:8], report['uv_body']['errors'][:3],
          'loop', report['loop']['loops'])
    if review:
        for mode in ('random', 'wire'):
            review_shots.run(objects=names, mode=mode, out=str(out / (rig.name+'_'+mode+'.png')), res=300)
    return report['qa']['pass'] and report['uv_body']['pass'] and report['loop']['loops']


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--review', action='store_true')
    parser.add_argument('--role', choices=list(ROLES))
    parser.add_argument('--output', type=Path, default=SOURCES)
    parser.add_argument('--qa', type=Path, default=HERE / 'reviews')
    parser.add_argument('--skills', type=Path, default=Path.home() / '.agents' / 'skills')
    parser.add_argument('--blend-dir', type=Path)
    parser.add_argument('--inspect', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    args.qa.mkdir(parents=True, exist_ok=True)
    for role in [args.role] if args.role else ROLES:
        body, gear, rig = build(role)
        good = audit(body, gear, rig, args.qa, args.skills, args.review)
        if args.inspect or args.review:
            render(role, args.qa / (role + '.png'))
            render(role, args.qa / (role + '_portrait.webp'), portrait=True, yaw=-.28)
            rig.animation_data.action = bpy.data.actions['Welcome']
            bpy.context.scene.frame_set(37)
            render(role, args.qa / (role + '_wave.png'), yaw=-.1)
            rig.animation_data.action = bpy.data.actions['Idle']
            bpy.context.scene.frame_set(1)
        if args.inspect:
            continue
        if not good:
            raise RuntimeError('Kiểm tra mô hình thất bại, xem ' + str(args.qa))
        args.output.mkdir(parents=True, exist_ok=True)
        target = args.output / ('port_guide_' + role + '.glb')
        for ob in bpy.context.scene.objects:
            ob.select_set(ob in (body, gear, rig))
        if args.blend_dir:
            args.blend_dir.mkdir(parents=True, exist_ok=True)
            bpy.context.view_layer.objects.active = rig
            bpy.ops.wm.save_as_mainfile(filepath=str(args.blend_dir / (target.stem+'.blend')), compress=True, copy=True)
        assert bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB',
                                         export_animation_mode='ACTIONS', export_force_sampling=True,
                                         export_image_format='AUTO', export_yup=True) == {'FINISHED'}


if __name__ == '__main__':
    main()
