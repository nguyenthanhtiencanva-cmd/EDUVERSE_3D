"""
Dựng lại 4 mẫu học sinh Phân hiệu Vĩnh Trung (thay generate_students_mpfb.py, 12/2026).

Vì sao dựng lại: bản cũ đặt tuổi MPFB2 0,24 và 0,38 (khoảng 13 và 20 tuổi) nên học sinh trông như người lớn,
thân đậm; áo, tóc, giày dựng tay bị thô (nẹp áo dạng tấm, tóc như mũ bảo hiểm, giày lộ gót); mỗi em 12–14 vật liệu.

Bản này:
- Thân MPFB2 người Châu Á đúng tuổi: Tiểu học khoảng 9 tuổi (1,23–1,26 m), THCS khoảng 12–13 tuổi (1,44–1,47 m),
  dáng gầy, da rám nắng vùng biển. Tuổi MPFB: 0 = 1 tuổi, 0,1875 = 11 tuổi, 0,5 = 25 tuổi.
- Áo phông và quần MakeHuman CC0 do MPFB2 tự khớp theo dáng (vải rủ tự nhiên), nhuộm thành áo trắng, quần
  xanh tím than; thêm cổ áo bẻ, nẹp, cúc, phù hiệu, thắt lưng, khăn quàng đỏ bám theo mặt áo.
- Tóc MakeHuman (thẻ tóc alpha): nam hai kiểu Student_Hair_0, Student_Hair_1 (web chọn một); nữ tóc buộc đuôi ngựa
  (tóc bob01 của MakeHuman có mái lệch che mắt, không hợp học sinh).
- Gộp vật liệu: MAT_Body (một ảnh atlas cho da, mắt, áo, quần, giày, màu phẳng), MAT_Hair (atlas 2 kiểu tóc,
  alpha cắt), MAT_Backpack (nhân màu để web đổi màu). Học sinh THCS có thêm lưới Student_Scarf để bật khăn quàng.
- Giữ bộ xương 18 khớp và 5 clip Idle, Walk, Run, Sit, RaiseHand của generate_students_mpfb.py, giữ node
  Student_Backpack (ẩn khi ngồi lớp), giữ hướng nhìn +Y như bản cũ (CampusLife xoay 180°).
- Clip thêm (add_extra_clips): Wave (vẫy tay), Talk (trò chuyện), Kick (đá cầu), Write (ngồi viết); giáo viên có
  thêm Point (chỉ bảng). Lưu ý tên xương: ".L" nằm phía +X, tức là tay/chân PHẢI của nhân vật (nhìn +Y).
- build_vinh_trung_staff.py dùng lại build_student cho cô giáo, thầy giáo, bác bảo vệ (màu áo, phù hiệu, ba lô,
  khăn quàng, tiền tố tên node đều lấy từ spec).

Chạy:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python assets/characters/build_vinh_trung_students.py -- --preview
Kết quả: assets/web-models/student_*.glb, assets/characters/reviews/students_vinh_trung_{front,back}.png,
bản .blend để QA trong --blend-dir (mặc định ~/.cache/eduverse_mpfb/students_blend).
"""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import generate_students_mpfb as S  # noqa: E402
import generate_tourist_avatars as T  # noqa: E402

ROOT = HERE.parents[1]
WEB_MODELS = ROOT / "assets" / "web-models"
REVIEW_DIR = HERE / "reviews"
MH = S.CACHE_DIR / "system_assets"
ATLAS_DIR = S.CACHE_DIR / "student_atlas"

# Bộ xương học sinh không có khớp ngón chân: nhóm đỉnh ball_* của MPFB đổ về bàn chân.
T.MPFB_TO_RIG["ball_r"] = "foot.L"
T.MPFB_TO_RIG["ball_l"] = "foot.R"

SUIT_M = "clothes/male_casualsuit06/male_casualsuit06.mhclo"
SUIT_F = "clothes/female_casualsuit01/female_casualsuit01.mhclo"
SHOES = "clothes/shoes05/shoes05.mhclo"
HAIR = {
    "short02": "hair/short02/short02.mhclo",
    "short04": "hair/short04/short04.mhclo",
    "ponytail01": "hair/ponytail01/ponytail01.mhclo",
    "bob01": "hair/bob01/bob01.mhclo",
}

NAVY = "#1F2A44"
SHIRT = "#F3F5F8"

STUDENT_SPECS = [
    {
        "id": "student_primary_boy", "label": "Tiểu học nam",
        "gender": 1.0, "age": 0.155, "height": 0.5, "muscle": 0.4, "weight": 0.36, "target_h": 1.26,
        "skin_tint": "#F7E2D0", "hair": ["short02", "short04"], "top": "m", "bottom": "shorts",
        "shoes": "sandals", "scarf": "always",
    },
    {
        "id": "student_primary_girl", "label": "Tiểu học nữ",
        "gender": 0.0, "age": 0.15, "height": 0.5, "muscle": 0.3, "weight": 0.36, "target_h": 1.23,
        "skin_tint": "#F9E6D6", "hair": ["ponytail01"], "top": "f", "bottom": "pleated_skirt",
        "shoes": "sandals", "scarf": "always",
    },
    {
        "id": "student_mid_boy", "label": "THCS nam",
        "gender": 1.0, "age": 0.215, "height": 0.5, "muscle": 0.42, "weight": 0.38, "target_h": 1.43,
        "skin_tint": "#F3DAC3", "hair": ["short04", "short02"], "top": "m", "bottom": "trousers",
        "shoes": "sneakers", "scarf": "optional",
    },
    {
        "id": "student_mid_girl", "label": "THCS nữ",
        "gender": 0.0, "age": 0.21, "height": 0.5, "muscle": 0.32, "weight": 0.37, "target_h": 1.41,
        "skin_tint": "#F7E1CE", "hair": ["ponytail01"], "top": "f", "bottom": "trousers",
        "shoes": "sneakers", "scarf": "optional",
    },
]

# Ô màu phẳng trong góc atlas (mỗi ô 32×32 điểm ảnh), cho cổ áo, khăn, cúc, dép, lông mày, ba lô…
PALETTE = {
    "shirt": SHIRT, "navy": NAVY, "scarf": "#C8211E", "button": "#DDE1E8", "badge": "#B3262B",
    "brow": "#2E241F", "strap": "#2E3340", "sole": "#CFCBC2", "belt": "#1B2033",
    "bag": "#FFFFFF", "bag_trim": "#9A9A9A",
}
ATLAS = 1024
REGIONS = {  # (x0, y0, w, h) điểm ảnh, gốc ở góc dưới trái như toạ độ UV
    "skin": (0, 512, 512, 512),
    "top": (512, 512, 512, 512),
    "bottom": (0, 0, 512, 512),
    "shoes": (512, 256, 256, 256),
    "eyes": (768, 384, 128, 128),
}
PAL_ORIGIN = (512, 0)
PAL_CELL = 32
PAL_COLS = 16


