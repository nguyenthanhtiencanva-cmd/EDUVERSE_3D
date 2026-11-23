"""
Dựng nhân vật du khách nam và nữ dạng bộ đồ lắp ghép (docs/development-plan/TOURIST_AVATAR_CUSTOMIZATION_PLAN.md)
bằng Blender 5.3 + MPFB2 (MakeHuman CC0).

- Thân người MPFB2 (người lớn Châu Á, nam 1,70 m, nữ 1,60 m), dùng lại hàm của generate_students_mpfb.py.
- Tóc, áo phông + quần jeans, giày thể thao là đồ MakeHuman CC0 (bộ makehuman_system_assets): MPFB2 tự khớp
  đồ theo dáng người và gắn trọng số xương, nên vải rủ tự nhiên, không lộ hình cơ thể. Đồ đặt ở
  ~/.cache/eduverse_mpfb/system_assets/<loại>/<tên>/ (xem MH_DIR, TOURIST_SPECS["mh"]).
- Ảnh áo, giày, tóc đổi sang ảnh xám (xoá logo in trên áo) nhân với màu vật liệu MAT_*, để Tủ đồ đổi màu.
- Mỗi món là một lưới riêng tên theo loại (Body, Body_Feet, Body_Legs, Hair_*, Top_*, Bottom_*, Shoes_*,
  Bag_*), cùng gắn vào một bộ xương. Web ẩn Body_Feet khi đi giày kín, Body_Legs khi mặc quần dài.
- Bộ xương đặt tên khớp như du khách cũ (Hips, LeftUpLeg, LeftToeBase…), clip Idle, Walk, Run, để
  avatarMotion.js, CharacterController, cảnh hải đăng và test dùng nguyên.
Nhân vật quay mặt về -Y như du khách cũ.

Chạy:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/characters/generate_tourist_avatars.py -- --preview
Kết quả: assets/web-models/tourist_male.glb, tourist_female.glb (+ assets/characters/reviews/tourist_avatars_front.png, _back.png)
"""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import generate_students_mpfb as S  # noqa: E402

ROOT = HERE.parents[1]
WEB_MODELS = ROOT / "assets" / "web-models"
REVIEW_DIR = HERE / "reviews"

# Đồ MakeHuman (CC0, bộ makehuman_system_assets, tải về ~/.cache/eduverse_mpfb/system_assets). Chỉ dùng
# tóc, bộ áo phông + quần jeans, giày thể thao; MPFB2 tự khớp đồ theo dáng người và gắn trọng số xương.
MH_DIR = S.CACHE_DIR / "system_assets"
MH_TEX_DIR = S.CACHE_DIR / "mh_gray"

TOURIST_SPECS = [
    {
        "id": "tourist_male",
        "label": "Du khách nam",
        "gender": 1.0, "age": 0.5, "height": 0.55, "muscle": 0.5, "weight": 0.5,
        "target_h": 1.70,
        "skin_tint": "#F0D2B6",
        "hair_style": "short", "hair_color": "#2A2420", "tie_color": "#1C1816",
        "top_color": "#3A78B5",
        "bottom": "jeans", "bottom_color": "#FFFFFF",
        "shoe_color": "#F1F3F5",
        "pack_color": "#E07B2E", "pack_trim": "#9C4F18",
        "scarf": False,
        "mh": {"hair": "hair/short02/short02.mhclo",
               "suit": "clothes/male_casualsuit06/male_casualsuit06.mhclo",
               "shoes": "clothes/shoes05/shoes05.mhclo"},
        "plain_top": {"boxes": [(0.0, 0.0, 1.0, 0.44)], "ref": (0.62, 0.34)},  # xoá chữ MAKEHUMAN trên áo
    },
    {
        "id": "tourist_female",
        "label": "Du khách nữ",
        "gender": 0.0, "age": 0.5, "height": 0.45, "muscle": 0.4, "weight": 0.45,
        "target_h": 1.60,
        "skin_tint": "#F6DCC6",
        "hair_style": "ponytail", "hair_color": "#241C18", "tie_color": "#C2185B",
        "top_color": "#F4F1EA",
        "bottom": "jeans", "bottom_color": "#FFFFFF",
        "shoe_color": "#F6D5CC",
        "pack_color": "#2A9D8F", "pack_trim": "#1D6E64",
        "scarf": False,
        "mh": {"hair": "hair/ponytail01/ponytail01.mhclo",
               "suit": "clothes/female_casualsuit01/female_casualsuit01.mhclo",
               "shoes": "clothes/shoes05/shoes05.mhclo"},
        # xoá logo, viền cam và cổ áo xanh đậm: áo trơn một màu
        "plain_top": {"boxes": [(0.0, 0.0, 1.0, 0.44), (0.72, 0.56, 1.0, 0.9)], "ref": (0.25, 0.2)},
    },
]

