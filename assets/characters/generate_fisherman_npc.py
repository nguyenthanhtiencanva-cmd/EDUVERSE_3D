"""
Bác ngư dân ngồi câu cá ở cầu cá khu neo đậu Cảng Vạn Gia (NPC, không phải nhân vật người chơi).

Dựng bằng Blender 5.3 + MPFB2 như du khách (generate_tourist_avatars.py): thân người MPFB2, đồ MakeHuman CC0
(bộ đồ lao động, ủng, tóc ngắn), thêm nón lá, ghế nhựa đỏ, cần câu, dây câu và phao. Một clip "Idle" dài 4 giây:
ngồi cầm cần, thở, cuối nhịp giật cần một lần. VanGiaLife (Person) phát "Idle" khi NPC đứng yên một chỗ.

Chạy:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/characters/generate_fisherman_npc.py -- --preview
Kết quả: assets/web-models/port_ngu_dan_cau_ca.glb (+ assets/characters/reviews/fisherman_npc.png)
"""

import argparse
from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import generate_students_mpfb as S  # noqa: E402
import generate_tourist_avatars as T  # noqa: E402

SPEC = {
    "id": "port_ngu_dan_cau_ca",
    "gender": 1.0, "age": 0.78, "height": 0.45, "muscle": 0.6, "weight": 0.5,
    "target_h": 1.64,
    "skin_tint": "#D9A77F",  # da rám nắng
    "hair_style": "short", "hair_color": "#3A3430", "tie_color": "#3A3430",
    "scarf": False,
    "mh": {"hair": "hair/short04/short04.mhclo",
           "suit": "clothes/male_worksuit01/male_worksuit01.mhclo",
           "shoes": "clothes/shoes03/shoes03.mhclo"},
}

ROD_LENGTH = 3.3        # cần câu tre/sợi thuỷ tinh
ROD_PITCH = 32          # độ ngóc của cần so với mặt bến (độ)
WATER_Z = -3.5          # mặt nước dưới mặt bến: đúng mực nước biển của cang_van_gia (mặt bến cao 3,5 m, VAN_GIA_QUAY)
BOBBER_R = 0.035        # phao nổi, ngập khoảng 1/3 dưới mặt nước


def weighted(obj, bone):
    obj.vertex_groups.clear()
    S.set_group(obj, {bone: 1.0})
    return obj


def cylinder(name, a, b, r0, r1, mat, sides=8):
    """Ống thon từ a tới b (bán kính r0 -> r1)."""
    axis = (b - a).normalized()
    side = axis.cross(Vector((0, 0, 1)))
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side.normalize()
    up = side.cross(axis)
    rings = []
    for point, radius in ((a, r0), (b, r1)):
        rings.append([tuple(point + (side * cos(2 * pi * i / sides) + up * sin(2 * pi * i / sides)) * radius)
                      for i in range(sides)])
    obj = T.ring_mesh(name, rings, mat)
    return obj


def build_non_la(body, s, mat):
    """Nón lá: hình nón thấp đặt trên đỉnh đầu, có vành mỏng hai mặt."""
    top = max(v.co.z for v in body.data.vertices)
    head = [v.co for v in body.data.vertices if v.co.z > top - 0.12 * s]
    cx = sum(c.x for c in head) / len(head)
    cy = sum(c.y for c in head) / len(head)
    base_z = top - 0.045 * s
    rings = [[(cx, cy, base_z + 0.17 * s)] * 24]
    for t in (0.35, 0.7, 1.0):
        radius = 0.22 * s * t
        z = base_z + 0.17 * s * (1 - t) - 0.01 * s * t
        rings.append([(cx + radius * cos(2 * pi * i / 24), cy + radius * sin(2 * pi * i / 24), z) for i in range(24)])
    rings.append([(x, y, z - 0.008 * s) for x, y, z in rings[-1]])  # mép vành
    rings.append([(cx + 0.19 * s * cos(2 * pi * i / 24), cy + 0.19 * s * sin(2 * pi * i / 24), base_z + 0.02 * s)
                  for i in range(24)])  # mặt trong
    hat = T.ring_mesh("Hat_non_la", rings, mat)
    bm = bmesh.new()  # chóp nón: gộp 24 đỉnh trùng nhau thành một
    bm.from_mesh(hat.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(hat.data)
    bm.free()
    return weighted(hat, "head")


def build_stool(height, cx, cy, mat):
    """Ghế nhựa đỏ thấp: mặt ghế và bốn chân loe."""
    parts = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, height - 0.015))
    seat = bpy.context.object
    seat.scale = (0.30, 0.30, 0.03)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    seat.data.materials.append(mat)
    parts.append(seat)
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(cylinder("StoolLeg", Vector((cx + sx * 0.12, cy + sy * 0.12, height - 0.03)),
                                  Vector((cx + sx * 0.15, cy + sy * 0.15, 0.0)), 0.018, 0.022, mat, sides=6))
    stool = T.join_parts("Stool_ghe_nhua", parts)
    return weighted(stool, "root")