# ---------------------------------------------------------------- ảnh atlas

def hex01(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


def read_px(path, w, h):
    img = bpy.data.images.load(str(path), check_existing=False)
    img.scale(w, h)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    bpy.data.images.remove(img)
    return px


def flatten(px, tint, mean, contrast):
    """Ảnh xám giữ nếp vải (độ tương phản `contrast`), nhân màu `tint`."""
    lum = px[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    solid = px[..., 3] > 0.5
    m = float(lum[solid].mean()) if solid.any() else float(lum.mean())
    lum = mean + (lum - m) * contrast
    out = px.copy()
    out[..., :3] = np.clip(lum, 0, 1)[..., None] * hex01(tint)
    return out


def pal_uv(name):
    i = list(PALETTE).index(name)
    x = PAL_ORIGIN[0] + (i % PAL_COLS) * PAL_CELL + PAL_CELL / 2
    y = PAL_ORIGIN[1] + (i // PAL_COLS) * PAL_CELL + PAL_CELL / 2
    return (x / ATLAS, y / ATLAS)


def palette_for(spec):
    """Bảng màu phẳng của một nhân vật: màu áo/quần theo spec (giáo viên, bảo vệ), thứ tự ô giữ như PALETTE."""
    pal = dict(PALETTE)
    pal["shirt"] = spec.get("shirt", SHIRT)
    pal["navy"] = spec.get("pants", NAVY)
    pal.update(spec.get("palette", {}))
    return pal


def build_body_atlas(spec, top_tex, bottom_tex):
    atlas = np.zeros((ATLAS, ATLAS, 4), dtype=np.float32)
    atlas[..., 3] = 1.0

    def put(region, px):
        x0, y0, w, h = REGIONS[region]
        atlas[y0:y0 + h, x0:x0 + w] = px

    skin = read_px(S.LOCAL_TEX_DIR / "young_lightskinned_male_diffuse3.png", 512, 512)
    # Ảnh da MakeHuman ngả cam: giảm bão hoà 40% rồi nhân màu da
    lum = skin[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    skin[..., :3] = (skin[..., :3] * 0.6 + lum[..., None] * 0.4) * hex01(spec["skin_tint"]) * 1.06
    put("skin", skin)
    put("top", flatten(read_px(top_tex, 512, 512), spec.get("shirt", SHIRT), 0.93, spec.get("shirt_contrast", 0.22)))
    put("bottom", flatten(read_px(bottom_tex, 512, 512), spec.get("pants", NAVY), 0.92, spec.get("pants_contrast", 0.30)))
    shoe_color = spec.get("shoe_color") or ("#2C3340" if spec["shoes"] == "sneakers" else "#FFFFFF")
    put("shoes", flatten(read_px(T.mh_diffuse(MH / SHOES), 256, 256), shoe_color, 0.85, 0.6))
    put("eyes", read_px(S.LOCAL_TEX_DIR / "brown_eye.png", 128, 128))
    for name, color in palette_for(spec).items():
        i = list(PALETTE).index(name)
        x = PAL_ORIGIN[0] + (i % PAL_COLS) * PAL_CELL
        y = PAL_ORIGIN[1] + (i // PAL_COLS) * PAL_CELL
        atlas[y:y + PAL_CELL, x:x + PAL_CELL, :3] = hex01(color)
    atlas[..., 3] = 1.0
    return save_image(f"{spec['id']}_atlas", atlas)


def build_hair_atlas(spec):
    """Các kiểu tóc cạnh nhau (512×512 mỗi kiểu), ảnh xám để web nhân màu tóc."""
    atlas = np.zeros((512, 512 * len(spec["hair"]), 4), dtype=np.float32)
    for k, style in enumerate(spec["hair"]):
        px = read_px(T.mh_diffuse(MH / HAIR[style]), 512, 512)
        atlas[:, k * 512:(k + 1) * 512] = flatten(px, "#FFFFFF", 0.55, 1.0)
        atlas[:, k * 512:(k + 1) * 512, 3] = px[..., 3]
    return save_image(f"{spec['id']}_hair_atlas", atlas, alpha=True)


def save_image(name, px, alpha=False):
    ATLAS_DIR.mkdir(parents=True, exist_ok=True)
    h, w = px.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=alpha)
    img.pixels[:] = px.ravel()
    img.filepath_raw = str(ATLAS_DIR / f"{name}.png")
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def image_material(name, img, tint=None, alpha=False, roughness=0.75):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    color = tex.outputs["Color"]
    if tint:
        mix = nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs["B"].default_value = S.hex_rgba(tint)
        links.new(color, mix.inputs["A"])
        color = mix.outputs["Result"]
    links.new(color, bsdf.inputs["Base Color"])
    if alpha:
        clip = nodes.new("ShaderNodeMath")
        clip.operation = "ROUND"
        links.new(tex.outputs["Alpha"], clip.inputs[0])
        links.new(clip.outputs[0], bsdf.inputs["Alpha"])
    return mat


# ---------------------------------------------------------------- UV

def single_uv(obj):
    """Đúng một lớp UV tên UVMap (để gộp lưới không sinh lớp UV thừa)."""
    uvs = obj.data.uv_layers
    if not uvs:
        uvs.new(name="UVMap")
    while len(uvs) > 1:
        uvs.remove(uvs[-1])
    uvs[0].name = "UVMap"
    return uvs[0]


def uv_to_region(obj, region, u_offset=0.0, u_scale=1.0):
    x0, y0, w, h = REGIONS[region]
    layer = single_uv(obj)
    for loop in layer.data:
        u, v = loop.uv
        u = min(0.998, max(0.002, u))
        v = min(0.998, max(0.002, v))
        loop.uv = ((x0 + (u_offset + u * u_scale) * w) / ATLAS, (y0 + v * h) / ATLAS)


def uv_to_color(obj, name):
    layer = single_uv(obj)
    uv = pal_uv(name)
    for loop in layer.data:
        loop.uv = uv


def uv_hair(obj, slot, count):
    layer = single_uv(obj)
    for loop in layer.data:
        u, v = loop.uv
        loop.uv = ((slot + min(0.998, max(0.002, u))) / count, min(0.998, max(0.002, v)))


def set_material(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.material_index = 0


# ---------------------------------------------------------------- hình học phụ

def decimate(obj, ratio):
    S.activate(obj)
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)


def drop_faces(obj, test):
    T.drop_faces(obj, test)


def ray(tree, origin, direction):
    hit, normal, _, _ = tree.ray_cast(Vector(origin), Vector(direction).normalized())
    return hit, normal


def neck_radius(body, z, cy, bins):
    """Bán kính cổ theo từng góc (đo từ trục cổ, góc 0 là phía trước +Y)."""
    rs = [0.0] * bins
    for v in body.data.vertices:
        if abs(v.co.z - z) > 0.012:
            continue
        dx, dy = v.co.x, v.co.y - cy
        a = np.arctan2(dx, dy) % (2 * pi)
        k = int(a / (2 * pi) * bins) % bins
        rs[k] = max(rs[k], (dx * dx + dy * dy) ** 0.5)
    mean = sum(r for r in rs if r) / max(1, sum(1 for r in rs if r))
    return [r or mean for r in rs]


def surface_point(tree, x, y, z, s):
    """Điểm trên mặt áo phía trên điểm (x, y): bắn tia từ trên xuống."""
    hit, normal = ray(tree, (x, y, z + 0.4 * s), (0, 0, -1))
    return (hit, normal) if hit is not None else (None, None)


def smooth_list(values, passes, circular=False):
    vals = list(values)
    n = len(vals)
    for _ in range(passes):
        if circular:
            vals = [(vals[i - 1] + vals[i] * 2 + vals[(i + 1) % n]) / 4 for i in range(n)]
        else:
            vals = [vals[i] if i in (0, n - 1) else (vals[i - 1] + vals[i] * 2 + vals[i + 1]) / 4 for i in range(n)]
    return vals


def build_collar(spec, top, top_tree, pts, s, mat):
    """Cổ áo sơ mi bẻ: lá cổ là bản sao phần mặt áo quanh cổ (nằm áp đúng lên vai áo), mép ngoài làm mượt,
    nhọn dần về hai đầu phía trước, hở chữ V ở giữa; chân cổ dựng lên từ đường viền cổ áo."""
    from mathutils.kdtree import KDTree
    neck_z = pts["neck_01"][0].z
    cy = pts["neck_01"][0].y
    open_a = 0.40

    def angle(co):
        a = np.arctan2(co.x, co.y - cy) % (2 * pi)
        return min(a, 2 * pi - a)  # 0 = chính giữa phía trước, pi = sau gáy

    bm = bmesh.new()
    bm.from_mesh(top.data)
    neck = [v.co.copy() for v in bm.verts if v.is_boundary and v.co.z > neck_z - 0.07 * s and abs(v.co.x) < 0.10 * s]
    kd = KDTree(len(neck))
    for i, co in enumerate(neck):
        kd.insert(co, i)
    kd.balance()

    def dmax(a):
        return 0.036 * s + 0.032 * s * np.exp(-((a - open_a - 0.10) / 0.22) ** 2)

    ok = {v.index for v in bm.verts if angle(v.co) >= open_a and kd.find(v.co)[2] <= dmax(angle(v.co))}
    faces = [f for f in bm.faces if all(v.index in ok for v in f.verts)]
    band = bmesh.new()
    vmap = {}
    for f in faces:
        for v in f.verts:
            if v.index not in vmap:
                vmap[v.index] = band.verts.new(v.co)
        band.faces.new([vmap[v.index] for v in f.verts])
    bm.free()
    band.verts.ensure_lookup_table()
    # Mép ngoài: làm mượt dọc mép rồi đặt lại lên mặt áo
    outer = [v for v in band.verts if v.is_boundary and kd.find(v.co)[2] > 0.008 * s]
    outer_set = set(outer)
    for _ in range(4):
        new_co = {}
        for v in outer:
            nbs = [e.other_vert(v) for e in v.link_edges if e.is_boundary and e.other_vert(v) in outer_set]
            if len(nbs) == 2:
                new_co[v] = (v.co * 2 + nbs[0].co + nbs[1].co) / 4
        for v, co in new_co.items():
            v.co = co
    for v in band.verts:
        hit, normal, _, _ = top_tree.find_nearest(v.co)
        if hit is not None:
            lift = 0.0045 * s if v in outer_set else 0.0055 * s
            v.co = hit + normal * lift
    obj = bpy.data.objects.new(f"{spec['id']}_Collar", bpy.data.meshes.new(f"{spec['id']}_Collar"))
    bpy.context.collection.objects.link(obj)
    band.to_mesh(obj.data)
    band.free()
    obj.data.materials.append(mat)

    # Chân cổ: dải đứng cao 1,6 cm theo viền cổ áo (bỏ khoảng hở phía trước)
    loop = sorted((co for co in neck if angle(co) >= open_a - 0.05),
                  key=lambda co: np.arctan2(co.x, co.y - cy) % (2 * pi))
    loop = [Vector(p) for p in zip(*[smooth_list([c[k] for c in loop], 2) for k in range(3)])]
    centre = Vector((0, cy, 0))
    ring0 = [co + Vector((co.x, co.y - cy, 0)).normalized() * 0.002 * s for co in loop]
    ring1 = [co + Vector((0, 0, 0.016 * s)) - Vector((co.x, co.y - cy, 0)).normalized() * 0.002 * s for co in loop]
    m = len(loop)
    stand = S.create_mesh_obj(f"{spec['id']}_CollarStand", [tuple(p) for p in ring0 + ring1],
                              [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)], mat)

    # Ba vòng điểm theo góc cho khăn quàng: chân cổ, đỉnh chân cổ, mép lá cổ
    outer_pts = [v.co.copy() for v in obj.data.vertices]
    rings = [[], [], []]
    for a in [open_a + (2 * pi - 2 * open_a) * i / 26 for i in range(27)]:
        d = Vector((sin(a), cos(a), 0))
        i0 = max(range(m), key=lambda i: Vector((loop[i].x, loop[i].y - cy, 0)).normalized().dot(d))
        rings[0].append(tuple(ring0[i0]))
        rings[1].append(tuple(ring1[i0]))
        far = max(outer_pts, key=lambda co: Vector((co.x, co.y - cy, 0)).dot(d) - abs(Vector((co.x, co.y - cy, 0)).cross(d).z) * 3)
        rings[2].append(tuple(far))
    del centre
    return [obj, stand], rings


def strip_along(name, tree, path, width, thick, mat):
    """Dải phẳng bám mặt áo theo đường `path` (nẹp áo, đuôi khăn)."""
    rings = []
    for i, point in enumerate(path):
        ahead = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        _, normal, _, _ = tree.find_nearest(point)
        w = width[i] if isinstance(width, (list, tuple)) else width
        side = ahead.cross(normal).normalized() * w * 0.5
        t = normal * thick * 0.5
        rings.append([tuple(point - side - t), tuple(point + side - t), tuple(point + side + t), tuple(point - side + t)])
    obj = T.ring_mesh(name, rings, mat)
    # nắp hai đầu
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    m = len(path) * 4
    bm.faces.new([bm.verts[i] for i in (3, 2, 1, 0)])
    bm.faces.new([bm.verts[m - 4 + i] for i in range(4)])
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def front_hits(tree, xs, zs, offset):
    out = []
    for x, z in zip(xs, zs):
        hit, normal = ray(tree, (x, 1.0, z), (0, -1, 0))
        if hit is not None:
            out.append(hit + normal * offset)
    return out


def build_shirt_front(spec, top_tree, pts, s, mat):
    """Nẹp áo, 4 cúc và phù hiệu trường trên ngực trái."""
    parts = []
    neck_z = pts["neck_01"][0].z
    pelvis_z = pts["pelvis"][0].z
    z_top, z_bot = neck_z - 0.045 * s, pelvis_z + 0.04 * s
    zs = [z_top + (z_bot - z_top) * t / 7 for t in range(8)]
    path = front_hits(top_tree, [0.0] * 8, zs, 0.0012 * s)
    if len(path) > 2:
        placket = strip_along(f"{spec['id']}_Placket", top_tree, path, 0.016 * s, 0.002 * s, mat)
        uv_to_color(placket, "shirt")
        parts.append(placket)
    for k in range(4):
        z = z_top - 0.01 * s + (z_bot + 0.03 * s - z_top) * k / 3
        hit, normal = ray(top_tree, (0.0, 1.0, z), (0, -1, 0))
        if hit is None:
            continue
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.0045 * s, depth=0.002 * s,
                                            location=hit + normal * 0.0018 * s)
        btn = bpy.context.object
        btn.rotation_mode = "QUATERNION"
        btn.rotation_quaternion = normal.to_track_quat("Z", "Y")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        btn.name = f"{spec['id']}_Button{k}"
        S.set_group(btn, {})
        uv_to_color(btn, "button")
        set_material(btn, mat)
        parts.append(btn)
    if not spec.get("badge", True):
        return parts
    # Phù hiệu trên ngực trái (nhân vật nhìn +Y: bên trái là -X)
    bz = neck_z - 0.085 * s
    nx, nz = 5, 3
    corners = []
    for j in range(nz):
        for i in range(nx):
            dx, dz = -0.022 + 0.044 * i / (nx - 1), -0.012 + 0.024 * j / (nz - 1)
            hit, normal = ray(top_tree, (-0.062 * s + dx * s, 1.0, bz + dz * s), (0, -1, 0))
            if hit is None:
                corners = []
                break
            corners.append(tuple(hit + normal * 0.0025 * s))
        if not corners:
            break
    if corners:
        quads = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i)
                 for j in range(nz - 1) for i in range(nx - 1)]
        badge = S.create_mesh_obj(f"{spec['id']}_Badge", corners, quads, mat)
        uv_to_color(badge, "badge")
        parts.append(badge)
    return parts