# Ánh xạ nhóm đỉnh MPFB game_engine (sau khi xoay 180°) sang bộ xương du khách: như học sinh, thêm ngón chân.
MPFB_TO_RIG = {
    "pelvis": "hips", "spine_01": "spine", "spine_02": "spine", "spine_03": "chest",
    "clavicle_l": "chest", "clavicle_r": "chest", "neck_01": "neck", "head": "head",
    "upperarm_r": "upper_arm.L", "lowerarm_r": "forearm.L", "hand_r": "hand.L",
    "upperarm_l": "upper_arm.R", "lowerarm_l": "forearm.R", "hand_l": "hand.R",
    "thigh_r": "thigh.L", "calf_r": "shin.L", "foot_r": "foot.L", "ball_r": "toe.L",
    "thigh_l": "thigh.R", "calf_l": "shin.R", "foot_l": "foot.R", "ball_l": "toe.R",
}
for _side, _target in (("r", "L"), ("l", "R")):
    for _digit in ("index", "middle", "ring", "pinky", "thumb"):
        for _j in ("01", "02", "03"):
            MPFB_TO_RIG[f"{_digit}_{_j}_{_side}"] = f"hand.{_target}"


# Đặt lại tên khớp theo du khách cũ, để avatarMotion.js, CharacterController và test dùng nguyên.
# Phía +X lúc dựng (MPFB "_r", học sinh ".L") là bên PHẢI của nhân vật (nhân vật nhìn về +Y).
MESHY_NAMES = {
    "root": "Root", "hips": "Hips", "spine": "Spine", "chest": "Spine02", "neck": "neck", "head": "Head",
    "upper_arm.L": "RightArm", "forearm.L": "RightForeArm", "hand.L": "RightHand",
    "upper_arm.R": "LeftArm", "forearm.R": "LeftForeArm", "hand.R": "LeftHand",
    "thigh.L": "RightUpLeg", "shin.L": "RightLeg", "foot.L": "RightFoot", "toe.L": "RightToeBase",
    "thigh.R": "LeftUpLeg", "shin.R": "LeftLeg", "foot.R": "LeftFoot", "toe.R": "LeftToeBase",
}


def rename_bones(rig, parts):
    for old, new in MESHY_NAMES.items():
        rig.data.bones[old].name = new
    for part in parts:  # nhóm đỉnh đi theo tên khớp
        for group in part.vertex_groups:
            if group.name in MESHY_NAMES:
                group.name = MESHY_NAMES[group.name]
    for action in bpy.data.actions:  # đường dẫn kênh hoạt ảnh
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for old, new in MESHY_NAMES.items():
                            key = f'pose.bones["{old}"]'
                            if curve.data_path.startswith(key):
                                curve.data_path = curve.data_path.replace(key, f'pose.bones["{new}"]')


def remap_weights(obj):
    per_vert = []
    for v in obj.data.vertices:
        acc = {}
        for g in v.groups:
            if g.weight > 1e-4:
                target = MPFB_TO_RIG.get(obj.vertex_groups[g.group].name)
                if target:
                    acc[target] = acc.get(target, 0.0) + g.weight
        acc = dict(sorted(acc.items(), key=lambda item: -item[1])[:4])  # glTF/WebGL: tối đa 4 khớp mỗi đỉnh
        total = sum(acc.values())
        per_vert.append({k: w / total for k, w in acc.items()} if total > 0 else {"hips": 1.0})
    obj.vertex_groups.clear()
    groups = {}
    for index, acc in enumerate(per_vert):
        for name, weight in acc.items():
            group = groups.get(name) or groups.setdefault(name, obj.vertex_groups.new(name=name))
            group.add([index], weight, "REPLACE")