def rest_from_pose(rig, bone_name, points):
    """Đổi các điểm dựng ở tư thế ngồi câu về tư thế nghỉ của khớp `bone_name` (để da lưới bám khớp đúng)."""
    pose_bone = rig.pose.bones[bone_name]
    to_rest = rig.data.bones[bone_name].matrix_local @ pose_bone.matrix.inverted()
    return [to_rest @ p for p in points]


def fishing_keys(sit_drop):
    """Ngồi câu: đùi gập, cẳng chân chếch ra trước, hai tay cầm cần trước bụng; cuối nhịp giật cần."""
    base = {
        "hips": {"loc": (0, sit_drop, -0.02)},
        "thigh.L": {"rot": (82, 0, -6)}, "shin.L": {"rot": (-70, 0, 0)}, "foot.L": {"rot": (-8, 0, 0)},
        "thigh.R": {"rot": (82, 0, 6)}, "shin.R": {"rot": (-70, 0, 0)}, "foot.R": {"rot": (-8, 0, 0)},
        "spine": {"rot": (-12, 0, 0)}, "chest": {"rot": (-6, 0, 0)}, "head": {"rot": (8, 0, 0)},
        "upper_arm.L": {"rot": (38, 0, -18)}, "forearm.L": {"rot": (62, 0, 22)},
        "upper_arm.R": {"rot": (30, 0, 8)}, "forearm.R": {"rot": (55, 0, -6)},
    }

    def pose(**changes):
        out = {bone: dict(value) for bone, value in base.items()}
        for bone, rot in changes.items():
            out[bone.replace("_L", ".L").replace("_R", ".R")] = {"rot": rot}
        return out

    breathe = pose(chest=(-8, 0, 0), head=(6, 0, 3))
    jig = pose(upper_arm_R=(40, 0, 8), forearm_R=(68, 0, -6), upper_arm_L=(46, 0, -18), forearm_L=(70, 0, 22),
               head=(2, 0, 0))
    return {1: base, 30: breathe, 60: base, 70: jig, 78: base, 96: base}


