"""Dựng Cảng Vạn Gia (đảo Vĩnh Thực) theo định hướng quy hoạch đến 2030, tỷ lệ 1 đơn vị = 1 m.

Chạy:  Blender --background --python build_cang_van_gia.py
Kết quả (cùng thư mục): cang_van_gia.blend, cang_van_gia.glb (tĩnh), cang_van_gia_dong.glb (vật thể động), preview_*.png

Hệ tọa độ: gốc ở điểm bến Vạn Gia trên OpenStreetMap (21,392989 B, 107,945384 Đ), trục X hướng Đông,
trục Y hướng Bắc (ra biển), Z là cao độ so với mực nước. Xem docs/cang-van-gia/NGHIEN_CUU_CANG_VAN_GIA.md.

Căn cứ:
- Vị trí, đường bờ, đường trục: OpenStreetMap và ảnh vệ tinh (hiện trạng). Đồi: Copernicus DEM 30 m của dự án.
- Chức năng: QĐ 1061/QĐ-BXD (29/6/2026) — bến Vạn Ninh, Vạn Gia có bến tổng hợp, hành khách, bến cho phương tiện
  thủy nội địa, tiếp nhận tàu đến 20.000 tấn; vùng nước Mũi Chùa – Vạn Gia neo chờ, chuyển tải; luồng Vạn Gia.
- Bản đồ quy hoạch giao thông xã: Bến cảng Vạn Gia ở chỗ đường trục Bắc–Nam chạm bờ, Khu neo đậu tàu Vạn Gia phía Tây.
- QĐ 228 (D1): đường khu vực cảng Vạn Gia rộng 20,5–25 m. Bến thủy nội địa 2026: bến nghiêng cho phà một lưỡi.
Kích thước cầu cảng, kho, nhà ga là ƯỚC LƯỢNG theo cỡ tàu, không có bản vẽ thiết kế.
"""
import math
import os
import random
import struct

import bpy
from mathutils import Matrix, Vector

OUT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(OUT, "..", "..", ".."))
random.seed(11)
QUAY = 3.5  # Cao độ mặt bến so với mực nước (m)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- Vật liệu ----------
_materials = {}


def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def mat(name, color, roughness=0.8, emission=0.0, metallic=0.0):
    # Tiền tố MAT_: bản web gộp mesh theo vật liệu, code nhận biết các phần qua tên vật liệu.
    name = f"MAT_{name}"
    if name in _materials:
        return _materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = principled(m)
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    _materials[name] = m
    return m


