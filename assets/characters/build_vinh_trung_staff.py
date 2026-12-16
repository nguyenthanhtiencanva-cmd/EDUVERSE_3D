"""
Cô giáo, thầy giáo và bác bảo vệ Phân hiệu Vĩnh Trung (NPC có hội thoại [E] trong CampusLife).

Dùng lại build_student của build_vinh_trung_students.py: thân MPFB2 người Châu Á, áo sơ mi và quần MakeHuman CC0
nhuộm màu theo spec, cổ áo bẻ, nẹp, cúc, thắt lưng; tóc MakeHuman; một vật liệu atlas cho thân (MAT_Body) và
một cho tóc (MAT_Hair). Không ba lô, không khăn quàng. Node đặt tên Staff_Body, Staff_Hair_0.

- Cô giáo: áo sơ mi hồng phấn, quần âu sẫm, tóc buộc thấp (kho MakeHuman không có áo dài).
- Thầy giáo: áo sơ mi xanh nhạt, quần âu ghi, tóc ngắn; có thêm clip Point (chỉ bảng).
- Bác bảo vệ: bộ đồng phục xanh rêu, phù hiệu vàng trên ngực trái, tóc muối tiêu.
Clip: Idle, Walk, Run, Talk, Wave (+ Point cho thầy giáo); bỏ Sit, RaiseHand vì không dùng.

Chạy:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python assets/characters/build_vinh_trung_staff.py -- --preview
Kết quả: assets/web-models/staff_*.glb, assets/characters/reviews/staff_vinh_trung_{front,back}.png,
bản .blend để QA trong --blend-dir (mặc định ~/.cache/eduverse_mpfb/students_blend).
"""

import argparse
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import build_vinh_trung_students as V  # noqa: E402

COMMON = {
    "height": 0.5, "scarf": "none", "backpack": False, "prefix": "Staff",
    "bottom": "trousers", "shoes": "sneakers", "shoe_color": "#2B2522",
    "drop_clips": ("Sit", "RaiseHand"),
    # Vải MakeHuman có hình in và túi quần: giảm tương phản để áo sơ mi, quần âu trơn màu
    "shirt_contrast": 0.07, "pants_contrast": 0.12,
    "neck_keep": 0.06,  # giữ da cổ dưới chỗ hở cổ áo (cổ người lớn dài hơn)
}
BELT = "#231F1C"  # thắt lưng da đen

# Tuổi MPFB: 0,5 = 25 tuổi, 1,0 = 90 tuổi (0,62 khoảng 33 tuổi, 0,76 khoảng 50 tuổi)
STAFF_SPECS = [
    {
        **COMMON, "id": "staff_teacher_female", "label": "Cô giáo",
        "gender": 0.0, "age": 0.6, "muscle": 0.35, "weight": 0.42, "target_h": 1.57,
        "skin_tint": "#F6DFCD", "hair": ["ponytail01"], "hair_tint": "#1C1614", "top": "f",
        "shirt": "#F2D7DE", "pants": "#26272E", "badge": False, "palette": {"belt": BELT},
        "extra_clips": ("Wave", "Talk"),
    },
    {
        **COMMON, "id": "staff_teacher_male", "label": "Thầy giáo",
        "gender": 1.0, "age": 0.64, "muscle": 0.45, "weight": 0.45, "target_h": 1.67,
        "skin_tint": "#F0D4BE", "hair": ["short02"], "hair_tint": "#1E1916", "top": "m",
        "shirt": "#D3E3F4", "pants": "#3A3E47", "badge": False, "palette": {"belt": BELT},
        "extra_clips": ("Wave", "Talk", "Point"),
    },
    {
        **COMMON, "id": "staff_guard", "label": "Bác bảo vệ",
        "gender": 1.0, "age": 0.78, "muscle": 0.5, "weight": 0.55, "target_h": 1.64,
        "skin_tint": "#E6C2A3", "hair": ["short04"], "hair_tint": "#77726D", "top": "m",
        "shirt": "#66734F", "pants": "#4D5640", "badge": True, "palette": {"badge": "#D7A93A", "belt": BELT},
        "extra_clips": ("Wave", "Talk"),
    },
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--only")
    parser.add_argument("--blend-dir", default=str(V.S.CACHE_DIR / "students_blend"))
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    specs = [sp for sp in STAFF_SPECS if not args.only or sp["id"] == args.only]
    glbs = [V.build_student(sp, Path(args.blend_dir)) for sp in specs]
    if args.preview:
        V.render_preview(glbs, name="staff_vinh_trung", spacing=0.9)


if __name__ == "__main__":
    main()