def build_fisherman():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S.ensure_local_textures()
    extra = {key: (T.MH_DIR / rel, "Hair" if key == "hair" else "Clothes") for key, rel in SPEC["mh"].items()}
    missing = [str(path) for path, _ in extra.values() if not path.exists()]
    if missing:
        raise SystemExit(f"Thiếu đồ MakeHuman (CC0) trong {T.MH_DIR}: {missing}")
    body, eyes, pts, mh = S.extract_clean_mpfb_student(SPEC, extra)
    s = SPEC["target_h"] / 1.32

    suit = T.dress(mh["suit"], "Outfit_worksuit",
                   T.mh_material("MAT_Outfit", T.mh_diffuse(extra["suit"][0]), "#E6E2D6", 0.85))
    boots = T.dress(mh["shoes"], "Shoes_ung", T.mh_material("MAT_Shoe", T.mh_diffuse(extra["shoes"][0]), "#FFFFFF", 0.45))
    hair = T.dress(mh["hair"], "Hair_short",
                   T.mh_material("MAT_Hair", T.gray_texture(T.mh_diffuse(extra["hair"][0]), mean=0.55),
                                 SPEC["hair_color"], 0.7, alpha=True))
    hat = build_non_la(body, s, S.make_mat("MAT_NonLa", "#D9C089", roughness=0.85))

    mat_brow = S.make_mat("MAT_Brow", SPEC["hair_color"], roughness=0.8)
    hair_parts = S.build_hair_and_brows(SPEC, body, pts, mat_brow, mat_brow)
    brows = [p for p in hair_parts if "_Brow_" in p.name]
    for part in hair_parts:
        if part not in brows:
            bpy.data.objects.remove(part, do_unlink=True)

    T.lift_off(hair, body, 0.003 * s)
    # Luôn đi giày: bỏ da bàn chân (trùng mặt với giày)
    ankle_z = pts["foot_r"][0].z + 0.03 * s
    T.drop_faces(body, lambda f: all(v.co.z <= ankle_z for v in f.verts))
    for obj in (body, suit, boots, hair):
        T.remap_weights(obj)
    if eyes:
        S.set_group(eyes, {"head": 1.0})
    for brow in brows:
        if not brow.vertex_groups:
            S.set_group(brow, {"head": 1.0})
    # NPC luôn mặc bộ này: bỏ hẳn da bị áo quần, ủng che
    torso_max_x = pts["upperarm_r"][0].x
    sh_l, sh_r = pts["upperarm_r"][0], pts["upperarm_l"][0]
    S.extract_visible_skin_only(body, pants_cutoff_z=pts["foot_r"][0].z + 0.25 * s, neck_min_z=pts["neck_01"][0].z - 0.01,
                                arm_cut_dist=(pts["lowerarm_r"][0] - sh_l).length * 0.5,
                                shoulder_pts={"L": (sh_l, (pts["lowerarm_r"][0] - sh_l).normalized()),
                                              "R": (sh_r, (pts["lowerarm_l"][0] - sh_r).normalized())},
                                torso_max_x=torso_max_x)
    body_obj = T.join_parts("Body", [body, *([eyes] if eyes else []), *brows])

    rig = S.create_student_rig(SPEC["id"], pts)
    T.add_toe_bones(rig, pts)
    rig.animation_data_create()

    # Đặt tư thế ngồi (khung 1) để đo: hạ hông cho bàn chân chạm đất, ghế ngay dưới mông
    keys = fishing_keys(0.0)
    parts = [body_obj, suit, boots, hair, hat]
    for part in parts:
        part.parent = rig
        part.modifiers.new("Armature", "ARMATURE").object = rig

    def apply_pose(frame_keys):
        for bone in rig.pose.bones:
            bone.rotation_mode = "XYZ"
            spec = frame_keys.get(bone.name, {})
            bone.location = spec.get("loc", (0, 0, 0))
            bone.rotation_euler = tuple(radians(a) for a in spec.get("rot", (0, 0, 0)))
        bpy.context.view_layer.update()

    apply_pose(keys[1])
    depsgraph = bpy.context.evaluated_depsgraph_get()
    boots_eval = boots.evaluated_get(depsgraph)
    low = min(v.co.z for v in boots_eval.data.vertices)
    sit_drop = -low
    keys = fishing_keys(sit_drop)
    apply_pose(keys[1])
    hips_world = rig.pose.bones["hips"].head
    seat_top = hips_world.z - 0.04 * s
    seat_y = hips_world.y - 0.02 * s
    stool = build_stool(seat_top, 0.0, seat_y, S.make_mat("MAT_GheNhua", "#C62828", roughness=0.5))

    # Cần câu ở tư thế ngồi: chuôi sau tay phải, ngóc lên ra phía trước (+Y lúc dựng), rồi đưa về tư thế nghỉ
    hand = rig.pose.bones["hand.L"]  # bên phải nhân vật (phía +X lúc dựng)
    grip = hand.head + (hand.tail - hand.head) * 0.45
    direction = Vector((0, cos(radians(ROD_PITCH)), sin(radians(ROD_PITCH))))
    butt, tip = grip - direction * 0.35, grip + direction * ROD_LENGTH
    mat_rod = S.make_mat("MAT_CanCau", "#3B2F23", roughness=0.4)
    rod = cylinder("Rod", butt, tip, 0.014, 0.004, mat_rod)
    line_bottom = Vector((tip.x, tip.y, WATER_Z))
    line = cylinder("Line", tip, line_bottom + Vector((0, 0, 0.012 + BOBBER_R)), 0.0018, 0.0018, S.make_mat("MAT_DayCau", "#E8E8E8", 0.3), sides=4)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=BOBBER_R, segments=10, ring_count=6, location=line_bottom + Vector((0, 0, 0.012)))
    bobber = bpy.context.object
    bobber.name = "Bobber"
    bobber.data.materials.append(S.make_mat("MAT_PhaoCau", "#E53935", roughness=0.4))
    # Cần và đầu dây theo tay phải; phần dây dưới và phao đứng yên trên mặt nước (dây co giãn khi giật cần)
    for part in (rod, line, bobber):
        moving = [v.index for v in part.data.vertices if part is rod or (part is line and (v.co - tip).length < 0.05)]
        for index in moving:
            vert = part.data.vertices[index]
            vert.co = rest_from_pose(rig, "hand.L", [vert.co.copy()])[0]
        part.vertex_groups.clear()
        still = [v.index for v in part.data.vertices if v.index not in set(moving)]
        if moving:
            part.vertex_groups.new(name="hand.L").add(moving, 1.0, "REPLACE")
        if still:
            part.vertex_groups.new(name="root").add(still, 1.0, "REPLACE")
    fishing = T.join_parts("Rod_can_cau", [rod, line, bobber])

    parts += [stool, fishing]
    for part in (stool, fishing):
        part.parent = rig
        part.modifiers.new("Armature", "ARMATURE").object = rig
    keep = {rig, *parts}
    for stray in list(bpy.data.objects):
        if stray not in keep:
            bpy.data.objects.remove(stray, do_unlink=True)

    rig.animation_data.use_nla = False
    S.make_keyframe_clip(rig, "Idle", 96, keys)
    rig.animation_data.use_nla = True
    rig.animation_data.action = None
    T.rename_bones(rig, parts)
    rig.rotation_euler = (0, 0, pi)  # quay mặt về -Y như du khách, web xoay theo `facing`

    T.export_tints()
    out = T.WEB_MODELS / f"{SPEC['id']}.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for obj in keep:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True, export_animations=True,
                              export_skins=True, export_animation_mode="NLA_TRACKS", export_anim_slide_to_zero=True)
    tris = {p.name: sum(len(poly.vertices) - 2 for poly in p.data.polygons) for p in parts}
    print(f"[OK] {out.name}: {sum(tris.values())} tris {tris}, {out.stat().st_size // 1024} KB, ghế cao {seat_top:.2f} m")
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / f"{SPEC['id']}.blend"))
    return out