def rgb(hex_code):
    hex_code = hex_code.lstrip("#")
    return tuple(((int(hex_code[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


M = lambda name, code, **kw: mat(name, rgb(code), **kw)
STONE = M("Da_ke", "#7C7568", roughness=0.95)
CONCRETE = M("Be_tong", "#C4BFB2", roughness=0.9)
CONCRETE_DARK = M("Be_tong_cu", "#8F8A7C", roughness=0.95)
PAVING = M("Gach_lat", "#D9C9A8", roughness=0.9)
ROAD = M("Mat_duong", "#5E5E5C", roughness=0.95)
WHITE = M("Son_trang", "#F2F0E8")
CREAM = M("Tuong_kem", "#EFE3BF")
YELLOW_WALL = M("Tuong_vang", "#E9C24F")
PINK_BAND = M("Mang_hong", "#D9705F")
ROOF_RED = M("Mai_ngoi_do", "#C24A2E", roughness=0.7)
ROOF_GREEN = M("Mai_ton_xanh", "#2F7F6B", roughness=0.6)
ROOF_STEEL = M("Mai_ton_kho", "#8FA6B8", roughness=0.5)
ROOF_DARK = M("Mai_bat", "#2B3A4A", roughness=0.8)
GLASS = M("Kinh", "#27405C", roughness=0.2)
GRASS = M("Co_doi", "#4E8A3C", roughness=1.0)
SEABED = M("Day_bien", "#6F8F7E", roughness=1.0)  # Web: không cản đường, không làm mặt đất
LEAF = M("La_cay", "#2E6B2C", roughness=1.0)
LEAF_LIGHT = M("La_cay_nhat", "#4C8F3A", roughness=1.0)
TRUNK = M("Than_cay", "#5E4630", roughness=1.0)
SEA = M("Nuoc_bien", "#2E7F86", roughness=0.12)  # Web: không cản đường, không có mặt đất để đứng
BENCH_STONE = M("Ghe_da", "#D8D2C2", roughness=0.9)
BOLLARD = M("Coc_neo", "#2F3236", roughness=0.6)
LAMP_GLOW = M("Den_sang", "#FFF1B8", roughness=0.4, emission=1.5)
ROAD_LINE = M("Vach_son", "#F4F1E6", roughness=0.8)
YELLOW_LINE = M("Vach_vang", "#F2C230", roughness=0.8)
WOOD = M("Go", "#8A5A35", roughness=0.85)
FLAG_RED = M("Co_do", "#DA251D", roughness=0.8)
FLAG_STAR = M("Sao_vang", "#FFDE00", roughness=0.8)
BOAT_BLUE = M("Thuyen_xanh", "#2443B8", roughness=0.5)
BOAT_RED = M("Thuyen_do", "#C5322A", roughness=0.5)
BOAT_YELLOW = M("Thuyen_vang", "#F0B81E", roughness=0.5)
BOAT_WHITE = M("Thuyen_trang", "#F5F5F0", roughness=0.4)
BOAT_GREEN = M("Thuyen_xanh_la", "#2E7D5B", roughness=0.6)
ENGINE = M("May_thuyen", "#3A3F47", roughness=0.5)
ORANGE = M("Ao_phao", "#F26A1B")
BUOY_RED = M("Phao_do", "#D7261E", roughness=0.5)
BUOY_GREEN = M("Phao_xanh", "#1E9A4B", roughness=0.5)
BLACK = M("Lop_xe", "#1B1B1B", roughness=0.9)
SIGN_BLUE = M("Bien_xanh", "#1F5FBF", roughness=0.6)
SIGN_TEAL = M("Bien_P", "#27A3A0", roughness=0.6)
STEEL = M("Thep", "#B8BCC2", roughness=0.4, metallic=0.3)
CRANE_YELLOW = M("Cau_vang", "#F2B705", roughness=0.5)
CRANE_RED = M("Cau_do", "#C8352B", roughness=0.5)
HULL_RED = M("Vo_tau_do", "#8E2A22", roughness=0.6)
HULL_NAVY = M("Vo_tau_xanh", "#1D3557", roughness=0.6)
HULL_GREEN = M("Vo_tau_luc", "#2F5D50", roughness=0.6)
DECK_GREEN = M("Boong_tau", "#5B7F5A", roughness=0.7)
VAN_WHITE = M("Xe_trang", "#F4F4F2", roughness=0.4)
BUS_GREEN = M("Xe_dien", "#3BAA6A", roughness=0.4)
SOLAR = M("Pin_mat_troi", "#1E2B4A", roughness=0.25)
CONTAINER_COLORS = [M(f"Container_{i}", c, roughness=0.7) for i, c in
                    enumerate(("#B5462F", "#2D6FA3", "#3C8D5A", "#D9A532", "#8C8F94", "#E6E2D8"))]
SAND = M("Cat_vat_lieu", "#C9AE7A", roughness=1.0)
GRAVEL = M("Da_vat_lieu", "#8E8C86", roughness=1.0)

# ---------- Hình học cơ bản ----------


def box(name, x0, x1, y0, y1, z0, z1, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    obj.data.materials.append(material)
    return obj


def cyl(name, x, y, z0, z1, radius, material, vertices=12, radius_top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius if radius_top is None else radius_top,
                                    depth=z1 - z0, location=(x, y, (z0 + z1) / 2))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    return obj


def seg_box(name, p, q, width, z0, z1, material):
    """Hộp chạy dọc đoạn thẳng p→q (mặt bằng), rộng `width`."""
    (ax, ay), (bx, by) = p, q
    length = math.hypot(bx - ax, by - ay)
    obj = box(name, -length / 2, length / 2, -width / 2, width / 2, z0, z1, material)
    obj.rotation_euler = (0, 0, math.atan2(by - ay, bx - ax))
    obj.location = ((ax + bx) / 2, (ay + by) / 2, (z0 + z1) / 2)
    return obj


def strut(name, x, y, z, heading, pitch, length, width, material):
    """Thanh thẳng từ điểm gốc (x, y, z), hướng `heading` (độ, ngược kim đồng hồ từ trục Đông), nghiêng lên `pitch` độ."""
    h, p = math.radians(heading), math.radians(pitch)
    obj = box(name, -length / 2, length / 2, -width / 2, width / 2, -width / 2, width / 2, material)
    obj.rotation_euler = (0, -p, h)
    obj.location = (x + math.cos(p) * math.cos(h) * length / 2, y + math.cos(p) * math.sin(h) * length / 2, z + math.sin(p) * length / 2)
    return obj


def hip_roof(name, x0, x1, y0, y1, z, height, material, overhang=0.5):
    """Mái dốc bốn phía: bốn góc chân mái và đường nóc chạy theo cạnh dài."""
    x0, x1, y0, y1 = x0 - overhang, x1 + overhang, y0 - overhang, y1 + overhang
    xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    if x1 - x0 >= y1 - y0:
        half = (y1 - y0) / 2
        r0, r1 = (x0 + half, ym, z + height), (x1 - half, ym, z + height)
    else:
        half = (x1 - x0) / 2
        r0, r1 = (xm, y0 + half, z + height), (xm, y1 - half, z + height)
    verts = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), r0, r1]
    if x1 - x0 >= y1 - y0:
        faces = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)]
    else:
        faces = [(1, 2, 5, 4), (3, 0, 4, 5), (0, 1, 4), (2, 3, 5), (3, 2, 1, 0)]
    return mesh_obj(name, verts, faces, material)


def gable_roof(name, x0, x1, y0, y1, z, height, material, overhang=0.6):
    """Mái hai dốc, đỉnh chạy theo trục X."""
    x0, x1, y0, y1 = x0 - overhang, x1 + overhang, y0 - overhang, y1 + overhang
    ym = (y0 + y1) / 2
    verts = [(x0, y0, z), (x1, y0, z), (x1, ym, z + height), (x0, ym, z + height), (x1, y1, z), (x0, y1, z)]
    faces = [(0, 1, 2, 3), (3, 2, 4, 5), (0, 3, 5), (1, 4, 2), (0, 5, 4, 1)]
    return mesh_obj(name, verts, faces, material)


def mesh_obj(name, verts, faces, material, materials=None, face_mats=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    for m in (materials or [material]):
        obj.data.materials.append(m)
    if face_mats:
        for polygon, index in zip(mesh.polygons, face_mats):
            polygon.material_index = index
    return obj


def fix_normals(obj):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return obj


def join(name, objects):
    objects = [o for o in objects if o]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(objects) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    return obj


def turn(obj, cx, cy, degrees):
    """Xoay lưới của vật thể quanh điểm (cx, cy) trong mặt bằng; vật thể phải có location = 0."""
    obj.data.transform(Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(math.radians(degrees), 4, "Z") @ Matrix.Translation((-cx, -cy, 0)))
    obj.data.update()
    return obj


def apply_location(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


FONT = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/Arial Bold.ttf")


def sign_text(name, body, x, y, z, size, material, facing="north", align="CENTER", flat=False):
    """Chữ nổi. facing: hướng người đọc đứng (north = đọc từ phía biển, south = đọc từ phía đất liền)."""
    bpy.ops.object.text_add(location=(x, y, z))
    text = bpy.context.object
    text.name = name
    text.data.body = body
    text.data.size = size
    text.data.extrude = 0.0 if flat else 0.02
    text.data.resolution_u = 2
    text.data.align_x = align
    text.data.align_y = "CENTER" if flat else "BOTTOM_BASELINE"
    text.data.font = FONT
    rz = {"north": math.pi, "south": 0.0, "east": math.pi / 2, "west": -math.pi / 2}[facing]
    text.rotation_euler = (0 if flat else math.pi / 2, 0, rz)
    text.data.materials.append(material)
    bpy.ops.object.convert(target="MESH")
    return text


# ---------- Hình học mặt bằng ----------


def inside(poly, x, y):
    result = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            result = not result
        j = i
    return result


def seg_distance(px, py, a, b):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy), t


def poly_distance(poly, x, y, closed=True):
    pairs = list(zip(poly, poly[1:] + poly[:1])) if closed else list(zip(poly, poly[1:]))
    return min(seg_distance(x, y, a, b)[0] for a, b in pairs)


def resample(points, step):
    out = [points[0]]
    for a, b in zip(points, points[1:]):
        length = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(length / step))
        for i in range(1, n + 1):
            out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out


def sweep(name, points, profile, z_of, material, closed_ends=True):
    """Kéo mặt cắt `profile` [(độ lệch ngang, cao độ tương đối)] theo đường `points`; z_of(i) là cao độ tim tại điểm i."""
    verts, faces = [], []
    n = len(profile)
    for i, (x, y) in enumerate(points):
        a = points[max(i - 1, 0)]
        b = points[min(i + 1, len(points) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = math.hypot(dx, dy) or 1
        nx, ny = -dy / length, dx / length  # pháp tuyến bên trái
        for off, dz in profile:
            verts.append((x + nx * off, y + ny * off, z_of(i) + dz))
    for i in range(len(points) - 1):
        for k in range(n - 1):
            a = i * n + k
            faces.append((a, a + n, a + n + 1, a + 1))
    if closed_ends and n > 2:
        faces.append(tuple(range(n - 1, -1, -1)))
        last = (len(points) - 1) * n
        faces.append(tuple(range(last, last + n)))
    return mesh_obj(name, verts, faces, material)


def prism(name, poly, z0, z1, top, side):
    """Khối lăng trụ từ đa giác mặt bằng (mặt trên `top`, thành bên `side`)."""
    n = len(poly)
    verts = [(x, y, z1) for x, y in poly] + [(x, y, z0) for x, y in poly]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    mats = [0, 1]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
        mats.append(1)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    if area < 0:  # đa giác thuận chiều kim đồng hồ: lật pháp tuyến
        faces = [tuple(reversed(f)) for f in faces]
    obj = mesh_obj(name, verts, faces, None, materials=[top, side], face_mats=mats)
    return obj


# ---------- Địa hình thật (Copernicus DEM của dự án) ----------
LAT0, LON0 = 21.392989, 107.945384
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110574
_meta_path = os.path.join(ROOT, "client", "public", "terrain", "vinh-thuc.json")
_dem_path = os.path.join(ROOT, "client", "public", "terrain", "vinh-thuc.f32")
import json
DEM_META = json.load(open(_meta_path))
DEM_W, DEM_H = DEM_META["width"], DEM_META["height"]
DEM = open(_dem_path, "rb").read()


def dem_at(x, y):
    lat = LAT0 + y / KY
    lon = LON0 + x / KX
    fx = (lon - DEM_META["west"]) / (DEM_META["east"] - DEM_META["west"]) * (DEM_W - 1)
    fy = (DEM_META["north"] - lat) / (DEM_META["north"] - DEM_META["south"]) * (DEM_H - 1)
    c0, r0 = int(fx), int(fy)
    tx, ty = fx - c0, fy - r0
    def v(c, r):
        return struct.unpack_from("<f", DEM, 4 * (r * DEM_W + c))[0]
    top = v(c0, r0) * (1 - tx) + v(c0 + 1, r0) * tx
    bottom = v(c0, r0 + 1) * (1 - tx) + v(c0 + 1, r0 + 1) * tx
    return top * (1 - ty) + bottom * ty


# ---------- Mặt bằng quy hoạch (tọa độ m, gốc ở điểm bến OSM) ----------
# Đường bờ sau khi xây cảng: bờ tự nhiên theo OSM ở hai đầu, các khu bến lấn biển ở giữa.
LAND = [(-780, -80), (-620, -82), (-556, -84), (-556, -72), (-470, -72), (-470, -40), (-112, -40), (-112, -70),
        (-66, -70), (-62, -32), (-36, -15), (-5, -5), (0, 2), (44, 2), (60, -8), (140, -12), (340, -6), (420, -4),
        (420, -460), (-780, -460)]
# Khu bến tổng hợp: lấn biển 30–45 m trước bãi hàng hiện có, mép bến thẳng dài 358 m (y = -40).
P_CARGO = [(-470, -40), (-112, -40), (-112, -150), (-160, -190), (-260, -190), (-340, -150), (-470, -120)]
# Khu bến phà (bến thủy nội địa) và bãi chờ xe, trong vụng giữa bến tổng hợp và mũi đất.
P_FERRY = [(-112, -70), (-66, -70), (-60, -100), (-70, -150), (-112, -150)]
# Mũi đất bến hành khách: san nền ở cao độ bến, đồi phía sau giữ nguyên.
P_TERMINAL = [(-66, -70), (-62, -32), (-36, -15), (-5, -5), (0, 2), (44, 2), (60, -8), (140, -12), (140, -45),
              (60, -62), (-20, -65), (-60, -100)]
# Đường ven bờ phía Đông (đường dọc bờ Bắc ra mũi Đông theo quy hoạch).
P_EAST = [(140, -12), (340, -6), (420, -4), (420, -34), (340, -32), (140, -45)]
# Cầu cá của khu neo đậu tàu cá.
P_FISH = [(-556, -72), (-470, -72), (-470, -100), (-556, -96)]
PLATFORMS = [P_CARGO, P_FERRY, P_TERMINAL, P_EAST, P_FISH]

# Đường khu cảng rộng 24 m (QĐ 228: 20,5–25 m) theo đường trục OSM về trung tâm xã.
ROAD_MAIN = [(-90, -145), (-95, -195), (-98, -250), (-90, -300), (-82, -350), (-79, -455)]
ROAD_MAIN_S = resample(ROAD_MAIN, 5)


def _smooth_profile():
    raw = [dem_at(x, y) for x, y in ROAD_MAIN_S]
    out = []
    for i in range(len(raw)):
        window = raw[max(0, i - 6): i + 7]
        s = i * 5
        out.append(QUAY + max(0.0, sum(window) / len(window) - QUAY) * min(1.0, s / 45))
    return out


ROAD_MAIN_Z = _smooth_profile()


def road_main_z(x, y):
    best, best_i = 1e9, 0
    for i, (px, py) in enumerate(ROAD_MAIN_S):
        d = (px - x) ** 2 + (py - y) ** 2
        if d < best:
            best, best_i = d, i
    return math.sqrt(best), ROAD_MAIN_Z[best_i]


COAST = LAND[:-2]  # đường bờ (bỏ hai góc khép kín phía Nam)


def ground(x, y):
    """Cao độ mặt đất tự nhiên/san nền tại (x, y) — dùng cho lưới địa hình, cây và nhà ngoài khu bến."""
    if not inside(LAND, x, y):
        return -2.5
    for poly in PLATFORMS:
        if inside(poly, x, y):
            # Lưới địa hình nằm khuất dưới mặt bến; sát mép nước thì hạ xuống đáy để tam giác không chìa ra khỏi kè.
            return -3.0 if poly_distance(COAST, x, y, closed=False) < 10 else QUAY - 0.4
    h = max(dem_at(x, y), 1.0)
    d_plat = min(poly_distance(p, x, y) for p in PLATFORMS)
    if d_plat < 30:
        h = max(h, QUAY - 0.4 - max(0.0, d_plat - 4) * 0.12)
    d_road, z_road = road_main_z(x, y)
    if d_road < 15:
        h = z_road - 0.3
    elif d_road < 32:
        t = (d_road - 15) / 17
        h = (z_road - 0.3) * (1 - t) + h * t
    return h


def on_platform(x, y, margin=0.0):
    return any(inside(p, x, y) for p in PLATFORMS) or (margin and min(poly_distance(p, x, y) for p in PLATFORMS) < margin)


# ---------- Biển, đáy biển, địa hình ----------
bpy.ops.mesh.primitive_plane_add(size=1, location=(-150, 450, 0))
sea = bpy.context.object
sea.name = "Mat_bien"
sea.scale = (2600, 1900, 1)
sea.data.materials.append(SEA)

STEP = 8
XS = list(range(-780, 421, STEP))
YS = list(range(-456, 49, STEP))
land_verts, land_faces = [], []
for y in YS:
    for x in XS:
        land_verts.append((x, y, ground(x, y)))
for j in range(len(YS) - 1):
    for i in range(len(XS) - 1):
        a = j * len(XS) + i
        quad = (a, a + 1, a + 1 + len(XS), a + len(XS))
        land_faces.append(quad)
terrain = mesh_obj("Dia_hinh", land_verts, land_faces, None, materials=[GRASS, SEABED])
for polygon in terrain.data.polygons:
    zs = [land_verts[v][2] for v in polygon.vertices]
    polygon.material_index = 1 if max(zs) < 0.2 else 0
    polygon.use_smooth = True

# Các khu bến: lăng trụ bê tông, thành kè đá xuống đáy biển
prism("Nen_ben_tong_hop", P_CARGO, -6, QUAY, CONCRETE, STONE)
prism("Nen_ben_pha", P_FERRY, -5, QUAY, CONCRETE, STONE)
prism("Nen_ben_hanh_khach", P_TERMINAL, -5, QUAY, CONCRETE, STONE)
prism("Nen_duong_ven_bo", P_EAST, -4, QUAY, CONCRETE, STONE)
prism("Nen_cau_ca", P_FISH, -4, QUAY, CONCRETE, STONE)

# ---------- Đường ----------
flat = lambda z: (lambda i: z)


def road(name, points, width, z_of=None, step=6, lines=True, sidewalk=0.0, median=0.0, lift=0.03):
    pts = resample(points, step)
    z_of = z_of or flat(QUAY + lift)
    parts = [sweep(name + "_mat", pts, [(-width / 2, 0), (width / 2, 0)], z_of, ROAD, closed_ends=False)]
    if sidewalk:
        for side in (-1, 1):
            a, b = sorted((side * width / 2, side * (width / 2 + sidewalk)))
            parts.append(fix_normals(sweep(name + "_he", pts, [(a, 0.15), (b, 0.15), (b, -0.6), (a, -0.6)], z_of, PAVING)))
    if median:
        parts.append(fix_normals(sweep(name + "_dai", pts, [(-median / 2, 0.2), (median / 2, 0.2), (median / 2, -0.3), (-median / 2, -0.3)], z_of, GRASS)))
    if lines:
        offsets = [0.0] if not median else [-(median / 2 + (width / 2 - median / 2) / 2), median / 2 + (width / 2 - median / 2) / 2]
        dashes = []
        for k in range(0, len(pts) - 1, 2):
            for off in offsets:
                p, q = pts[k], pts[k + 1]
                dx, dy = q[0] - p[0], q[1] - p[1]
                length = math.hypot(dx, dy) or 1
                nx, ny = -dy / length * off, dx / length * off
                dashes.append(seg_box("dash", (p[0] + nx, p[1] + ny), (p[0] + nx + dx * 0.5, p[1] + ny + dy * 0.5), 0.15,
                                      z_of(k) + 0.01, z_of(k) + 0.03, ROAD_LINE))
        parts.append(join(name + "_vach", dashes))
    return parts


road_parts = []
# Đường khu cảng 24 m: 2 làn xe mỗi chiều (2 × 7,5 m), dải phân cách 2 m, vỉa hè 3,5 m mỗi bên.
road_parts += road("Duong_khu_cang", ROAD_MAIN, 17, z_of=lambda i: ROAD_MAIN_Z[min(i, len(ROAD_MAIN_Z) - 1)] + 0.02,
                   step=5, sidewalk=3.5, median=2)
# Đường trong cảng (trên mặt bến)
R_PLAT = [(420, -18), (340, -24), (140, -37), (60, -53), (-20, -56), (-58, -78), (-74, -115), (-90, -145)]
road_parts += road("Duong_ven_bo", R_PLAT, 12)
CARGO_ROAD = [(-88, -140), (-330, -140), (-440, -112)]
road_parts += road("Duong_noi_bo_cang", CARGO_ROAD, 10, lift=0.036)
road_parts += road("Duong_sau_bai", [(-118, -76), (-462, -76)], 10, lift=0.042)
road_parts += road("Duong_cau_ca", [(-470, -78), (-552, -78)], 6, lines=False, lift=0.048)
join("Duong", road_parts)

# Cây trên dải phân cách đường khu cảng
median_trees = []


def tree(x, y, size=1.0, pine=False, base=None):
    z = ground(x, y) if base is None else base
    parts = [cyl("trunk", x, y, z - 0.5, z + 2.6 * size, 0.22 * size, TRUNK, vertices=6)]
    if pine:
        for radius, zz in ((2.2, 2.0), (1.5, 3.8)):
            parts.append(cyl("leaf", x, y, z + zz * size, z + (zz + 2.6) * size, radius * size, LEAF, vertices=7, radius_top=0.05))
    else:
        for dx, dy, dz, r in ((0, 0, 4.0, 2.5), (1.1, 0.6, 3.4, 1.8)):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r * size, location=(x + dx * size, y + dy * size, z + dz * size))
            leaf = bpy.context.object
            leaf.data.materials.append(LEAF_LIGHT if random.random() < 0.4 else LEAF)
            parts.append(leaf)
    return parts


for i in range(4, len(ROAD_MAIN_S) - 1, 3):
    x, y = ROAD_MAIN_S[i]
    median_trees += tree(x, y, size=0.8, base=ROAD_MAIN_Z[i] + 0.2)

# ---------- Đồ dùng chung ----------


def railing_path(name, points, z, height=1.05, post_gap=2.0, material=WHITE):
    parts = []
    for index, (a, b) in enumerate(zip(points, points[1:])):
        length = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(length / post_gap))
        for i in range(0 if index == 0 else 1, n + 1):  # cột ở điểm nối đã dựng ở đoạn trước
            t = i / n
            parts.append(cyl("post", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z, z + height, 0.06, material, vertices=6))
        for level in (0.5, 0.97):
            parts.append(seg_box("rail", a, b, 0.08, z + height * level - 0.04, z + height * level + 0.04, material))
    return join(name, parts)


def lamp_posts(name, points, height=8.0):
    poles, lamps = [], []
    for x, y in points:
        z = ground(x, y) if not on_platform(x, y) else QUAY
        poles.append(cyl("pole", x, y, z, z + height, 0.09, STEEL, vertices=8))
        lamps.append(box("lamp", x - 0.3, x + 0.3, y - 0.3, y + 0.3, z + height - 0.15, z + height + 0.05, LAMP_GLOW))
    return join(name + "_cot", poles), join(name + "_bong", lamps)


def car(x, y, heading, color, length=4.4, width=1.8, z=QUAY):
    parts = [box("body", -length / 2, length / 2, -width / 2, width / 2, z + 0.35, z + 1.0, color),
             box("cabin", -length * 0.25, length * 0.2, -width / 2 + 0.1, width / 2 - 0.1, z + 1.0, z + 1.5, GLASS),
             box("wheels_f", length * 0.25, length * 0.4, -width / 2 - 0.02, width / 2 + 0.02, z, z + 0.6, BLACK),
             box("wheels_r", -length * 0.4, -length * 0.25, -width / 2 - 0.02, width / 2 + 0.02, z, z + 0.6, BLACK)]
    obj = join("Xe", parts)
    turn(obj, 0, 0, heading)
    obj.data.transform(Matrix.Translation((x, y, 0)))
    return obj


def truck(x, y, heading, color, z=QUAY):
    parts = [box("cab", 3.2, 5.2, -1.15, 1.15, z + 0.5, z + 3.0, color),
             box("glass", 4.6, 5.25, -1.0, 1.0, z + 1.9, z + 2.7, GLASS),
             box("bed", -4.2, 3.1, -1.2, 1.2, z + 0.9, z + 3.2, CONTAINER_COLORS[5]),
             box("wheels", -3.8, 4.6, -1.25, 1.25, z, z + 0.9, BLACK)]
    obj = join("Xe_tai", parts)
    turn(obj, 0, 0, heading)
    obj.data.transform(Matrix.Translation((x, y, 0)))
    return obj


def window_band(x0, x1, y, z0, z1, facing="north"):
    """Dải cửa sổ kính có khung trắng trên mặt tường song song trục X (facing: north = mặt +Y)."""
    s = 1 if facing == "north" else -1
    return [box("frame", x0 - 0.1, x1 + 0.1, y - 0.02 * s, y + 0.06 * s, z0 - 0.1, z1 + 0.1, WHITE),
            box("glass", x0, x1, y + 0.06 * s, y + 0.09 * s, z0, z1, GLASS)]


def office(name, x0, x1, y0, y1, floors, wall, roof, z=QUAY, band=None, facing="north", flat=False, floor_height=3.6):
    """Nhà làm việc kiểu công sở Việt Nam: tường màu, dải cửa sổ mỗi tầng ở mặt trước và mặt sau, mái ngói hoặc mái bằng."""
    top = z + floors * floor_height
    front = y1 if facing == "north" else y0
    back = y0 if facing == "north" else y1
    parts = [box("wall", x0, x1, y0, y1, z - 1.0, top, wall),
             box("plinth", x0 - 0.15, x1 + 0.15, y0 - 0.15, y1 + 0.15, z - 0.9, z + 0.5, CONCRETE_DARK)]
    for f in range(floors):
        zf = z + f * floor_height
        bays = max(2, int((x1 - x0) // 4))
        for b in range(bays):
            bx = x0 + (x1 - x0) * (b + 0.5) / bays
            if f == 0 and b == bays // 2:
                continue
            parts += window_band(bx - 1.2, bx + 1.2, front, zf + 1.0, zf + 2.5, facing)
            parts += window_band(bx - 1.2, bx + 1.2, back, zf + 1.0, zf + 2.5, "south" if facing == "north" else "north")
        if band and f > 0:
            s = 1 if facing == "north" else -1
            parts.append(box("band", x0 - 0.15, x1 + 0.15, front - 0.1 * s, front + 0.4 * s, zf - 0.2, zf + 0.15, band))
    # Sảnh vào có mái đón và 4 cột
    cx = (x0 + x1) / 2
    s = 1 if facing == "north" else -1
    parts.append(box("door", cx - 1.6, cx + 1.6, front - 0.05 * s, front + 0.08 * s, z, z + 2.8, GLASS))
    parts.append(box("porch_roof", cx - 4, cx + 4, front, front + 3.2 * s, z + 3.3, z + 3.6, WHITE))
    for px in (cx - 3.6, cx - 1.2, cx + 1.2, cx + 3.6):
        parts.append(cyl("column", px, front + 2.9 * s, z, z + 3.3, 0.2, WHITE, vertices=8))
    if flat:
        parts.append(box("parapet", x0 - 0.2, x1 + 0.2, y0 - 0.2, y1 + 0.2, top, top + 0.8, wall))
        parts.append(box("cap", x0 - 0.25, x1 + 0.25, y0 - 0.25, y1 + 0.25, top + 0.8, top + 0.9, WHITE))
    else:
        parts.append(hip_roof("roof", x0, x1, y0, y1, top, 2.6, roof, overhang=0.7))
        parts.append(box("eave", x0 - 0.7, x1 + 0.7, y0 - 0.7, y1 + 0.7, top - 0.12, top + 0.02, WHITE))
    return join(name, parts)


def ball(x, y, z, radius, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=radius, location=(x, y, z))
    obj = bpy.context.object
    obj.data.materials.append(material)
    return obj


def star_mesh(name, cx, y, cz, radius, material):
    verts = [(cx, y, cz)]
    for k in range(10):
        r = radius if k % 2 == 0 else radius * 0.38
        a = math.pi / 2 + k * math.pi / 5
        verts.append((cx + r * math.cos(a), y, cz + r * math.sin(a)))
    faces = [(0, 1 + k, 1 + (k + 1) % 10) for k in range(10)]
    return mesh_obj(name, verts, faces, material)


FLAGS = []


def flag_pole(fx, fy, height=10.0, z=QUAY):
    index = len(FLAGS) + 1
    join(f"Cot_co_{index}", [cyl("pole", fx, fy, z + 0.35, z + height, 0.08, STEEL, vertices=8),
                             box("base", fx - 0.6, fx + 0.6, fy - 0.6, fy + 0.6, z, z + 0.35, CONCRETE),
                             ball(fx, fy, z + height + 0.05, 0.13, STEEL)])
    # Lá cờ: lưới chia ô để web uốn sóng; gốc tọa độ ở mép cán cờ, lá cờ kéo theo +X
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=6, size=1, location=(0, 0, 0))
    cloth = bpy.context.object
    cloth.scale = (2.7, 1.8, 1)
    cloth.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for v in cloth.data.vertices:
        v.co.x += 1.35
    cloth.data.materials.append(FLAG_RED)
    stars = [star_mesh("star", 1.35, side * 0.02, 0.0, 0.54, FLAG_STAR) for side in (-1, 1)]
    cloth = join(f"Co_{index}", [cloth] + stars)
    cloth.location = (fx + 0.08, fy, z + height - 1.0)
    FLAGS.append(cloth)


# =====================================================================
# 1. BẾN TỔNG HỢP (phía Tây): 2 cầu bến, tàu đến 20.000 tấn (QĐ 1061/QĐ-BXD)
# =====================================================================
QUAY_Y = -40.0
BERTHS = [(-470, -292, "BẾN SỐ 1", "20.000 DWT"), (-292, -112, "BẾN SỐ 2", "10.000 DWT")]
# Đệm va cao su, cọc bích và vạch vàng mép bến
fenders, bitts, stripes = [], [], []
for x in range(-464, -112, 12):
    fenders.append(box("fender", x - 0.8, x + 0.8, QUAY_Y, QUAY_Y + 0.9, 0.4, QUAY - 0.3, BLACK))
for x in range(-458, -112, 12):
    bitts.append(cyl("bitt", x, QUAY_Y - 1.4, QUAY, QUAY + 0.6, 0.28, BOLLARD, vertices=10))
    bitts.append(cyl("bitt_cap", x, QUAY_Y - 1.4, QUAY + 0.6, QUAY + 0.75, 0.4, BOLLARD, vertices=10))
for i, x in enumerate(range(-470, -112, 2)):
    stripes.append(box("s", x, x + 2, QUAY_Y - 0.35, QUAY_Y, QUAY, QUAY + 0.03, YELLOW_LINE if i % 2 == 0 else BLACK))
join("Dem_va_ben", fenders)
join("Coc_bich_ben", bitts)
join("Mep_vang_den_ben", stripes)
# Tên bến sơn trên mặt bến
for x0, x1, label, size in BERTHS:
    sign_text(f"Chu_{label.replace(' ', '_')}", label, (x0 + x1) / 2, -62, QUAY + 0.03, 3.2, YELLOW_LINE, facing="north", flat=True)
    sign_text(f"Chu_co_tau_{label[-1]}", f"TÀU ĐẾN {size}", (x0 + x1) / 2, -67.5, QUAY + 0.03, 1.6, YELLOW_LINE, facing="north", flat=True)
# Vạch chia bến
join("Vach_chia_ben", [box("v", -292.3, -291.7, -70, QUAY_Y - 0.4, QUAY, QUAY + 0.03, YELLOW_LINE)])

# Ray và cẩu chân đế (cần trục cổng) trên mép bến
RAIL_A, RAIL_B = -44.5, -56.5
join("Ray_cau", [box("ray", -468, -114, y - 0.15, y + 0.15, QUAY, QUAY + 0.12, STEEL) for y in (RAIL_A, RAIL_B)])


def portal_crane(name, x, boom_heading=90, boom_pitch=28, colour=CRANE_YELLOW):
    z = QUAY
    parts = []
    for dx in (-5, 5):
        for y in (RAIL_A, RAIL_B):
            parts.append(box("leg", x + dx - 0.6, x + dx + 0.6, y - 0.6, y + 0.6, z + 1.2, z + 11, colour))
            parts.append(box("bogie", x + dx - 1.6, x + dx + 1.6, y - 0.8, y + 0.8, z, z + 1.2, ENGINE))
    parts += [box("girder", x - 6, x + 6, RAIL_B - 1, RAIL_A + 1, z + 11, z + 12.5, colour),
              cyl("ring", x, (RAIL_A + RAIL_B) / 2, z + 12.5, z + 13.5, 3.2, ENGINE, vertices=16),
              box("house", x - 4, x + 4, RAIL_B + 1, RAIL_A - 1, z + 13.5, z + 19.5, colour),
              box("cabin", x - 1.5, x + 1.5, RAIL_A - 1, RAIL_A + 1.2, z + 15, z + 18, WHITE),
              box("cabin_glass", x - 1.3, x + 1.3, RAIL_A + 1.2, RAIL_A + 1.3, z + 16, z + 17.6, GLASS),
              box("a_frame", x - 0.6, x + 0.6, RAIL_B + 2, RAIL_B + 3.2, z + 19.5, z + 26, colour)]
    # Cần (boom) vươn ra phía biển
    length = 34
    pitch = math.radians(boom_pitch)
    by = (RAIL_A + RAIL_B) / 2 + 2
    parts.append(strut("boom", x, by, z + 19, boom_heading, boom_pitch, length, 1.4, CRANE_RED))
    tip_x = x + length * math.cos(pitch) * math.cos(math.radians(boom_heading))
    tip_y = by + length * math.cos(pitch) * math.sin(math.radians(boom_heading))
    tip_z = z + 19 + length * math.sin(pitch)
    parts.append(seg_box("hook_line", (tip_x, tip_y), (tip_x + 0.05, tip_y), 0.08, tip_z - 16, tip_z, STEEL))
    parts.append(box("hook", tip_x - 0.6, tip_x + 0.6, tip_y - 0.6, tip_y + 0.6, tip_z - 17, tip_z - 16, BLACK))
    return join(name, parts)


for i, (x, heading) in enumerate(((-420, 86), (-345, 92), (-230, 84), (-160, 95))):
    portal_crane(f"Cau_chan_de_{i + 1}", x, boom_heading=heading, boom_pitch=24 + 4 * (i % 2))


# Tàu hàng đang làm hàng tại bến (tĩnh)
def ship_hull(name, length, beam, depth, draft, colour_top, colour_bottom):
    """Vỏ tàu hàng: mũi thon ở +X, đáy phẳng; nửa dưới sơn đỏ chống hà."""
    l, w = length / 2, beam / 2
    outline = [(-l, -w), (l * 0.55, -w), (l * 0.85, -w * 0.6), (l, 0), (l * 0.85, w * 0.6), (l * 0.55, w), (-l, w)]
    def ring(z, scale):
        return [(x * (1 if x < 0 else scale), y * scale, z) for x, y in outline]
    levels = [(-draft, 0.82), (-draft + 1.2, 0.97), (0.0, 1.0), (depth - draft, 1.0)]
    verts = []
    for z, s in levels:
        verts += ring(z, s)
    n = len(outline)
    faces, mats = [tuple(range(n - 1, -1, -1))], [1]
    for k in range(len(levels) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
            mats.append(1 if k < 2 else 0)
    faces.append(tuple(range(3 * n, 4 * n)))
    mats.append(2)
    return mesh_obj(name, verts, faces, None, materials=[colour_top, HULL_RED, DECK_GREEN], face_mats=mats)


def cargo_ship(name, cx, cy, length, beam, depth, draft, colour, label):
    deck = depth - draft
    l = length / 2
    parts = [ship_hull("hull", length, beam, depth, draft, colour, HULL_RED)]
    # Thượng tầng ở đuôi tàu (phía -X)
    sx0, sx1 = -l + 4, -l + 4 + length * 0.12
    parts += [box("bridge", sx0, sx1, -beam * 0.38, beam * 0.38, deck, deck + 12, WHITE),
              box("bridge_wings", sx1 - 3, sx1 + 0.2, -beam / 2, beam / 2, deck + 10, deck + 11.9, WHITE),
              box("bridge_glass", sx1 + 0.2, sx1 + 0.28, -beam * 0.36, beam * 0.36, deck + 10.3, deck + 11.6, GLASS),
              box("funnel", sx0 + 1, sx0 + 5, -1.8, 1.8, deck + 12, deck + 16, colour),
              box("funnel_band", sx0 + 0.95, sx0 + 5.05, -1.85, 1.85, deck + 14, deck + 15, CRANE_RED)]
    for k in range(4):
        zk = deck + 1.5 + k * 2.6
        parts += window_band(sx0 + 1, sx1 - 1, -beam * 0.38, zk, zk + 1.1, "south")
        parts += window_band(sx0 + 1, sx1 - 1, beam * 0.38, zk, zk + 1.1, "north")
    # Nắp hầm hàng và cần cẩu boong
    holds = 4
    hx0, hx1 = sx1 + 4, l * 0.62
    span = (hx1 - hx0) / holds
    for h in range(holds):
        a = hx0 + h * span + 1.5
        parts.append(box("hatch", a, a + span - 3, -beam * 0.36, beam * 0.36, deck, deck + 1.6, HULL_NAVY if colour != HULL_NAVY else HULL_GREEN))
    for h in range(1, holds):
        px = hx0 + h * span - 0.75
        parts += [box("crane_post", px - 0.7, px + 0.7, beam * 0.2, beam * 0.2 + 1.4, deck, deck + 9, CRANE_YELLOW)]
        parts.append(strut("jib", px, beam * 0.2 + 0.7, deck + 8, 150, 35, 18, 0.7, CRANE_YELLOW))
    parts.append(box("forecastle", l * 0.68, l * 0.9, -beam * 0.3, beam * 0.3, deck, deck + 2.4, colour))
    parts.append(cyl("mast", l * 0.72, 0, deck + 2.4, deck + 10, 0.25, WHITE, vertices=8))
    texts = []
    for side, facing in ((-1, "south"), (1, "north")):
        t = sign_text("label", label, l * 0.45, side * (beam / 2 + 0.05), deck - 2.2, 1.6, WHITE, facing=facing)
        texts.append(t)
    ship = join(name, parts + texts)
    ship.location = (cx, cy, 0)
    return ship


cargo_ship("Tau_hang_20000_tan", -381, QUAY_Y + 1.0 + 12.5, 160, 25, 13.5, 8.5, HULL_NAVY, "VAN GIA STAR")
cargo_ship("Tau_hang_10000_tan", -205, QUAY_Y + 1.0 + 10.2, 125, 20, 11, 7.0, HULL_GREEN, "MONG CAI 18")

# Kho hàng mái tôn (2 kho 80 × 36 m)
for i, (x0, x1) in enumerate(((-430, -350), (-330, -250))):
    y0, y1 = -126, -90
    parts = [box("wall", x0, x1, y0, y1, QUAY, QUAY + 9, CREAM),
             box("stripe", x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, QUAY + 7.6, QUAY + 8.4, SIGN_BLUE),
             gable_roof("roof", x0, x1, y0, y1, QUAY + 9, 4.5, ROOF_STEEL, overhang=0.8)]
    for dx in range(8, 80, 16):
        parts.append(box("door", x0 + dx - 3, x0 + dx + 3, y1, y1 + 0.12, QUAY + 1.1, QUAY + 6, ROOF_STEEL))
        parts.append(box("door_back", x0 + dx - 3, x0 + dx + 3, y0 - 0.12, y0, QUAY, QUAY + 6, ROOF_STEEL))
    parts.append(box("dock", x0, x1, y1, y1 + 3, QUAY, QUAY + 1.1, CONCRETE_DARK))
    join(f"Kho_hang_{i + 1}", parts)
    sign_text(f"Chu_kho_{i + 1}", f"KHO {i + 1}", (x0 + x1) / 2, y1 + 0.15, QUAY + 6.5, 1.8, SIGN_BLUE, facing="north")

# Bãi container
containers = []
for col in range(9):
    for row in range(5):
        if row % 2 and col % 2:
            continue  # hàng container 40 feet chiếm hai ô
        x = -228 + col * 11
        y = -128 + row * 7.5
        stack = random.choice((1, 1, 2, 2, 3))
        for s in range(stack):
            c = random.choice(CONTAINER_COLORS)
            containers.append(box("ct", x, x + 6.1 * (2 if row % 2 else 1) - 0.2, y, y + 2.44, QUAY + s * 2.6, QUAY + s * 2.6 + 2.59, c))
join("Bai_container", containers)
# Bãi vật liệu rời (cát, đá) — hàng dân sinh xây dựng chở ra đảo
for i, (x, y, r, m) in enumerate(((-300, -157, 6, SAND), (-280, -160, 5, GRAVEL), (-440, -140, 6, SAND))):
    cyl(f"Dong_vat_lieu_{i + 1}", x, y, QUAY, QUAY + r * 0.55, r, m, vertices=10, radius_top=0.4)

# Nhà điều hành cảng và cổng cảng
office("Nha_dieu_hanh_cang", -205, -175, -170, -152, 3, CREAM, ROOF_RED, band=SIGN_BLUE, flat=True)
sign_text("Chu_dieu_hanh", "BAN QUẢN LÝ CẢNG VẠN GIA", -190, -151.9, QUAY + 11.2, 1.0, SIGN_BLUE, facing="north")
gate = [box("pillar_n", -121, -117, -130, -128, QUAY, QUAY + 7.5, WHITE),
        box("pillar_s", -121, -117, -152, -150, QUAY, QUAY + 7.5, WHITE),
        box("beam", -121.5, -116.5, -152, -128, QUAY + 6, QUAY + 7.8, SIGN_BLUE),
        box("booth", -126, -122, -149, -146, QUAY, QUAY + 2.8, CREAM),
        box("barrier", -121, -120.8, -145.5, -134, QUAY + 0.9, QUAY + 1.05, CRANE_RED),
        box("barrier_post", -121.2, -120.6, -146.1, -145.5, QUAY, QUAY + 1.15, CRANE_RED)]
join("Cong_cang", gate)
sign_text("Chu_cong_cang_dong", "CẢNG VẠN GIA", -116.4, -140, QUAY + 6.25, 1.25, WHITE, facing="east")
sign_text("Chu_cong_cang_tay", "CẢNG VẠN GIA", -121.6, -140, QUAY + 6.25, 1.25, WHITE, facing="west")
# Hàng rào cảng dọc mép trong
fence_pts = [(-117, -152), (-160, -189), (-260, -189), (-340, -149), (-469, -119)]
railing_path("Hang_rao_cang", fence_pts, QUAY, height=2.0, post_gap=3.0, material=STEEL)

# Cột đèn pha cao trên bãi
mast_parts = []
for x, y in ((-440, -80), (-300, -80), (-160, -80), (-240, -138)):
    mast_parts.append(cyl("mast", x, y, QUAY, QUAY + 25, 0.35, STEEL, vertices=8, radius_top=0.2))
    mast_parts.append(box("head", x - 1.8, x + 1.8, y - 0.6, y + 0.6, QUAY + 25, QUAY + 26.4, LAMP_GLOW))
join("Cot_den_pha_bai", mast_parts)

# =====================================================================
# 2. BẾN PHÀ (bến thủy nội địa): bến nghiêng bê tông cho phà một lưỡi
# =====================================================================
RAMP_X0, RAMP_X1 = -100.0, -86.0
RAMP_TOP_Y, RAMP_BOTTOM_Y, RAMP_BOTTOM_Z = -70.0, -36.0, -1.4
# Bến nghiêng chia hai đoạn ở mép nước: đoạn khô đi bộ được; đoạn ngập dùng vật liệu đáy biển (web: không làm mặt đất),
# để người đi bộ dừng ở mép nước thay vì lội xuống biển.
RAMP_WATER_Y = RAMP_TOP_Y + (RAMP_BOTTOM_Y - RAMP_TOP_Y) * (QUAY - 0.15) / (QUAY - RAMP_BOTTOM_Z)
RAMP_SUBMERGED = M("Day_bien_ben_nghieng", "#A7A396", roughness=0.95)


def ramp_slab(name, y0, z0, y1, z1, material):
    obj = mesh_obj(name, [
        (RAMP_X0, y0, z0), (RAMP_X1, y0, z0), (RAMP_X1, y1, z1), (RAMP_X0, y1, z1),
        (RAMP_X0, y0, -5), (RAMP_X1, y0, -5), (RAMP_X1, y1, -5), (RAMP_X0, y1, -5)],
        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], material)
    return fix_normals(obj)


ramp = ramp_slab("Ben_nghieng_pha", RAMP_TOP_Y, QUAY, RAMP_WATER_Y, 0.15, CONCRETE)
ramp_slab("Ben_nghieng_pha_ngap", RAMP_WATER_Y, 0.15, RAMP_BOTTOM_Y, RAMP_BOTTOM_Z, RAMP_SUBMERGED)
# Gờ chắn hai bên bến nghiêng
for i, x in enumerate((RAMP_X0 - 0.6, RAMP_X1)):
    fix_normals(sweep(f"Go_ben_nghieng_{i + 1}", [(x + 0.3, RAMP_TOP_Y), (x + 0.3, RAMP_BOTTOM_Y)], [(-0.3, 0), (0.3, 0), (0.3, 0.6), (-0.3, 0.6)],
          lambda k: QUAY if k == 0 else RAMP_BOTTOM_Z, CONCRETE_DARK))
join("Coc_neo_ben_pha", [cyl("b", x, -71.5, QUAY, QUAY + 0.7, 0.3, BOLLARD, vertices=10) for x in (-104, -82)])
# Đèn báo hiệu đầu bến (xanh, đỏ)
join("Den_bao_ben_pha", [cyl("pole_l", -103, -42, 0, QUAY + 4, 0.2, WHITE, vertices=8), ball(-103, -42, QUAY + 4.3, 0.4, BUOY_GREEN),
                         cyl("pole_r", -83, -42, 0, QUAY + 4, 0.2, WHITE, vertices=8), ball(-83, -42, QUAY + 4.3, 0.4, BUOY_RED)])
# Làn chờ xuống phà: 5 làn × 4 m, xe xếp hàng
lane_lines = [box("lane", x - 0.08, x + 0.08, -122, -76, QUAY + 0.03, QUAY + 0.05, ROAD_LINE) for x in range(-108, -87, 4)]
lane_lines += [box("stop", -108, -88, -77, -76.6, QUAY + 0.03, QUAY + 0.05, YELLOW_LINE)]
join("Vach_lan_cho_pha", lane_lines)
sign_text("Chu_lan_cho_pha", "LÀN CHỜ PHÀ", -98, -124.5, QUAY + 0.04, 1.4, ROAD_LINE, facing="north", flat=True)
vehicles = []
palette = [VAN_WHITE, BOAT_RED, SIGN_BLUE, BOAT_YELLOW, CONTAINER_COLORS[4], WHITE]
for lane, x in enumerate(range(-106, -89, 4)):
    for k in range(3 if lane != 2 else 2):
        y = -80 - k * (7.5 if lane != 2 else 10.5)
        if lane == 2:
            vehicles.append(truck(x, y - 2, 90, CONTAINER_COLORS[1]))
        else:
            vehicles.append(car(x, y, 90, random.choice(palette)))
join("Xe_cho_pha", vehicles)
# Nhà chờ cho khách đi bộ và quầy vé phà
shelter = [box("floor", -86, -70, -92, -80, QUAY, QUAY + 0.15, CONCRETE),
           box("back", -86, -70, -92, -91.6, QUAY + 0.15, QUAY + 3.2, CREAM),
           box("roof", -86.6, -69.4, -92.6, -79.2, QUAY + 3.2, QUAY + 3.5, ROOF_GREEN),
           box("ticket", -74, -70, -91.6, -86, QUAY + 0.15, QUAY + 2.8, CREAM),
           box("ticket_glass", -74.1, -73.9, -90.5, -87, QUAY + 1.0, QUAY + 2.2, GLASS)]
for x in range(-85, -70, 3):
    shelter.append(box("post", x - 0.08, x + 0.08, -80.2, -80.0, QUAY + 0.15, QUAY + 3.2, STEEL))
for x0 in (-84.5, -80.5):
    shelter.append(box("seat", x0, x0 + 3.2, -90.6, -89.8, QUAY + 0.42, QUAY + 0.5, STEEL))
    for lx in (x0 + 0.2, x0 + 2.8):
        shelter.append(box("seat_leg", lx, lx + 0.2, -90.4, -90.0, QUAY + 0.15, QUAY + 0.42, STEEL))
join("Nha_cho_pha", shelter)
sign_text("Chu_nha_cho_pha", "BẾN PHÀ VẠN GIA", -78, -79.15, QUAY + 2.75, 0.62, WHITE, facing="north")

# =====================================================================
# 3. BẾN HÀNH KHÁCH trên mũi đất: nhà ga, quảng trường, cầu dẫn ra phao nổi cho ca nô
# =====================================================================
PLAZA = [(-30, -24), (52, -24), (54, -9), (44, -1), (1, -1), (-5, -7), (-32, -16)]
prism("Quang_truong", PLAZA, QUAY + 0.01, QUAY + 0.05, PAVING, PAVING)
# Nhà ga hành khách 2 tầng, mặt kính nhìn ra biển, mái đua rộng
TX0, TX1, TY0, TY1 = -22.0, 30.0, -48.0, -28.0
terminal = [box("hall", TX0, TX1, TY0, TY1, QUAY, QUAY + 9.5, WHITE),
            box("front_glass", TX0 + 2, TX1 - 2, TY1, TY1 + 0.12, QUAY + 0.2, QUAY + 8.6, GLASS),
            box("mullion_floor", TX0 + 2, TX1 - 2, TY1 + 0.13, TY1 + 0.3, QUAY + 4.4, QUAY + 4.8, WHITE),
            box("roof", TX0 - 4, TX1 + 4, TY0 - 2, TY1 + 6, QUAY + 9.5, QUAY + 10.3, ROOF_DARK),
            box("fascia", TX0 - 4, TX1 + 4, TY1 + 6.0, TY1 + 6.3, QUAY + 8.4, QUAY + 10.5, WHITE),
            box("side_glass_w", TX0 - 0.12, TX0, TY0 + 3, TY1 - 3, QUAY + 1, QUAY + 8, GLASS),
            box("side_glass_e", TX1, TX1 + 0.12, TY0 + 3, TY1 - 3, QUAY + 1, QUAY + 8, GLASS)]
for x in (TX0 - 2, TX0 + 10, (TX0 + TX1) / 2, TX1 - 10, TX1 + 2):
    terminal.append(cyl("column", x, TY1 + 4.6, QUAY, QUAY + 9.5, 0.35, WHITE, vertices=10))
for x in range(int(TX0) + 6, int(TX1) - 2, 6):
    terminal.append(box("mullion", x - 0.1, x + 0.1, TY1 + 0.1, TY1 + 0.25, QUAY, QUAY + 8.65, WHITE))
terminal += window_band(TX0 + 3, TX1 - 3, TY0, QUAY + 5.5, QUAY + 7.8, "south")
join("Nha_ga_hanh_khach", terminal)
sign_text("Chu_nha_ga_1", "CẢNG HÀNH KHÁCH VẠN GIA", (TX0 + TX1) / 2, TY1 + 6.35, QUAY + 8.85, 0.95, SIGN_BLUE, facing="north")
sign_text("Chu_nha_ga_2", "VAN GIA PASSENGER PORT", (TX0 + TX1) / 2, TY0 - 2.05, QUAY + 9.6, 0.7, WHITE, facing="south")

# Cầu dẫn và phao nổi cho ca nô khách
GANG_X = 6.0
PONTOON = (-14.0, 26.0, 26.0, 36.0)  # x0, x1, y0, y1
PONTOON_TOP = 1.0
fix_normals(sweep("Cau_dan_phao", [(GANG_X, 0.0), (GANG_X, PONTOON[2] + 0.6)], [(-1.8, 0), (1.8, 0), (1.8, -0.4), (-1.8, -0.4)],
                  lambda k: QUAY if k == 0 else PONTOON_TOP + 0.03, CONCRETE))
for side in (-1.75, 1.75):
    railing_path(f"Lan_can_cau_dan_{'t' if side < 0 else 'd'}", [(GANG_X + side, 0.0), (GANG_X + side, PONTOON[2])], 0, height=1.0)
for obj in [o for o in scene.objects if o.name.startswith("Lan_can_cau_dan")]:
    # nghiêng lan can theo dốc cầu dẫn
    for v in obj.data.vertices:
        t = (v.co.y - 0.0) / PONTOON[2]
        v.co.z += QUAY * (1 - t) + PONTOON_TOP * t
join("Phao_noi_ca_no", [box("deck", PONTOON[0], PONTOON[1], PONTOON[2], PONTOON[3], 0.2, PONTOON_TOP, CONCRETE),
                        box("float", PONTOON[0] + 0.4, PONTOON[1] - 0.4, PONTOON[2] + 0.4, PONTOON[3] - 0.4, -0.8, 0.2, CONCRETE_DARK),
                        *[box("fender", x - 0.6, x + 0.6, PONTOON[3], PONTOON[3] + 0.5, 0.0, 0.9, BLACK) for x in range(-12, 26, 4)],
                        *[cyl("bitt", x, PONTOON[3] - 0.8, PONTOON_TOP, PONTOON_TOP + 0.5, 0.2, BOLLARD, vertices=8) for x in (-10, 0, 12, 22)]])
railing_path("Lan_can_phao", [(PONTOON[0] + 0.3, PONTOON[2] + 0.3), (PONTOON[0] + 0.3, PONTOON[3] - 0.3)], PONTOON_TOP)
railing_path("Lan_can_phao_2", [(PONTOON[1] - 0.3, PONTOON[2] + 0.3), (PONTOON[1] - 0.3, PONTOON[3] - 0.3)], PONTOON_TOP)

# Lan can dọc mép mũi đất (ngắt ở cầu dẫn)
edge_w = [(-61, -32), (-36, -14), (-5, -4), (0, 1.2), (GANG_X - 2.2, 1.2)]
edge_e = [(GANG_X + 2.2, 1.2), (44, 1.2), (59, -8), (139, -11.2), (339, -5.2), (419, -3.4)]
railing_path("Lan_can_mui_dat_tay", edge_w, QUAY)
railing_path("Lan_can_mui_dat_dong", edge_e, QUAY)
railing_path("Lan_can_vung_pha", [(-65, -69), (-61, -33)], QUAY)

# Biển chào, cột cờ, bồn hoa, ghế đá trên quảng trường
# Biển chào đặt lệch sang phía Đông quảng trường, để lối từ cầu dẫn vào nhà ga thông thoáng
join("Bien_chao_mung", [box("base", 25, 47, -12.5, -10.5, QUAY, QUAY + 0.9, STONE),
                        box("board", 26, 46, -11.8, -11.2, QUAY + 0.9, QUAY + 4.6, BOAT_RED)])
sign_text("Chu_chao_1", "CẢNG VẠN GIA", 36, -11.15, QUAY + 3.25, 1.05, FLAG_STAR, facing="north")
sign_text("Chu_chao_2", "ĐẢO VĨNH THỰC · QUẢNG NINH", 36, -11.15, QUAY + 1.75, 0.6, WHITE, facing="north")
for fx in (-20.0, -15.0, 32.0):
    flag_pole(fx, -20.0)
planters, benches = [], []
for x in (-26, -8, 22, 42):
    planters.append(box("planter", x - 2, x + 2, -22, -18, QUAY, QUAY + 0.6, STONE))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.5, location=(x, -20, QUAY + 1.5))
    bpy.context.object.data.materials.append(LEAF_LIGHT)
    planters.append(bpy.context.object)
for x in (-12, -2, 26, 36, 48):
    benches += [box("seat", x, x + 2.2, -6.6, -6.0, QUAY + 0.4, QUAY + 0.5, BENCH_STONE),
                box("leg", x + 0.2, x + 0.5, -6.55, -6.05, QUAY, QUAY + 0.4, BENCH_STONE),
                box("leg", x + 1.7, x + 2.0, -6.55, -6.05, QUAY, QUAY + 0.4, BENCH_STONE)]
join("Bon_hoa", planters)
join("Ghe_da", benches)
# Ki-ốt nước giải khát cạnh quảng trường
join("Ki_ot", [box("kiosk", -34, -28, -30, -26, QUAY, QUAY + 2.8, BOAT_YELLOW),
               box("awning", -34.5, -27.5, -26, -24.4, QUAY + 2.3, QUAY + 2.5, BOAT_RED),
               box("counter", -33.6, -28.4, -26.2, -25.8, QUAY + 0.9, QUAY + 1.0, WHITE)])

# Trạm kiểm soát liên hợp cửa khẩu (Hải quan – Biên phòng – Kiểm dịch)
office("Tram_kiem_soat_lien_hop", 66, 104, -36, -18, 3, YELLOW_WALL, ROOF_RED, band=PINK_BAND)
sign_text("Chu_kiem_soat", "TRẠM KIỂM SOÁT LIÊN HỢP", 85, -17.85, QUAY + 11.0, 0.9, SIGN_BLUE, facing="north")
flag_pole(85.0, -12.0, height=12.0)

# Bãi đỗ xe, điểm dừng xe điện
stalls = [box("stall", x - 0.06, x + 0.06, -28, -20, QUAY + 0.03, QUAY + 0.05, ROAD_LINE) for x in range(150, 242, 3)]
join("Vach_bai_do", stalls)
sign_text("Chu_bai_do", "P", 146, -24, QUAY + 0.04, 4, SIGN_TEAL, facing="north", flat=True)
parked = []
for k, x in enumerate(range(151, 240, 3)):
    if random.random() < 0.6:
        parked.append(car(x + 1.5, -24, 90 if k % 2 else -90, random.choice(palette)))
join("Xe_do_bai", parked)
bus_stop = [box("roof", 112, 124, -34.5, -31.0, QUAY + 2.8, QUAY + 3.0, ROOF_GREEN),
            box("back", 112, 124, -31.2, -31.0, QUAY, QUAY + 2.8, GLASS),
            box("seat", 113, 123, -32.0, -31.4, QUAY + 0.45, QUAY + 0.52, STEEL)]
join("Nha_cho_xe_dien", bus_stop)
bus = [box("body", -5, 5, -1.25, 1.25, QUAY + 0.4, QUAY + 3.1, BUS_GREEN),
       box("glass", -4.6, 4.6, -1.3, 1.3, QUAY + 1.6, QUAY + 2.6, GLASS),
       box("roof", -4.8, 4.8, -1.2, 1.2, QUAY + 3.1, QUAY + 3.3, WHITE),
       box("wheels", -3.8, 3.8, -1.3, 1.3, QUAY, QUAY + 0.8, BLACK)]
bus_obj = join("Xe_dien_cho_khach", bus)
turn(bus_obj, 0, 0, 11)
bus_obj.data.transform(Matrix.Translation((118, -38.6, 0)))

def coast_road_y(x):
    """Tim đường ven bờ R_PLAT tại hoành độ x (đoạn từ x = -20 về phía Đông)."""
    pts = sorted(p for p in R_PLAT if p[0] >= -20)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        if ax <= x <= bx:
            return ay + (by - ay) * (x - ax) / (bx - ax)
    return pts[-1][1]


lamp_posts("Den_duong", [(x, coast_road_y(x) - 7.0) for x in range(-10, 420, 24)] + [(x, -66) for x in range(-450, -120, 40)])
lamp_posts("Den_khu_cang", [(ROAD_MAIN_S[i][0] + 10, ROAD_MAIN_S[i][1]) for i in range(2, len(ROAD_MAIN_S), 6)], height=9)

# =====================================================================
# 4. KHU NEO ĐẬU TÀU CÁ (phía Tây, theo bản đồ quy hoạch giao thông xã)
# =====================================================================
BREAKWATER = [(-560, -84), (-560, -14), (-505, -14)]
fix_normals(sweep("De_chan_song", resample(BREAKWATER, 6), [(-10, -4), (-2.5, 5.0), (2.5, 5.0), (10, -4)], lambda i: 0.0, STONE))
rocks = []
for x, y in resample(BREAKWATER, 4):
    for _ in range(2):
        rx, ry, radius = x + random.uniform(-6, 6), y + random.uniform(-6, 6), random.uniform(0.9, 1.6)
        off = poly_distance(BREAKWATER, rx, ry, closed=False)
        slope_z = 5.0 if off <= 2.5 else 5.0 - (off - 2.5) / 7.5 * 9.0
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=radius,
                                              location=(rx, ry, max(slope_z, 0.2) + radius * random.uniform(0.1, 0.4)))
        bpy.context.object.data.materials.append(STONE)
        rocks.append(bpy.context.object)
join("Da_de_chan_song", rocks)
join("Den_dau_de", [cyl("tower", -505, -14, 5, 11, 0.9, WHITE, vertices=10), cyl("band", -505, -14, 8, 9.5, 0.95, BUOY_GREEN, vertices=10),
                    ball(-505, -14, 11.5, 0.6, LAMP_GLOW)])
join("Lan_ca", [box("roof", -548, -512, -96, -84, QUAY + 4.0, QUAY + 4.4, ROOF_GREEN),
                *[box("post", x - 0.2, x + 0.2, y - 0.2, y + 0.2, QUAY, QUAY + 4.0, STEEL) for x in (-547, -530, -513) for y in (-95, -85)],
                box("table", -544, -516, -91, -89, QUAY + 0.8, QUAY + 0.95, STEEL),
                *[box("table_leg", x - 0.1, x + 0.1, -90.6, -89.4, QUAY, QUAY + 0.8, STEEL) for x in (-543, -530, -517)]])
sign_text("Chu_neo_dau", "KHU NEO ĐẬU TÀU CÁ VẠN GIA", -530, -83.8, QUAY + 4.6, 0.9, SIGN_BLUE, facing="north")
fish_bitts = [cyl("b", x, -73.2, QUAY, QUAY + 0.6, 0.25, BOLLARD, vertices=8) for x in range(-552, -470, 8)]
join("Coc_neo_cau_ca", fish_bitts)

# =====================================================================
# 5. CÂY TRÊN ĐỒI
# =====================================================================
tree_parts = list(median_trees)
placed = 0
attempts = 0
while placed < 300 and attempts < 6000:
    attempts += 1
    x = random.uniform(-770, 410)
    y = random.uniform(-450, -10)
    if not inside(LAND, x, y) or on_platform(x, y, margin=5):
        continue
    d_road, _ = road_main_z(x, y)
    if d_road < 17:
        continue
    z = ground(x, y)
    if z < 1.5:
        continue
    tree_parts += tree(x, y, size=random.uniform(0.9, 1.5), pine=random.random() < 0.45, base=z)
    placed += 1
join("Cay_coi", tree_parts)

# Sà lan, tàu hàng neo chờ ngoài khu neo chuyển tải (xa bờ, tĩnh)
for i, (x, y, h) in enumerate(((-420, 430, 8), (-150, 520, 4), (260, 470, 12))):
    s = cargo_ship(f"Tau_neo_cho_{i + 1}", 0, 0, 90 if i != 1 else 70, 15, 7, 4.5, (HULL_NAVY, HULL_GREEN, HULL_NAVY)[i], ("HAI AN 09", "VINH THUC 27", "QUANG NINH 05")[i])
    s.location = (0, 0, 0)
    turn(apply_location(s), 0, 0, h)
    s.data.transform(Matrix.Translation((x, y, 0)))

# =====================================================================
# 6. VẬT THỂ ĐỘNG: cờ, phà, ca nô, thuyền cá, phao luồng (xuất riêng cang_van_gia_dong.glb)
# =====================================================================


def hull_mesh(name, length, width, height, material):
    """Thân thuyền mũi nhọn: mũi ở +X."""
    l, w, h = length / 2, width / 2, height
    top = [(-l, -w), (l * 0.45, -w), (l, 0), (l * 0.45, w), (-l, w)]
    low = [(-l * 0.92, -w * 0.6), (l * 0.4, -w * 0.6), (l * 0.82, 0), (l * 0.4, w * 0.6), (-l * 0.92, w * 0.6)]
    verts = [(x, y, h) for x, y in top] + [(x, y, 0) for x, y in low]
    n = len(top)
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
    return mesh_obj(name, verts, faces, material)


def place(obj, x, y, z, heading):
    obj.location = (x, y, z)
    obj.rotation_euler = (0, 0, math.radians(heading))
    return obj


def open_boat(name, x, y, heading, length=7.5, colour=BOAT_BLUE):
    parts = [hull_mesh("hull", length, 2.1, 0.85, colour),
             box("keel", -length * 0.46, length * 0.2, -0.62, 0.62, -0.12, 0.02, BOAT_RED),
             box("deck", -length * 0.44, length * 0.38, -0.85, 0.85, 0.5, 0.56, CONCRETE_DARK),
             box("engine", -length * 0.5 - 0.55, -length * 0.5 + 0.05, -0.28, 0.28, 0.55, 1.35, ENGINE),
             box("vest", -0.5, 0.2, -0.5, 0.1, 0.56, 0.86, ORANGE)]
    return place(join(name, parts), x, y, 0.0, heading)


def fishing_boat(name, x, y, heading, length=14.0, colour=BOAT_GREEN):
    """Tàu cá vỏ gỗ có cabin ở đuôi, cột cờ và cần lưới."""
    parts = [hull_mesh("hull", length, 4.0, 1.9, colour),
             box("rail", -length * 0.5, length * 0.42, -2.0, 2.0, 1.9, 2.1, BOAT_RED),
             box("deck", -length * 0.48, length * 0.4, -1.8, 1.8, 1.6, 1.7, WOOD),
             box("cabin", -length * 0.46, -length * 0.15, -1.4, 1.4, 1.7, 3.9, BOAT_WHITE),
             box("cabin_roof", -length * 0.48, -length * 0.13, -1.6, 1.6, 3.9, 4.1, colour),
             box("glass", -length * 0.155, -length * 0.145, -1.2, 1.2, 2.8, 3.5, GLASS),
             box("mast", length * 0.1, length * 0.1 + 0.2, -0.1, 0.1, 1.7, 7.5, WOOD),
             box("boom", length * 0.1, length * 0.45, -0.08, 0.08, 6.0, 6.15, WOOD)]
    return place(join(name, parts), x, y, 0.0, heading)


def passenger_boat(name, x, y, heading, colour, label, length=13.0):
    parts = [hull_mesh("hull", length, 3.2, 1.3, colour),
             box("stripe", -length * 0.46, length * 0.36, -1.63, 1.63, 0.95, 1.2, BOAT_WHITE),
             box("cabin", -length * 0.36, length * 0.22, -1.35, 1.35, 1.3, 2.75, BOAT_WHITE),
             box("windows", -length * 0.33, length * 0.19, -1.38, 1.38, 1.85, 2.45, GLASS),
             box("roof", -length * 0.38, length * 0.25, -1.45, 1.45, 2.75, 2.93, colour),
             box("engine", -length * 0.5 - 0.6, -length * 0.5 + 0.1, -0.9, 0.9, 0.7, 1.6, ENGINE)]
    texts = []
    for side in (-1, 1):
        bpy.ops.object.text_add(location=(-length * 0.2 if side < 0 else length * 0.12, side * 1.64, 0.98))
        text = bpy.context.object
        text.data.body = label
        text.data.size = 0.42
        text.data.extrude = 0.0
        text.data.resolution_u = 2
        text.data.font = FONT
        text.rotation_euler = (math.pi / 2, 0, 0 if side < 0 else math.pi)
        text.data.materials.append(BLACK)
        bpy.ops.object.convert(target="MESH")
        texts.append(text)
    return place(join(name, parts + texts), x, y, 0.0, heading)


def ferry(name, x, y, heading):
    """Phà một lưỡi: sàn phẳng chở xe, lưỡi (cầu lên xuống) ở mũi +X, ca-bin lái lệch một bên."""
    parts = [box("hull", -20, 17, -6, 6, -1.4, 1.3, BOAT_BLUE),
             box("sheer", -20.05, 17.05, -6.05, 6.05, 0.6, 1.28, BOAT_WHITE),
             box("deck", -19.6, 16.6, -5.6, 5.6, 1.3, 1.4, CONCRETE_DARK),
             box("bulwark_l", -20, 17, -6, -5.6, 1.3, 2.3, BOAT_WHITE),
             box("bulwark_r", -20, 17, 5.6, 6, 1.3, 2.3, BOAT_WHITE),
             box("wheelhouse", -16, -8, 3.2, 5.9, 2.3, 7.2, BOAT_WHITE),
             box("wheelhouse_glass", -16.05, -7.95, 3.15, 5.95, 5.6, 6.6, GLASS),
             box("wheelhouse_roof", -16.4, -7.6, 3.0, 6.1, 7.2, 7.5, BOAT_RED)]
    blade = box("blade", 0, 6, -5.2, 5.2, -0.15, 0.15, CONCRETE_DARK)
    blade.rotation_euler = (0, math.radians(-55), 0)
    blade.location = (17, 0, 1.3)
    parts.append(blade)
    parts.append(car(-12, -2.6, 0, BOAT_RED, z=1.4))
    parts.append(car(-5, -2.6, 0, VAN_WHITE, z=1.4))
    parts.append(car(2, -2.6, 0, SIGN_BLUE, z=1.4))
    parts.append(truck(-3, 2.0, 0, CONTAINER_COLORS[2], z=1.4))
    texts = []
    for side, facing in ((-1, "south"), (1, "north")):
        texts.append(sign_text("label", "PHÀ VĨNH THỰC 01", -2, side * 6.07, -0.2, 0.75, BOAT_WHITE, facing=facing))
    obj = join(name, parts + texts)
    return place(obj, x, y, 0.0, heading)


DYNAMIC = list(FLAGS)
# Phà một lưỡi: web cho chạy từ ngoài khơi vào cập bến nghiêng (mũi hướng Nam) rồi rời bến.
DYNAMIC.append(ferry("Pha_Vinh_Thuc_01", -60, 330, -100))
# Ca nô khách: tàu 06 chạy tuyến Mũi Ngọc ↔ Vạn Gia (web điều khiển), tàu 08 đậu ở phao.
DYNAMIC.append(passenger_boat("Tau_Vinh_Thuc_06", 140, 380, 200, BOAT_YELLOW, "VĨNH THỰC 06"))
DYNAMIC.append(passenger_boat("Tau_Vinh_Thuc_08", 22, 38.4, 180, BOAT_YELLOW, "VĨNH THỰC 08"))
DYNAMIC.append(passenger_boat("Tau_Khanh_Hai", -19, 38.4, 0, BOAT_RED, "KHÁNH HẢI", length=11))
# Thuyền cá trong khu neo đậu (sau đê chắn sóng)
spots = [(-545, -62, 85), (-538, -62, 92), (-531, -62, 88), (-524, -61, 95), (-517, -62, 90), (-510, -61, 84), (-503, -62, 93),
         (-490, -60, 80), (-546, -42, 10), (-540, -30, 15), (-525, -40, 200), (-512, -34, 170), (-498, -44, 130), (-485, -28, 60)]
for i, (x, y, h) in enumerate(spots):
    if i < 8:
        DYNAMIC.append(fishing_boat(f"Tau_ca_{i + 1:02d}", x, y, h, length=random.uniform(12, 16),
                                    colour=random.choice((BOAT_GREEN, BOAT_BLUE, HULL_GREEN))))
    else:
        DYNAMIC.append(open_boat(f"Xuong_{i + 1:02d}", x, y, h, colour=random.choice((BOAT_BLUE, BOAT_GREEN))))
# Phao luồng Vạn Gia (đáy luồng 120 m, chạy dọc eo): phao đỏ phía Bắc, phao xanh phía bờ đảo.


def lateral_buoy(name, x, y, colour, can=True):
    parts = [cyl("float", x, y, -0.6, 1.0, 1.2, colour, vertices=12),
             cyl("tower", x, y, 1.0, 3.2, 0.5, colour, vertices=8, radius_top=0.3 if can else 0.05),
             ball(x, y, 3.5, 0.25, LAMP_GLOW)]
    obj = join(name, parts)
    return obj


for i, x in enumerate(range(-650, 451, 220)):
    DYNAMIC.append(lateral_buoy(f"Phao_luong_xanh_{i + 1}", x, 120, BUOY_GREEN, can=False))
    DYNAMIC.append(lateral_buoy(f"Phao_luong_do_{i + 1}", x + 60, 240, BUOY_RED))
DYNAMIC.append(lateral_buoy("Phao_vung_quay", -290, 60, M("Phao_vang", "#F4C21A", roughness=0.5)))

# ---------- Ánh sáng, nền trời ----------
world = bpy.data.worlds.new("Troi")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.55, 0.74, 0.95, 1)
bg.inputs[1].default_value = 1.1
sun_data = bpy.data.lights.new("Mat_troi", "SUN")
sun_data.energy = 4.0
sun_data.angle = math.radians(2)
sun = bpy.data.objects.new("Mat_troi", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), 0, math.radians(30))

