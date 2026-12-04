"""Giảm tải 3 mô hình 3DLabTools (đợt thử ở Cảng Vạn Gia) để dùng trên web.

File gốc tải về nằm trong assets/thirdparty/3dlabtools/ (không commit: giấy phép cấm phát tán lại file gốc).
Kết quả là bản đã sửa, ghi vào assets/web-models/, rồi nén bằng `npm run models:compress` trong client/.

Chạy:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python assets/props/build_3dlabtools_pilot.py

- Cây (tre, chuối): gốc tọa độ ở chân cây, phóng theo chiều cao thật, giảm tam giác bằng Decimate,
  bỏ ảnh ORM (dùng độ nhám cố định), 1 vật liệu MAT_*.
- Xe đẩy: gộp 22 mesh thành 1, nướng (bake) màu của 19 vật liệu đục vào một ảnh atlas,
  giữ riêng 2 vật liệu cần trong suốt (mép lá mái, chữ trên biển) -> 3 vật liệu.
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "assets", "thirdparty", "3dlabtools")
OUT = os.path.join(ROOT, "assets", "web-models")

PLANTS = [
    # (file gốc, file xuất, tên, chiều cao thật (m), số tam giác đích, vật liệu)
    ("young_bamboo_plant.glb", "cay_tre.glb", "Cay_tre", 4.2, 3000, "MAT_Cay_tre"),
    ("mature_banana_tree.glb", "cay_chuoi.glb", "Cay_chuoi", 4.0, 2500, "MAT_Cay_chuoi"),
]
CART = ("mobile_vendor_cart.glb", "xe_day_hang.glb", "Xe_day_hang")
ATLAS_SIZE = 1024
ALPHA_MATERIALS = {"R2 palm edge alpha": "MAT_Xe_day_mep_la", "R34 Vietnamese sign ink atlas": "MAT_Xe_day_chu"}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(name):
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name))
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def join(meshes, name):
    bpy.ops.object.select_all(action="DESELECT")
    # Bỏ cha (empty) và áp dụng biến đổi để mọi đỉnh ở tọa độ thế giới.
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    # Bánh xe, chai, dừa dùng chung một mesh (linked duplicate): tách riêng trước khi áp dụng biến đổi.
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = obj.data.name = name
    for o in list(bpy.context.scene.objects):
        if o != obj:
            bpy.data.objects.remove(o, do_unlink=True)
    return obj


def bounds(obj):
    pts = [obj.matrix_world @ v.co for v in obj.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def base_to_origin(obj, height=None):
    """Đặt chân mô hình (giữa đáy) vào gốc tọa độ; nếu có `height` thì phóng cho đúng chiều cao thật."""
    lo, hi = bounds(obj)
    shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    scale = height / (hi.z - lo.z) if height else 1.0
    for v in obj.data.vertices:
        v.co = (v.co - shift) * scale
    obj.data.update()


def triangles(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def decimate(obj, target, weld):
    """Lưới cây do AI dựng có rất nhiều cạnh 'vây' (3+ mặt chung một cạnh), Decimate không gộp được.
    Hàn đỉnh gần nhau, tách các cạnh vây thành mép hở, rồi Decimate nhiều lượt tới số tam giác đích."""
    before = triangles(obj)
    box = bounds(obj)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context="EDGES")
    bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) > 2])
    bm.to_mesh(obj.data)
    bm.free()
    bpy.context.view_layer.objects.active = obj
    for _ in range(8):
        count = triangles(obj)
        if count <= target * 1.1:
            break
        mod = obj.modifiers.new("Decimate", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = max(target / count, 0.2)
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    remove_spikes(obj, *box)
    return before, triangles(obj)


def remove_spikes(obj, lo, hi, margin=0.03):
    """Decimate trên lưới hở đôi khi đẩy đỉnh văng ra xa thành gai nhọn: xóa mặt có đỉnh ra ngoài khung bao gốc."""
    pad = (hi - lo) * margin
    lo, hi = lo - pad, hi + pad
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    out = [v for v in bm.verts if not all(lo[i] <= v.co[i] <= hi[i] for i in range(3))]
    bmesh.ops.delete(bm, geom=out, context="VERTS")
    # Mảnh vụn còn sót sau Decimate (dưới 6 mặt) và cạnh dài bằng 0.
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    seen, crumbs = set(), []
    for face in bm.faces:
        if face in seen:
            continue
        island, stack = [], [face]
        seen.add(face)
        while stack:
            f = stack.pop()
            island.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen:
                        seen.add(g)
                        stack.append(g)
        if len(island) < 6:
            crumbs += island
    bmesh.ops.delete(bm, geom=crumbs, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def bake_from(high, low, size, image_name, extrusion):
    """Nướng màu gốc (Base Color) của bản chi tiết sang bản nhẹ, trên UV trải mới của bản nhẹ."""
    for layer in list(low.data.uv_layers):
        low.data.uv_layers.remove(layer)
    low.data.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
    bpy.ops.uv.pack_islands(margin=0.003, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    image = bpy.data.images.new(image_name, size, size, alpha=False)
    mat = bpy.data.materials.new("bake_low")
    mat.use_nodes = True
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    mat.node_tree.nodes.active = node
    low.data.materials.clear()
    low.data.materials.append(mat)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 4
    scene.render.bake.margin = 8
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion = extrusion
    scene.render.bake.max_ray_distance = extrusion * 4
    high.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)
    image.pack()
    return mat, node


def clean(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.0001)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def finish_plant_material(mat, node, name):
    """Một vật liệu đục: ảnh màu đã nướng, không kim loại, nhám đều (lá cây)."""
    mat.name = name
    bsdf = principled(mat)
    mat.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.85
    mat.use_backface_culling = False  # lá mỏng: vẽ cả hai mặt
    node.image.name = name.replace("MAT_", "TEX_")


def export(obj, filename):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = os.path.join(OUT, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_extras=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    return path


def build_plant(src, out, name, height, target, mat_name):
    reset()
    high = join(import_glb(src), name + "_goc")
    # Ảnh ORM của bản gốc ghi kim loại ~1.0 cho cả cây (lỗi của mô hình AI): mặt kim loại không có màu
    # khuếch tán, nướng ra đen và trên web cũng tối sẫm. Cây không có kim loại: đặt về 0 trước khi nướng.
    for mat in high.data.materials:
        bsdf = principled(mat)
        for link in list(bsdf.inputs["Metallic"].links):
            mat.node_tree.links.remove(link)
        bsdf.inputs["Metallic"].default_value = 0.0
    clean(high)
    base_to_origin(high, height)
    low = high.copy()
    low.data = high.data.copy()
    low.name = low.data.name = name
    bpy.context.scene.collection.objects.link(low)
    # Hàn đỉnh cách nhau dưới 0,2% chiều cao (khoảng 8 mm với cây 4 m).
    before, after = decimate(low, target, weld=0.002 * height)
    mat, node = bake_from(high, low, 1024, name, extrusion=0.03 * height)
    finish_plant_material(mat, node, mat_name)
    bpy.data.objects.remove(high, do_unlink=True)
    lo, hi = bounds(low)
    path = export(low, out)
    print(f"[3dlt] {out}: {before} -> {after} tam giác, kích thước {tuple(round(v, 2) for v in hi - lo)} m")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, out.replace(".glb", ".blend")))
    return path


def build_cart():
    src, out, name = CART
    reset()
    obj = join(import_glb(src), name)
    clean(obj)
    base_to_origin(obj)
    mesh = obj.data

    opaque_slots = [i for i, m in enumerate(mesh.materials) if m.name not in ALPHA_MATERIALS]
    alpha_slots = [i for i, m in enumerate(mesh.materials) if m.name in ALPHA_MATERIALS]

    # UV mới cho phần đục: trải toàn bộ mặt đục lên một ảnh atlas.
    orig_uv = mesh.uv_layers.active.name
    mesh.uv_layers.new(name="Atlas")  # tham chiếu Python tới lớp UV mất hiệu lực sau khi vào Edit mode: luôn lấy lại theo tên
    mesh.uv_layers.active = mesh.uv_layers["Atlas"]
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for poly in mesh.polygons:
        poly.select = poly.material_index in opaque_slots
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.004, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Nướng màu (không ánh sáng) của các vật liệu đục vào ảnh atlas.
    atlas = bpy.data.images.new("TEX_Xe_day_hang", ATLAS_SIZE, ATLAS_SIZE, alpha=False)
    for i in opaque_slots:
        mat = mesh.materials[i]
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = atlas
        node.name = "BAKE_TARGET"
        uv = mat.node_tree.nodes.new("ShaderNodeUVMap")
        uv.uv_map = "Atlas"
        mat.node_tree.links.new(uv.outputs["UV"], node.inputs["Vector"])
        mat.node_tree.nodes.active = node
        # Các ảnh nguồn vẫn đọc UV gốc.
        for n in mat.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n is not node and not n.inputs["Vector"].links:
                src_uv = mat.node_tree.nodes.new("ShaderNodeUVMap")
                src_uv.uv_map = orig_uv
                mat.node_tree.links.new(src_uv.outputs["UV"], n.inputs["Vector"])
    # Mặt trong suốt không nướng: tạm gán ảnh rác để Cycles không báo lỗi thiếu ảnh đích.
    scratch = bpy.data.images.new("bake_scratch", 8, 8)
    for i in alpha_slots:
        mat = mesh.materials[i]
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = scratch
        node.name = "BAKE_TARGET"
        mat.node_tree.nodes.active = node

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 4
    scene.cycles.device = "CPU"
    scene.render.bake.margin = 6
    mesh.uv_layers.active = mesh.uv_layers["Atlas"]
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)

    # Vật liệu đục mới dùng ảnh atlas.
    baked = bpy.data.materials.new("MAT_Xe_day_hang")
    baked.use_nodes = True
    bsdf = principled(baked)
    tex = baked.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = atlas
    baked.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.8
    bsdf.inputs["Metallic"].default_value = 0.0

    # Chép UV atlas sang UV gốc cho mặt đục, để cả mô hình chỉ còn một bộ UV.
    for poly in mesh.polygons:
        if poly.material_index in opaque_slots:
            for li in poly.loop_indices:
                mesh.uv_layers[orig_uv].data[li].uv = mesh.uv_layers["Atlas"].data[li].uv
    mesh.uv_layers.remove(mesh.uv_layers["Atlas"])
    mesh.uv_layers.active = mesh.uv_layers[orig_uv]

    # Sắp lại vật liệu: 0 = đục (atlas), sau đó các vật liệu trong suốt.
    alpha_mats = [mesh.materials[i] for i in alpha_slots]
    remap = {i: 0 for i in opaque_slots}
    for k, i in enumerate(alpha_slots):
        remap[i] = k + 1
    new_index = [remap[poly.material_index] for poly in mesh.polygons]
    mesh.materials.clear()  # clear() đưa chỉ số vật liệu của mọi mặt về 0: gán lại sau khi dựng danh sách mới
    mesh.materials.append(baked)
    for m in alpha_mats:
        for n in list(m.node_tree.nodes):
            if n.name == "BAKE_TARGET" or n.type == "UVMAP":
                m.node_tree.nodes.remove(n)
        m.name = ALPHA_MATERIALS[m.name]
        mesh.materials.append(m)
        m.surface_render_method = "DITHERED"
        if hasattr(m, "blend_method"):
            m.blend_method = "CLIP"
    for poly, index in zip(mesh.polygons, new_index):
        poly.material_index = index
    bpy.data.images.remove(scratch)

    atlas.filepath_raw = os.path.join(SRC, "xe_day_hang_atlas.png")
    atlas.file_format = "PNG"
    atlas.save()
    atlas.pack()

    path = export(obj, out)
    lo, hi = bounds(obj)
    print(f"[3dlt] {out}: {triangles(obj)} tam giác, {len(mesh.materials)} vật liệu, kích thước {tuple(round(v, 2) for v in hi - lo)} m")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, out.replace(".glb", ".blend")))
    return path


for plant in PLANTS:
    build_plant(*plant)
build_cart()