def cut_below(obj, z):
    """Cắt phẳng, bỏ phần lưới dưới độ cao z (gấu gọn, không răng cưa)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z),
                           plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def build_belt(spec, trees, pts, s, mat, z_mid):
    """Cạp quần sẫm màu quanh eo, bao lấy chỗ áo sơ vin vào quần."""
    pelvis = pts["pelvis"][0]
    n = 28
    rings = []
    for dz in (-0.013 * s, 0.0, 0.013 * s):
        ring = []
        for i in range(n):
            a = 2 * pi * i / n
            d = Vector((sin(a), cos(a), 0))
            origin = Vector((0, pelvis.y, z_mid + dz)) + d * 0.5
            best = None
            for tree in trees:
                hit, _ = ray(tree, origin, -d)
                if hit is not None and (best is None or (hit - origin).length < (best - origin).length):
                    best = hit
            if best is None:
                best = Vector((0, pelvis.y, z_mid + dz)) + d * 0.12 * s
            ring.append(tuple(best + d * 0.006 * s))
        rings.append(ring)
    obj = T.ring_mesh(f"{spec['id']}_Belt", rings, mat)
    uv_to_color(obj, "belt")
    return obj


def build_scarf(spec, top_tree, collar_rings, pts, s, mat):
    """Khăn quàng đỏ: vòng dưới lá cổ, lá khăn tam giác sau lưng, nút thắt và hai đuôi trước ngực."""
    parts = []
    neck_z = pts["neck_01"][0].z
    # Vòng khăn: nằm giữa chân cổ và lá cổ
    band = []
    for lo, hi, fold in zip(collar_rings[0], collar_rings[1], collar_rings[2]):
        lo, hi, fold = Vector(lo), Vector(hi), Vector(fold)
        mid = hi.lerp(fold, 0.45)
        band.append((tuple(lo.lerp(fold, 0.35) + Vector((0, 0, 0.004 * s))), tuple(mid + Vector((0, 0, 0.002 * s)))))
    verts = [p for pair in band for p in pair]
    faces = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(band) - 1)]
    ring = S.create_mesh_obj(f"{spec['id']}_ScarfBand", verts, faces, mat)
    parts.append(ring)
    # Lá khăn sau lưng
    back = []
    for x, dz in ((-0.11, -0.01), (0.0, -0.012), (0.11, -0.01), (0.0, -0.15)):
        hit, normal = ray(top_tree, (x * s, -1.0, neck_z + dz * s), (0, 1, 0))
        if hit is not None:
            back.append(tuple(hit + normal * 0.007 * s))
    if len(back) == 4:
        parts.append(S.create_mesh_obj(f"{spec['id']}_ScarfBack", back, [(0, 3, 1), (1, 3, 2)], mat))
    # Nút thắt
    kz = neck_z - 0.05 * s
    hit, normal = ray(top_tree, (0.0, 1.0, kz), (0, -1, 0))
    if hit is not None:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1.0, location=hit + normal * 0.012 * s)
        knot = bpy.context.object
        knot.scale = (0.017 * s, 0.012 * s, 0.016 * s)
        bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
        knot.name = f"{spec['id']}_ScarfKnot"
        set_material(knot, mat)
        S.smooth_shade(knot)
        parts.append(knot)
        for sx in (1, -1):
            xs = [sx * (0.010 + 0.034 * t / 5) * s for t in range(6)]
            zs = [kz - (0.010 + 0.12 * t / 5) * s for t in range(6)]
            path = front_hits(top_tree, xs, zs, 0.008 * s)
            if len(path) > 2:
                widths = [(0.034 - 0.010 * i / (len(path) - 1)) * s for i in range(len(path))]
                parts.append(strip_along(f"{spec['id']}_ScarfTail", top_tree, path, widths, 0.003 * s, mat))
    for p in parts:
        uv_to_color(p, "scarf")
    return parts


def build_sandals(spec, body, pts, s, mat):
    """Dép quai hậu: đế, hai quai mu bàn chân, quai hậu, bám theo hộp bao bàn chân của MPFB."""
    parts = []
    for side in ("L", "R"):
        sign = 1 if side == "L" else -1
        foot = [v.co for v in body.data.vertices if v.co.z < 0.075 * s and v.co.x * sign > 0.01]
        min_x, max_x = min(v.x for v in foot), max(v.x for v in foot)
        min_y, max_y = min(v.y for v in foot), max(v.y for v in foot)
        fx, fcy = (min_x + max_x) / 2, (min_y + max_y) / 2
        fw, fl = (max_x - min_x) / 2 + 0.005 * s, (max_y - min_y) / 2 + 0.008 * s
        sole_h = 0.014 * s
        sole = S.build_loft(f"{spec['id']}_Sole_{side}", [
            (0.0, fx, fcy, fw * 0.95, fl * 0.97),
            (sole_h * 0.5, fx, fcy, fw * 1.02, fl * 1.01),
            (sole_h, fx, fcy, fw * 0.98, fl * 0.99),
        ], mat, gap=0.0, segments=18, weights={f"foot.{side}": 1.0})
        uv_to_color(sole, "sole")
        parts.append(sole)

        def foot_section(y):
            """Nửa trên mặt cắt bàn chân tại y: rộng và cao bao nhiêu."""
            near = [v for v in foot if abs(v.y - y) < 0.012 * s]
            if not near:
                return fw, 0.03 * s
            return (max(v.x for v in near) - min(v.x for v in near)) / 2, max(v.z for v in near)

        for t in (0.62, 0.30):
            y = min_y + (max_y - min_y) * t
            half_w, top = foot_section(y)
            strap = S.build_loft(f"{spec['id']}_Strap_{side}", [
                (sole_h * 0.6, fx, y, half_w + 0.006 * s, 0.009 * s),
                ((sole_h + top) * 0.5, fx, y, half_w + 0.006 * s, 0.009 * s),
                (top + 0.004 * s, fx, y, half_w * 0.55, 0.009 * s),
            ], mat, gap=0.0, segments=14, weights={f"foot.{side}": 1.0})
            uv_to_color(strap, "strap")
            parts.append(strap)
        # Quai hậu: vòng sau gót, cao ngang mắt cá dưới
        heel_y = min_y + 0.03 * s
        half_w, _ = foot_section(heel_y)
        heel = S.build_loft(f"{spec['id']}_HeelStrap_{side}", [
            (0.032 * s, fx, heel_y, half_w + 0.007 * s, 0.03 * s + 0.007 * s),
            (0.046 * s, fx, heel_y, half_w + 0.007 * s, 0.03 * s + 0.007 * s),
        ], mat, gap=0.0, segments=16, weights={f"foot.{side}": 1.0})
        uv_to_color(heel, "strap")
        parts.append(heel)
    return parts


def build_skirt(spec, body, pts, s, mat):
    skirt = S.build_pleated_skirt(spec, body, pts, mat)
    uv_to_color(skirt, "navy")
    return skirt


# ---------------------------------------------------------------- dựng một học sinh

def recalc_outside(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()


def clean_mesh(obj, low_z):
    """Gộp đỉnh trùng, bỏ mặt suy biến, bỏ mảnh vụn ≤ 8 đỉnh dưới low_z (sót lại sau khi giảm lưới vải),
    giới hạn 4 xương mỗi đỉnh (glTF/WebGL)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges[:])
    seen, tiny = set(), []
    for v in bm.verts:
        if v in seen:
            continue
        stack, island = [v], []
        seen.add(v)
        while stack:
            x = stack.pop()
            island.append(x)
            for e in x.link_edges:
                o = e.other_vert(x)
                if o not in seen:
                    seen.add(o)
                    stack.append(o)
        if len(island) <= 8 and max(x.co.z for x in island) < low_z:
            tiny.extend(island)
    bmesh.ops.delete(bm, geom=tiny, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    S.activate(obj)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)