def add_toe_bones(rig, bone_pts):
    """Thêm toe.L/R (con của foot) tại khớp ball của MPFB."""
    S.activate(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    # Khớp háng MPFB hơi rộng so với dáng đứng tự nhiên: dời vào trong 12% để hai chân không bè khi lên cầu thang
    for side in ("L", "R"):
        thigh = eb[f"thigh.{side}"]
        thigh.head.x *= 0.88
    for side, mp_side in (("L", "r"), ("R", "l")):
        head, tail = bone_pts[f"ball_{mp_side}"]
        toe = eb.new(f"toe.{side}")
        toe.head = Vector((head.x, head.y, max(head.z, 0.02)))
        toe.tail = Vector((tail.x, max(tail.y, head.y + 0.05), max(tail.z, 0.02)))
        toe.parent = eb[f"foot.{side}"]
        toe.align_roll(Vector((0, 0, 1)))
    bpy.ops.object.mode_set(mode="OBJECT")


def split_skin(body, name, keep):
    """Tách các mặt da thoả keep(face) thành object riêng `name` (web ẩn khi bị đồ che)."""
    part = body.copy()
    part.data = body.data.copy()
    bpy.context.collection.objects.link(part)
    for obj, inside in ((part, True), (body, False)):
        drop_faces(obj, lambda face: bool(keep(face)) != inside)
    part.name = part.data.name = name
    return part


def drop_faces(obj, test):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f)], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def leg_flags(body):
    """Đỉnh thuộc chân (trọng số đùi, cẳng chân trên 0,5)."""
    legs = {body.vertex_groups[n].index for n in ("thigh.L", "thigh.R", "shin.L", "shin.R") if n in body.vertex_groups}
    return [sum(g.weight for g in v.groups if g.group in legs) > 0.5 for v in body.data.vertices]


def join_parts(name, parts):
    parts = [p for p in parts if p]
    for p in parts:
        if not p.vertex_groups:
            S.set_group(p, {"head": 1.0})
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name
    return obj


def body_bvh(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return tree


def lift_off(obj, under, gap):
    """Đẩy đỉnh nằm sát lớp dưới (`under`) ra ngoài ít nhất `gap` (tóc MakeHuman có lớp sát da đầu: trùng mặt
    thì trên web nhấp nháy)."""
    tree = body_bvh(under)
    for v in obj.data.vertices:
        hit, normal, _, _ = tree.find_nearest(v.co)
        if hit is None:
            continue
        outward = (v.co - hit).dot(normal)
        if outward > -gap:  # dịch đơn điệu (giữ thứ tự các lớp tóc, không tạo thêm mặt trùng nhau)
            v.co += normal * 2 * gap * max(0.0, 1 - (outward + gap) / (20 * gap))
    obj.data.update()


def ring_mesh(name, rings, mat):
    """Lưới ống từ các vòng điểm cùng số đỉnh (không nắp, hai đầu để hở)."""
    n = len(rings[0])
    verts = [p for ring in rings for p in ring]
    faces = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i)
             for r in range(len(rings) - 1) for i in range(n)]
    obj = S.create_mesh_obj(name, verts, faces, mat)
    S.smooth_shade(obj)
    return obj