def render_preview(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(glb))
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    scene.frame_set(1)
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    quay = bpy.context.object
    quay.data.materials.append(S.make_mat("Quay", "#B9B4A8", roughness=0.9))
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, -13, WATER_Z))
    bpy.context.object.data.materials.append(S.make_mat("Water", "#2E6F8E", roughness=0.2))
    quay.location.y = 2.0  # mép bến cách ghế 1 m, mặt nước phía trước (-Y)
    bpy.ops.object.camera_add(location=(4.2, -2.6, 1.9), rotation=(radians(72), 0, radians(58)))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 32
    bpy.ops.object.light_add(type="SUN", location=(2, -3, 5))
    bpy.context.object.data.energy = 3.5
    bpy.context.object.rotation_euler = (0.8, 0.2, 0.5)
    world = bpy.data.worlds.new("World")
    world.color = (0.75, 0.82, 0.9)
    scene.world = world
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 1200, 900
    scene.view_settings.view_transform = "Standard"
    for name, frame in (("fisherman_npc", 1), ("fisherman_npc_jig", 70)):
        scene.frame_set(frame)
        scene.render.filepath = str(T.REVIEW_DIR / f"{name}.png")
        bpy.ops.render.render(write_still=True)
    _ = rig
    print(f"[OK] preview -> {T.REVIEW_DIR}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    glb = build_fisherman()
    if args.preview:
        render_preview(glb)


if __name__ == "__main__":
    main()