def tris(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


# ---------------------------------------------------------------- clip thêm

def _pose(*parts, **bones):
    """Gộp các tư thế {xương: (độ X, Y, Z)} thành dạng make_keyframe_clip cần ({xương: {"rot": ...}})."""
    out = {}
    for part in parts:
        out.update(part)
    out.update({k.replace("__", "."): v for k, v in bones.items()})
    return {bone: ({"rot": v} if isinstance(v, tuple) else v) for bone, v in out.items()}


def add_extra_clips(rig, pts, names):
    """Wave, Talk, Kick, Write, Point. Xương ".L" ở phía +X = tay/chân PHẢI của nhân vật (nhìn +Y).
    Trục quay của tay/chân: X dương đưa ra trước, Z dương (bên .R) hoặc Z âm (bên .L) dang ra ngoài."""
    if not names:
        return
    rig.animation_data.use_nla = False
    relax = {"upper_arm.L": (4, 0, -4), "upper_arm.R": (4, 0, 4), "forearm.L": (10, 0, 0), "forearm.R": (10, 0, 0)}

    if "Wave" in names:
        # Vẫy tay phải: cánh tay ngang vai, cẳng tay dựng đứng, lắc qua lại 3 lần (2 giây, chơi một lần)
        up = {"upper_arm.L": (0, 90, -80), "head": (-3, -6, 4), "chest": (0, -4, 0)}
        S.make_keyframe_clip(rig, "Wave", 48, {
            1: _pose(relax),
            8: _pose(relax, up, forearm__L=(80, 0, 0)),
            14: _pose(relax, up, forearm__L=(80, 0, 22)),
            20: _pose(relax, up, forearm__L=(80, 0, -22)),
            26: _pose(relax, up, forearm__L=(80, 0, 22)),
            32: _pose(relax, up, forearm__L=(80, 0, -22)),
            38: _pose(relax, up, forearm__L=(80, 0, 0)),
            48: _pose(relax),
        })

    if "Talk" in names:
        # Trò chuyện: hai tay khoa nhẹ trước ngực, gật đầu, nghiêng người (4 giây, lặp)
        S.make_keyframe_clip(rig, "Talk", 96, {
            1: _pose(relax, forearm__L=(32, 0, 0), forearm__R=(28, 0, 0)),
            20: _pose(relax, upper_arm__L=(22, 0, -10), forearm__L=(68, 0, 12), forearm__R=(30, 0, 0),
                      head=(-4, -8, 0), chest=(0, -5, 0)),
            40: _pose(relax, forearm__L=(36, 0, 0), forearm__R=(32, 0, 0), head=(6, 0, 0)),
            62: _pose(relax, upper_arm__R=(20, 0, 10), forearm__R=(62, 0, -12), forearm__L=(30, 0, 0),
                      head=(-2, 7, 2), chest=(0, 5, 0)),
            80: _pose(relax, upper_arm__L=(16, 0, -6), upper_arm__R=(16, 0, 6), forearm__L=(52, 0, 6),
                      forearm__R=(50, 0, -6), head=(4, 0, 0)),
            96: _pose(relax, forearm__L=(32, 0, 0), forearm__R=(28, 0, 0)),
        })

    if "Point" in names:
        # Thầy giáo chỉ bảng: quay đầu sang phải nhìn bảng, tay phải duỗi chỉ, rồi quay lại giảng (4 giây, lặp)
        point = {"upper_arm.L": (-12, 0, -72), "forearm.L": (12, 0, 0), "head": (0, -38, 0), "chest": (0, -12, 0),
                 "upper_arm.R": (14, 0, 6), "forearm.R": (55, 0, 0)}
        talk = {**relax, "forearm.L": (40, 0, 0), "forearm.R": (45, 0, 0)}
        S.make_keyframe_clip(rig, "Point", 96, {
            1: _pose(talk),
            14: _pose(point),
            40: _pose(point, head=(2, -34, 0)),
            54: _pose(talk, head=(0, -10, 0)),
            72: _pose(talk, forearm__L=(60, 0, 10), head=(3, 4, 0)),
            96: _pose(talk),
        })

    if "Kick" in names:
        # Đá cầu: nhấc chân phải ngang hông đỡ cầu ở khung 12, nhìn theo cầu bay đi rồi chờ (2 giây, lặp;
        # CampusLife cho hai bạn lệch nhau 1 giây và cho quả cầu bay giữa hai chân)
        ready = {"thigh.L": (8, 0, 0), "thigh.R": (8, 0, 0), "shin.L": (-14, 0, 0), "shin.R": (-14, 0, 0),
                 "upper_arm.L": (6, 0, -20), "upper_arm.R": (6, 0, 20), "forearm.L": (24, 0, 0), "forearm.R": (24, 0, 0),
                 "spine": (4, 0, 0)}
        S.make_keyframe_clip(rig, "Kick", 48, {
            1: _pose(ready, head=(8, 0, 0)),
            7: _pose(ready, thigh__L=(32, 38, -18), shin__L=(-58, 0, 0), head=(14, 0, 0)),
            12: _pose(ready, thigh__L=(58, 62, -30), shin__L=(-88, 0, 0), upper_arm__L=(6, 0, -34),
                      upper_arm__R=(6, 0, 36), head=(18, 0, 0)),
            18: _pose(ready, thigh__L=(24, 28, -12), shin__L=(-44, 0, 0), head=(-6, 0, 0)),
            26: _pose(ready, head=(-14, 0, 0)),
            38: _pose(ready, head=(-4, 0, 0)),
            48: _pose(ready, head=(8, 0, 0)),
        })

    if "Write" in names:
        # Ngồi viết bài: như Sit nhưng cúi đầu, tay phải di bút qua lại (2 giây, lặp)
        sit_drop = 0.456 - pts["pelvis"][0].z
        base = {"hips": {"loc": (0, sit_drop, -0.015)},
                "thigh.L": (85, 0, 0), "shin.L": (-85, 0, 0), "thigh.R": (85, 0, 0), "shin.R": (-85, 0, 0),
                "spine": (-12, 0, 0), "chest": (-6, 0, 0), "head": (16, 0, 0),
                "upper_arm.L": (66, 0, 10), "forearm.L": (34, 0, -14),
                "upper_arm.R": (70, 0, -16), "forearm.R": (26, 0, 18)}
        S.make_keyframe_clip(rig, "Write", 48, {
            1: _pose(base),
            12: _pose(base, forearm__L=(36, 0, -6), head=(18, 0, 3)),
            24: _pose(base, forearm__L=(33, 0, -20)),
            36: _pose(base, forearm__L=(36, 0, -8), head=(15, 0, -2)),
            48: _pose(base),
        })

    rig.animation_data.use_nla = True
    rig.animation_data.action = None


def build_brows(spec, body, eyes, mat):
    """Lông mày: dải cong mảnh bám mặt da, đặt theo con mắt cùng bên (đầu người lớn nhỏ hơn so với thân nên
    không tính theo chiều cao). Đầu trong dày, đuôi mảnh và hơi rủ."""
    skin_tree = T.body_bvh(body)
    brows = []
    for side in (1, -1):
        eye = [v.co for v in eyes.data.vertices if v.co.x * side > 0] if eyes else []
        if not eye:
            continue
        ex = (min(p.x for p in eye) + max(p.x for p in eye)) / 2
        ew = max(p.x for p in eye) - min(p.x for p in eye)
        eye_top = max(p.z for p in eye)
        hs = ew / 0.028  # tỉ lệ đầu so với mắt người lớn
        path = []
        n = 7
        for i in range(n):
            t = i / (n - 1)  # 0 = đầu trong (gần sống mũi), 1 = đuôi
            x = ex + side * ew * (-0.62 + 1.32 * t)
            z = eye_top + ew * (0.36 + 0.14 * sin(pi * min(1.0, t * 1.25)) - 0.10 * t)
            hit, normal = ray(skin_tree, (x, 1.0, z), (0, -1, 0))
            if hit is not None:
                path.append(hit + normal * 0.0011 * hs)
        if len(path) < 3:
            continue
        widths = [(0.0052 - 0.0026 * i / (len(path) - 1)) * hs for i in range(len(path))]
        brow = strip_along(f"{spec['id']}_Brow_{'L' if side > 0 else 'R'}", skin_tree, path, widths, 0.0012 * hs, mat)
        recalc_outside(brow)
        uv_to_color(brow, "brow")
        brows.append(brow)
    return brows


def build_student(spec, blend_dir):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S.ensure_local_textures()
    top_src = SUIT_M if spec["top"] == "m" else SUIT_F
    extra = {"top_suit": (MH / top_src, "Clothes"), "shoes": (MH / SHOES, "Clothes")}
    if spec["bottom"] != "pleated_skirt" and spec["top"] != "m":
        extra["bottom_suit"] = (MH / SUIT_M, "Clothes")  # quần dài nữ lấy quần của bộ nam (ống dài tới cổ chân)
    for k, style in enumerate(spec["hair"]):
        extra[f"hair{k}"] = (MH / HAIR[style], "Hair")
    missing = [str(p) for p, _ in extra.values() if not p.exists()]
    if missing:
        raise SystemExit(f"Thiếu đồ MakeHuman (CC0): {missing}")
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

    # Áo: phần trên của bộ đồ MakeHuman; quần: phần dưới (bộ nam hoặc bộ riêng)
    top, bottom = T.split_suit(mh["top_suit"], pelvis_z + 0.02 * s)
    if "bottom_suit" in mh:
        drop, bottom2 = T.split_suit(mh["bottom_suit"], pelvis_z + 0.02 * s)
        bpy.data.objects.remove(drop, do_unlink=True)
        bpy.data.objects.remove(bottom, do_unlink=True)
        bottom = bottom2
    top.name, bottom.name = f"{spec['id']}_Top", f"{spec['id']}_Bottom"
    bottom_src = SUIT_M if spec["top"] == "m" or "bottom_suit" in mh else SUIT_F

    # Áo sơ vin: cắt vạt áo ngang cạp quần, thắt lưng che đường cắt
    if spec["bottom"] == "pleated_skirt":
        bpy.data.objects.remove(bottom, do_unlink=True)
        bottom = None
        belt_z = pelvis_z + 0.03 * s
    else:
        belt_z = max(v.co.z for v in bottom.data.vertices) - 0.011 * s
        if spec["bottom"] == "shorts":
            cut_below(bottom, calf_z + (thigh_z - calf_z) * 0.45)
    cut_below(top, belt_z - 0.004 * s)

    shoes = mh["shoes"]
    if spec["shoes"] == "sneakers":
        T.trim_above(shoes, foot_z + 0.03 * s)
    else:
        bpy.data.objects.remove(shoes, do_unlink=True)
        shoes = None

    hairs = [mh[f"hair{k}"] for k in range(len(spec["hair"]))]
    for hair in hairs:
        T.lift_off(hair, body, 0.003 * s)

    # Vật liệu gộp
    atlas = build_body_atlas(spec, T.mh_diffuse(MH / top_src), T.mh_diffuse(MH / bottom_src))
    mat_body = image_material("MAT_Body", atlas, roughness=0.78)
    mat_hair = image_material("MAT_Hair", build_hair_atlas(spec), tint=spec.get("hair_tint", "#211A17"), alpha=True,
                              roughness=0.7)
    prefix = spec.get("prefix", "Student")
    has_bag = spec.get("backpack", True)
    has_scarf = spec["scarf"] != "none"

    top_tree = T.body_bvh(top)
    collar_parts, collar_rings = build_collar(spec, top, top_tree, pts, s, mat_body)
    for part in collar_parts:
        uv_to_color(part, "shirt")
    details = [*collar_parts, *build_shirt_front(spec, top_tree, pts, s, mat_body)]
    if bottom is not None:
        details.append(build_belt(spec, [top_tree, T.body_bvh(bottom)], pts, s, mat_body, belt_z))
    scarf_parts = build_scarf(spec, top_tree, collar_rings, pts, s, mat_body) if has_scarf else []
    skirt = build_skirt(spec, body, pts, s, mat_body) if spec["bottom"] == "pleated_skirt" else None
    if skirt is not None:
        waist = build_belt(spec, [top_tree, T.body_bvh(skirt)], pts, s, mat_body, belt_z)
        uv_to_color(waist, "navy")
        details.append(waist)
    sandals = build_sandals(spec, body, pts, s, mat_body) if spec["shoes"] == "sandals" else []

    brows = build_brows(spec, body, eyes, mat_body)

    bag = None
    if has_bag:
        mat_bag = image_material("MAT_Backpack", atlas, tint="#2D64A8", roughness=0.65)
        mat_trim_tmp = S.make_mat("TMP_BagTrim", "#808080")
        bag = T.build_backpack(top, pts, s, mat_bag, mat_trim_tmp)
        # hai món của ba lô: thân (ô trắng) và túi trước/quai (ô xám) -> một vật liệu nhân màu
        layer = single_uv(bag)
        bag_faces = {f.index for f in bag.data.polygons if bag.data.materials[f.material_index] == mat_bag}
        for poly in bag.data.polygons:
            uv = pal_uv("bag" if poly.index in bag_faces else "bag_trim")
            for li in poly.loop_indices:
                layer.data[li].uv = uv
        set_material(bag, mat_bag)
        bag.name = bag.data.name = f"{prefix}_Backpack"

    # Trọng số: đồ MakeHuman mang nhóm đỉnh MPFB như thân
    MPFB_OBJS = [body, top, *([bottom] if bottom else []), *([shoes] if shoes else []), *hairs]
    for obj in MPFB_OBJS:
        T.remap_weights(obj)
    if bottom:
        S.purge_arm_weights(bottom)
    custom = details + scarf_parts + sandals
    for part in custom:
        S.transfer_weights(body, part)
    for part in details + scarf_parts:
        S.purge_arm_weights(part, "chest")
    for part in sandals:
        S.purge_arm_weights(part, "foot.L" if "_L" in part.name else "foot.R")
    if skirt:
        S.assign_skirt_weights(skirt, pelvis_z)
    for b in brows:
        b.vertex_groups.clear()
        S.set_group(b, {"head": 1.0})
    if eyes:
        S.set_group(eyes, {"head": 1.0})

    # Cắt da bị áo, quần che (và bàn chân trong giày kín)
    if spec["bottom"] == "trousers":
        cut = foot_z + 0.045 * s
    elif spec["bottom"] == "shorts":
        cut = calf_z + (thigh_z - calf_z) * 0.42
    else:
        cut = thigh_z + 0.02 * s
    S.extract_visible_skin_only(body, pants_cutoff_z=cut, neck_min_z=neck_z - spec.get("neck_keep", 0.01) * s, arm_cut_dist=arm_cut,
                                shoulder_pts={"L": (sh_l, dir_l), "R": (sh_r, dir_r)}, torso_max_x=torso_max_x)
    if spec["shoes"] == "sneakers":
        drop_faces(body, lambda f: max(v.co.z for v in f.verts) < foot_z + 0.025 * s)
    decimate(body, 0.5)

    # Giảm tam giác cho web (vải MakeHuman nhiều đỉnh hơn mức cần ở khoảng cách sân trường)
    decimate(top, 0.55)
    if bottom:
        decimate(bottom, 0.6)
    if shoes:
        decimate(shoes, 0.45)

    # UV vào atlas
    uv_to_region(body, "skin")
    if eyes:
        uv_to_region(eyes, "eyes")
    uv_to_region(top, "top")
    if bottom:
        uv_to_region(bottom, "bottom")
    if shoes:
        uv_to_region(shoes, "shoes")
    for k, hair in enumerate(hairs):
        uv_hair(hair, k, len(hairs))
        set_material(hair, mat_hair)
        hair.name = hair.data.name = f"{prefix}_Hair_{k}"

    body_parts = [body, *([eyes] if eyes else []), *brows, top, *([bottom] if bottom else []),
                  *([shoes] if shoes else []), *details, *sandals, *([skirt] if skirt else [])]
    # Các khối kín dựng thêm (cúc, nút khăn, đuôi khăn, nẹp, dép): pháp tuyến quay ra ngoài
    for p in [*details, *scarf_parts, *sandals]:
        if not p.name.startswith(f"{spec['id']}_Collar"):
            recalc_outside(p)
    scarf_obj = None
    if spec["scarf"] == "always":
        body_parts += scarf_parts
    elif scarf_parts:
        scarf_obj = T.join_parts(f"{prefix}_Scarf", scarf_parts)
        set_material(scarf_obj, mat_body)
    for p in body_parts:
        single_uv(p)
        set_material(p, mat_body)
    joined = T.join_parts(f"{prefix}_Body", body_parts)
    set_material(joined, mat_body)
    clean_mesh(joined, neck_z - 0.3 * s)
    if scarf_obj:
        clean_mesh(scarf_obj, -1.0)
    S.smooth_shade(joined)

    rig = S.create_student_rig(spec["id"], pts)
    meshes = [joined, *([bag] if bag else []), *hairs, *([scarf_obj] if scarf_obj else [])]
    for m in meshes:
        m.parent = rig
        mod = m.modifiers.new("Armature", "ARMATURE")
        mod.object = rig
    keep = {rig, *meshes}
    for stray in list(bpy.data.objects):
        if stray not in keep:
            bpy.data.objects.remove(stray, do_unlink=True)
    S.build_student_animations(rig, joined, spec, pts)
    add_extra_clips(rig, pts, spec.get("extra_clips", ("Wave", "Talk", "Kick", "Write")))
    for track in list(rig.animation_data.nla_tracks):
        if track.name in spec.get("drop_clips", ()):
            rig.animation_data.nla_tracks.remove(track)

    out = WEB_MODELS / f"{spec['id']}.glb"
    rig.animation_data.action = None
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True, export_animations=True,
                              export_skins=True, export_animation_mode="NLA_TRACKS", export_anim_slide_to_zero=True)
    counts = {m.name: tris(m) for m in meshes}
    print(f"[OK] {out.name}: {counts} -> {out.stat().st_size // 1024} KB")
    rig.animation_data.use_nla = False  # .blend để QA ở tư thế nghỉ (không cộng dồn các clip NLA)
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.rotation_quaternion = (1, 0, 0, 0)
    blend_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_dir / f"{spec['id']}.blend"))
    return out