def build_backpack(top, pts, s, mat_bag, mat_trim):
    """Ba lô: thân và túi trước như ba lô học sinh; quai là dải phẳng bám mặt áo từ ngực qua vai ra sau lưng."""
    chest_z, neck_z = pts["spine_03"][0].z, pts["neck_01"][0].z
    tree = body_bvh(top)
    back = [v.co for v in top.data.vertices if abs(v.co.x) < 0.06 * s and chest_z - 0.05 < v.co.z < neck_z]
    back_y = min(c.y for c in back)
    cy, cz = back_y - 0.058 * s, (chest_z + neck_z) * 0.49
    parts = []
    for name, size, offset, mat, bevel in (("BagBody", (0.21, 0.11, 0.27), (0, 0, 0), mat_bag, 0.03),
                                           ("BagPocket", (0.155, 0.032, 0.125), (0, -0.056, -0.04), mat_trim, 0.012)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(offset[0] * s, cy + offset[1] * s, cz + offset[2] * s))
        obj = bpy.context.object
        obj.name = name
        obj.scale = tuple(v * s for v in size)
        bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width, bev.segments = bevel * s, 3
        bpy.ops.object.modifier_apply(modifier=bev.name)
        obj.data.materials.append(mat)
        parts.append(obj)
    top_z = max(v.co.z for v in top.data.vertices)
    for sx in (1, -1):
        path = []
        for k in range(8):  # mặt trước ngực: từ sát nách chếch vào lên đỉnh vai
            t = k / 7
            x = sx * (0.135 - 0.045 * t) * s
            z = chest_z - 0.11 * s + (top_z - 0.03 * s - (chest_z - 0.11 * s)) * t
            hit, normal, _, _ = tree.ray_cast(Vector((x, 1.0, z)), Vector((0, -1, 0)))
            if hit:
                path.append(hit + normal * 0.007 * s)
        front_y = path[-1].y if path else 0.05 * s
        x = sx * 0.09 * s
        for k in range(1, 7):  # vắt qua vai ra sau lưng
            y = front_y + (cy + 0.04 * s - front_y) * k / 6
            hit, normal, _, _ = tree.ray_cast(Vector((x, y, 3.0)), Vector((0, 0, -1)))
            if hit and hit.z > chest_z:  # tia trượt qua vai sẽ chạm vạt áo sau lưng: bỏ
                path.append(hit + normal * 0.007 * s)
        rings = []
        for i, point in enumerate(path):
            ahead = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
            ahead.normalize()
            hit, normal, _, _ = tree.find_nearest(point)
            side = ahead.cross(normal).normalized() * 0.018 * s
            thick = normal * 0.004 * s
            rings.append([tuple(point - side - thick), tuple(point + side - thick), tuple(point + side + thick), tuple(point - side + thick)])
        if len(rings) > 1:
            parts.append(ring_mesh("BagStrap", rings, mat_trim))
    bag = join_parts("Bag_backpack", parts)
    bag.vertex_groups.clear()
    S.set_group(bag, {"chest": 1.0})
    return bag


def mh_diffuse(mhclo):
    """Ảnh màu (diffuseTexture) của một món MakeHuman, đọc theo file .mhmat mà .mhclo trỏ tới."""
    mhclo = Path(mhclo)
    lines = mhclo.read_text(errors="ignore").splitlines()
    mhmat = mhclo.parent / next(l.split(None, 1)[1].strip() for l in lines if l.startswith("material "))
    for line in mhmat.read_text(errors="ignore").splitlines():
        if line.startswith("diffuseTexture "):
            return mhclo.parent / Path(line.split(None, 1)[1].strip()).name
    return None


def gray_texture(src, size=512, mean=0.8, plain=None):
    """Ảnh xám giữ nếp vải, độ sáng trung bình `mean`, để web nhân với màu MAT_* (đổi màu ở Tủ đồ).
    plain: {"boxes": [(x0, y0, x1, y1)], "ref": (x, y)} toạ độ 0..1 tính từ góc trên trái của ảnh. Trong các
    hộp, điểm ảnh khác hẳn màu vải ở `ref` (logo, viền in màu) được tô bằng độ sáng của vải: áo trơn."""
    import numpy as np
    out = MH_TEX_DIR / f"{Path(src).stem}_gray.png"
    MH_TEX_DIR.mkdir(parents=True, exist_ok=True)
    img = bpy.data.images.load(str(src))
    if max(img.size) > size:
        img.scale(size, size)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]  # hàng 0 = mép trên ảnh
    lum = px[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    if plain:
        rx, ry = int(plain["ref"][0] * w), int(plain["ref"][1] * h)
        ref = np.median(px[ry - 4:ry + 5, rx - 4:rx + 5, :3].reshape(-1, 3), axis=0)
        ref_lum = float(ref @ np.array([0.2126, 0.7152, 0.0722]))
        for x0, y0, x1, y1 in plain["boxes"]:
            sl = (slice(int(y0 * h), int(y1 * h)), slice(int(x0 * w), int(x1 * w)))
            far = np.linalg.norm(px[sl][..., :3] - ref, axis=-1) > 0.16
            grown = far.copy()  # nới 2 điểm ảnh để xoá cả viền răng cưa của hình in
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2)):
                grown |= np.roll(far, (dy, dx), axis=(0, 1))
            box = lum[sl]
            box[grown] = ref_lum
    solid = px[..., 3] > 0.5
    lum *= mean / max(1e-3, float(lum[solid].mean()) if solid.any() else float(lum.mean()))
    px[..., :3] = np.clip(lum, 0, 1)[..., None]
    img.pixels[:] = px[::-1].ravel()
    img.filepath_raw = str(out)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)
    return out