# ---------- Lưu, xuất và dựng ảnh xem trước ----------
# Vật thể động: đổ màu vật liệu vào màu đỉnh rồi dùng chung một vật liệu, để mỗi chiếc thuyền chỉ tốn
# một lệnh vẽ trên web (bản động không được gộp mesh như bản tĩnh, vì web cần từng vật thể riêng để cử động).
DYNAMIC_MAT = bpy.data.materials.new("MAT_Dong")
DYNAMIC_MAT.use_nodes = True
_nodes = DYNAMIC_MAT.node_tree.nodes
_attr = _nodes.new("ShaderNodeVertexColor")
_attr.layer_name = "Col"
DYNAMIC_MAT.node_tree.links.new(_attr.outputs["Color"], principled(DYNAMIC_MAT).inputs["Base Color"])
principled(DYNAMIC_MAT).inputs["Roughness"].default_value = 0.6


def bake_vertex_colors(obj):
    mesh = obj.data
    colors = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for polygon in mesh.polygons:
        source = mesh.materials[polygon.material_index]
        color = principled(source).inputs["Base Color"].default_value
        for loop in polygon.loop_indices:
            colors.data[loop].color = color
    mesh.color_attributes.active_color = colors
    mesh.materials.clear()
    mesh.materials.append(DYNAMIC_MAT)