def render_preview(glbs, name="students_vinh_trung", spacing=0.75, ruler=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    for index, glb in enumerate(glbs):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(glb))
        for obj in set(bpy.data.objects) - before:
            if "_Hair_1" in obj.name or "_Scarf" in obj.name:
                obj.hide_render = True
            if obj.parent is None:
                obj.location.x += (index - (len(glbs) - 1) / 2) * spacing
    bpy.ops.mesh.primitive_plane_add(size=8)
    bpy.context.object.data.materials.append(S.make_mat("Floor", "#D9D4C7", roughness=0.9))
    if ruler:  # cột đỏ cao 1,60 m làm thước so chiều cao
        bpy.ops.mesh.primitive_cube_add(size=1, location=(1.75, 0, 0.8))
        bar = bpy.context.object
        bar.scale = (0.02, 0.02, 1.6)
        bar.data.materials.append(S.make_mat("Ruler160", "#C0392B"))
    bpy.ops.object.camera_add(location=(0.0, 4.2, 0.95), rotation=(1.53, 0, pi))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 45
    for loc, energy in (((2, 3, 5), 3.5), ((-3, -2, 4), 1.2)):
        bpy.ops.object.light_add(type="SUN", location=loc)
        bpy.context.object.data.energy = energy
        bpy.context.object.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("World")
    world.color = (0.75, 0.82, 0.9)
    scene.world = world
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            pass
    scene.render.resolution_x, scene.render.resolution_y = 1500, 1000
    scene.view_settings.view_transform = "Standard"
    REVIEW_DIR.mkdir(exist_ok=True)
    for view, angle in (("front", 0.0), ("back", pi)):
        for obj in bpy.data.objects:
            if obj.type == "ARMATURE":
                obj.rotation_mode = "XYZ"
                obj.rotation_euler = (0, 0, angle)
        scene.render.filepath = str(REVIEW_DIR / f"{name}_{view}.png")
        bpy.ops.render.render(write_still=True)
    print(f"[OK] preview -> {REVIEW_DIR}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--only")
    parser.add_argument("--blend-dir", default=str(S.CACHE_DIR / "students_blend"))
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    specs = [sp for sp in STUDENT_SPECS if not args.only or sp["id"] == args.only]
    glbs = [build_student(sp, Path(args.blend_dir)) for sp in specs]
    if args.preview:
        render_preview(glbs)


if __name__ == "__main__":
    main()