def mh_material(name, tex, tint, roughness, alpha=False):
    """Vật liệu MAT_* có ảnh; tóc dùng alpha cắt (Round -> glTF alphaMode MASK)."""
    mat = S.make_textured_mat(name, tex, tint=tint, roughness=roughness, tex_max=512)
    if alpha:
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        tex_node = next(n for n in nodes if n.type == "TEX_IMAGE")
        bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        clip = nodes.new("ShaderNodeMath")
        clip.operation = "ROUND"
        links.new(tex_node.outputs["Alpha"], clip.inputs[0])
        links.new(clip.outputs[0], bsdf.inputs["Alpha"])
    return mat


def dress(obj, name, mat):
    obj.name = obj.data.name = name
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for mod in list(obj.modifiers):
        obj.modifiers.remove(mod)
    S.smooth_shade(obj)
    return obj


def trim_above(obj, z_max):
    """Xoá các mặt nằm hẳn trên độ cao z_max."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(v.co.z for v in f.verts) > z_max], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def split_suit(suit, split_z):
    """Bộ đồ MakeHuman là một lưới: tách áo (Top) và quần (Bottom) theo từng mảnh rời, mảnh nào có tâm
    trên `split_z` là áo."""
    bm = bmesh.new()
    bm.from_mesh(suit.data)
    bm.verts.ensure_lookup_table()
    seen, top_faces = set(), set()
    for face in bm.faces:
        if face.index in seen:
            continue
        stack, island = [face], []
        seen.add(face.index)
        while stack:
            f = stack.pop()
            island.append(f)
            for edge in f.edges:
                for other in edge.link_faces:
                    if other.index not in seen:
                        seen.add(other.index)
                        stack.append(other)
        center_z = sum(v.co.z for f in island for v in f.verts) / sum(len(f.verts) for f in island)
        if center_z > split_z:
            top_faces.update(f.index for f in island)
    bm.free()
    bottom = suit.copy()
    bottom.data = suit.data.copy()
    bpy.context.collection.objects.link(bottom)
    for obj, keep_top in ((suit, True), (bottom, False)):
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        drop = [f for f in bm.faces if (f.index in top_faces) != keep_top]
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()
    return suit, bottom


def export_tints():
    """Đổi node MixRGB (nhân màu) sang node Mix RGBA Multiply: bộ xuất glTF chỉ hiểu node Mix và ghi màu
    thành baseColorFactor. Thiếu bước này, tóc, da, áo mất màu nhuộm trên web."""
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        for old in [n for n in nodes if n.type == "MIX_RGB" and n.blend_type == "MULTIPLY"]:
            color = tuple(old.inputs[2].default_value)
            source = old.inputs[1].links[0].from_socket if old.inputs[1].links else None
            targets = [link.to_socket for link in old.outputs[0].links]
            mix = nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs["B"].default_value = color
            if source:
                links.new(source, mix.inputs["A"])
            for target in targets:
                links.new(mix.outputs["Result"], target)
            nodes.remove(old)


def build_avatar(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S.ensure_local_textures()
    extra = {key: (MH_DIR / rel, "Hair" if key == "hair" else "Clothes") for key, rel in spec["mh"].items()}
    missing = [str(path) for path, _ in extra.values() if not path.exists()]
    if missing:
        raise SystemExit(f"Thiếu đồ MakeHuman (CC0) trong {MH_DIR}: {missing}")
    body, eyes, pts, mh = S.extract_clean_mpfb_student(spec, extra)
    s = spec["target_h"] / 1.32

    pelvis_z = pts["pelvis"][0].z
    thigh_z = pts["thigh_r"][0].z
    calf_z = pts["calf_r"][0].z
    foot_z = pts["foot_r"][0].z
    neck_z = pts["neck_01"][0].z
    torso_max_x = pts["upperarm_r"][0].x
    sh_l, sh_r = pts["upperarm_r"][0], pts["upperarm_l"][0]
    dir_l = (pts["lowerarm_r"][0] - sh_l).normalized()
    dir_r = (pts["lowerarm_l"][0] - sh_r).normalized()
    arm_cut = (pts["lowerarm_r"][0] - sh_l).length * 0.5

    # Đồ MakeHuman: ảnh xám nhân màu MAT_*, để Tủ đồ đổi màu từng món
    suit_tex = gray_texture(mh_diffuse(extra["suit"][0]), mean=0.92, plain=spec.get("plain_top"))
    top, bottom = split_suit(mh["suit"], pelvis_z + 0.02 * s)
    top = dress(top, "Top_tshirt", mh_material("MAT_Top", suit_tex, spec["top_color"], 0.85))
    bottom = dress(bottom, f"Bottom_{spec['bottom']}",
                   mh_material("MAT_Bottom", mh_diffuse(extra["suit"][0]), spec["bottom_color"], 0.8))
    trim_above(mh["shoes"], foot_z + 0.035 * s)  # giày shoes05 kèm tất cao cổ: chỉ giữ giày và cổ tất thấp
    shoes = dress(mh["shoes"], "Shoes_sneakers",
                  mh_material("MAT_Shoe", gray_texture(mh_diffuse(extra["shoes"][0]), mean=0.85), spec["shoe_color"], 0.6))
    hair = dress(mh["hair"], f"Hair_{spec['hair_style']}",
                 mh_material("MAT_Hair", gray_texture(mh_diffuse(extra["hair"][0]), mean=0.55), spec["hair_color"], 0.7, alpha=True))

    mat_bag = S.make_mat("MAT_Bag", spec["pack_color"], roughness=0.65)
    mat_bag_trim = S.make_mat("MAT_BagTrim", spec["pack_trim"], roughness=0.68)
    bag = build_backpack(top, pts, s, mat_bag, mat_bag_trim)

    # Lông mày: dùng của học sinh (tóc MakeHuman thay phần tóc)
    mat_hair_flat = S.make_mat("MAT_HairFlat", spec["hair_color"], roughness=0.78)
    mat_brow = S.make_mat("MAT_Brow", spec["hair_color"], roughness=0.8)
    hair_parts = S.build_hair_and_brows(spec, body, pts, mat_hair_flat, mat_hair_flat)
    brows = [p for p in hair_parts if "_Brow_" in p.name]
    for part in hair_parts:
        if part not in brows:
            bpy.data.objects.remove(part, do_unlink=True)
    for brow in brows:
        brow.data.materials.clear()
        brow.data.materials.append(mat_brow)

    lift_off(hair, body, 0.003 * s)
    # Trọng số: đồ MakeHuman mang sẵn nhóm đỉnh MPFB như thân, đổi tên sang bộ xương du khách
    for obj in (body, top, bottom, shoes, hair):
        remap_weights(obj)
    S.purge_arm_weights(bottom)

    # Cắt da nằm dưới vùng mà mọi kiểu áo, quần đều che (áo cộc tay, quần soóc)
    shorts_cut = calf_z + (thigh_z - calf_z) * 0.3
    S.extract_visible_skin_only(body, pants_cutoff_z=shorts_cut, neck_min_z=neck_z - 0.01, arm_cut_dist=arm_cut,
                                shoulder_pts={"L": (sh_l, dir_l), "R": (sh_r, dir_r)}, torso_max_x=torso_max_x)
    if eyes:
        S.set_group(eyes, {"head": 1.0})
    for brow in brows:
        if not brow.vertex_groups:
            S.set_group(brow, {"head": 1.0})

    ankle_z = foot_z + 0.03 * s
    feet = split_skin(body, "Body_Feet", lambda f: all(v.co.z <= ankle_z for v in f.verts))  # ẩn khi đi giày kín
    # Da đùi trên gấu quần soóc: kiểu quần nào cũng che, bỏ hẳn (để không lộ qua quần bó khi cử động)
    is_leg = leg_flags(body)
    drop_faces(body, lambda f: all(is_leg[v.index] for v in f.verts) and min(v.co.z for v in f.verts) > shorts_cut + 0.02 * s)
    # Da cẳng chân: ẩn khi mặc quần dài, hiện khi mặc quần soóc
    is_leg = leg_flags(body)
    legs = split_skin(body, "Body_Legs", lambda f: all(is_leg[v.index] for v in f.verts))
    body_obj = join_parts("Body", [body, *([eyes] if eyes else []), *brows])
    parts = [body_obj, feet, legs, hair, top, bottom, shoes, bag]

    rig = S.create_student_rig(spec["id"], pts)
    add_toe_bones(rig, pts)
    for part in parts:
        part.parent = rig
        modifier = part.modifiers.new("Armature", "ARMATURE")
        modifier.object = rig
    keep = {rig, *parts}
    for stray in list(bpy.data.objects):
        if stray not in keep:
            bpy.data.objects.remove(stray, do_unlink=True)

    S.build_student_animations(rig, body_obj, spec, pts)
    # Du khách chỉ cần Idle, Walk, Run (Sit, RaiseHand là tư thế ngồi bàn học)
    for track in list(rig.animation_data.nla_tracks):
        if track.name in ("Sit", "RaiseHand"):
            rig.animation_data.nla_tracks.remove(track)
    for action in list(bpy.data.actions):
        if action.name in ("Sit", "RaiseHand"):
            bpy.data.actions.remove(action)

    rename_bones(rig, parts)
    # Quay mặt về -Y như du khách cũ
    rig.rotation_euler = (0, 0, pi)

    export_tints()
    WEB_MODELS.mkdir(parents=True, exist_ok=True)
    out = WEB_MODELS / f"{spec['id']}.glb"
    rig.animation_data.action = None
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True, export_animations=True,
                              export_skins=True, export_animation_mode="NLA_TRACKS", export_anim_slide_to_zero=True)
    tris = {p.name: sum(len(poly.vertices) - 2 for poly in p.data.polygons) for p in parts}
    print(f"[OK] {out.name}: {sum(tris.values())} tris {tris}, {out.stat().st_size // 1024} KB")
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / f"{spec['id']}.blend"))
    return out


def render_preview(glbs):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    for index, glb in enumerate(glbs):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(glb))
        for obj in set(bpy.data.objects) - before:
            if obj.name.startswith(("Body_Feet", "Body_Legs")):
                obj.hide_render = True  # như web: ẩn da bàn chân khi đi giày kín, da cẳng chân khi mặc quần dài
            if obj.parent is None:
                obj.location.x += (index - (len(glbs) - 1) / 2) * 0.9
    bpy.ops.mesh.primitive_plane_add(size=8)
    floor = bpy.context.object
    floor.data.materials.append(S.make_mat("Floor", "#D9D4C7", roughness=0.9))
    bpy.ops.object.camera_add(location=(0.0, -4.6, 1.15), rotation=(1.53, 0, 0))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 50
    bpy.ops.object.light_add(type="SUN", location=(2, -3, 5))
    bpy.context.object.data.energy = 3.5
    bpy.context.object.rotation_euler = (0.8, 0.2, 0.5)
    world = bpy.data.worlds.new("World")
    world.color = (0.75, 0.82, 0.9)
    scene.world = world
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 1400, 1000
    scene.view_settings.view_transform = "Standard"
    REVIEW_DIR.mkdir(exist_ok=True)
    for name, angle in (("front", 0.0), ("back", pi)):
        for obj in bpy.data.objects:
            if obj.type == "ARMATURE":
                obj.rotation_mode = "XYZ"
                obj.rotation_euler = (0, 0, pi + angle)
        scene.render.filepath = str(REVIEW_DIR / f"tourist_avatars_{name}.png")
        bpy.ops.render.render(write_still=True)
    print(f"[OK] preview -> {REVIEW_DIR}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--only")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    glbs = [build_avatar(spec) for spec in TOURIST_SPECS if not args.only or spec["id"] == args.only]
    if args.preview:
        render_preview(glbs)


if __name__ == "__main__":
    main()