for obj in DYNAMIC:
    bake_vertex_colors(obj)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "cang_van_gia.blend"))


def export(filename, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    options = dict(filepath=os.path.join(OUT, filename), export_format="GLB", export_apply=True, export_lights=False,
                   export_cameras=False, use_selection=True)
    try:
        bpy.ops.export_scene.gltf(**options, export_vertex_color="ACTIVE")
    except TypeError:
        bpy.ops.export_scene.gltf(**options)


dynamic_names = {obj.name for obj in DYNAMIC}
export("cang_van_gia.glb", [o for o in scene.objects if o.type == "MESH" and o.name not in dynamic_names])
export("cang_van_gia_dong.glb", DYNAMIC)

camera_data = bpy.data.cameras.new("May_anh")
camera = bpy.data.objects.new("May_anh", camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera_data.clip_end = 4000
engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else ("BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else engines[0])
scene.render.resolution_x, scene.render.resolution_y = 1600, 900
scene.view_settings.view_transform = "Standard"

VIEWS = {
    "1_toan_canh_tu_bien": ((160, 460, 170), (-180, -70, 0), 26),
    "2_tren_cao": ((-150, 80, 620), (-150, -70, 0), 22),
    "3_ben_hanh_khach": ((70, 95, 28), (4, -22, 6), 26),
    "4_ben_pha": ((-30, 30, 22), (-95, -80, 2), 26),
    "5_ben_tong_hop": ((-180, 110, 45), (-340, -60, 10), 26),
    "6_kho_bai": ((-120, -40, 35), (-330, -115, 5), 26),
    "7_neo_dau_tau_ca": ((-440, 60, 30), (-530, -45, 1), 26),
    # Tầm mắt người đi bộ (1,6 m): từ quảng trường nhìn nhà ga; trên mép bến tổng hợp nhìn tàu và cẩu
    "8_tam_mat_quang_truong": ((4, -2, QUAY + 1.6), (4, -40, QUAY + 6), 22),
    "9_tam_mat_ben_tong_hop": ((-260, -48, QUAY + 1.6), (-360, -30, QUAY + 9), 22),
}
for name, (position, target, lens) in VIEWS.items():
    camera.location = position
    camera_data.lens = lens
    camera.rotation_euler = (Vector(target) - Vector(position)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, f"preview_{name}.png")
    bpy.ops.render.render(write_still=True)

meshes = [o for o in scene.objects if o.type == "MESH"]
triangles = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
dyn_tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in DYNAMIC)
print(f"CANG_VAN_GIA_OK objects={len(meshes)} triangles={triangles} dynamic_triangles={dyn_tris} engine={scene.render.engine}")
