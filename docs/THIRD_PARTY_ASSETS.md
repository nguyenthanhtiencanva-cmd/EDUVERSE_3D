# Mô hình và tài nguyên lấy từ bên ngoài

Danh sách mọi mô hình, texture tải từ kho bên ngoài: nguồn, giấy phép, chỗ dùng trong dự án.
Mỗi lần thêm mô hình ngoài, ghi thêm một dòng ở đây.

## Quy tắc
- **File gốc tải về** để trong `assets/thirdparty/<kho>/`. Thư mục này nằm trong `.gitignore`, không đẩy lên GitHub,
  vì giấy phép của một số kho (như 3DLabTools) cấm phát tán lại file gốc. Ai cần dựng lại thì tải lại từ link nguồn bên dưới.
- **Bản đã sửa cho web** (giảm tải, đổi vật liệu `MAT_*`) mới được commit, ở `assets/web-models/` và `client/src/assets/models/`.
- Giấy phép **CC BY** bắt buộc ghi tên tác giả, nguồn và link giấy phép trong ứng dụng (mục ghi công) khi dùng.
  Giấy phép **3DLabTools Original Content License** không cần ghi công.

## Đợt thử 3DLabTools ở Cảng Vạn Gia (03/12/2026)

[Bảng kê 3DLabTools](../assets/3dlabtools.json) lưu nguồn, hồ sơ giấy phép, cảnh sử dụng, SHA-256 và thông số của từng bản gốc, bản đã xử lý và bản nén cho web.
Từ `client/`, chạy `npm run assets:check` để đối chiếu các tệp với bảng kê. Lệnh báo nếu thiếu bản gốc cục bộ và vẫn kiểm tra hai bản còn lại.
Trước khi thêm mô hình, chạy `npm run assets:check -- "/đường/dẫn/tới/thư mục"` hoặc truyền đường dẫn GLB để tìm tệp trùng. Dùng `npm run --silent assets:check -- --json` để lấy kết quả JSON.
Khi thay mô hình có chủ đích, kiểm tra lại nguồn, thông số và hình hiển thị rồi cập nhật bảng kê. Công cụ chỉ đọc tệp.

Giấy phép chung: **3DLabTools Original Content License**: không cần ghi công, được dùng thương mại, được sửa,
không được phát tán lại hay bán lại riêng file gốc. 3DLabTools giữ quyền với file gốc; sản phẩm làm ra thuộc về dự án.

| Mô hình | Nguồn | File gốc | Bản web | Dùng ở |
|---|---|---|---|---|
| Young Bamboo Plant (tre non) | [3dlabtools.com](https://3dlabtools.com/resources/young-bamboo-plant-realistic-vietnamese-tropical-vegetation-3d-model-1b53de9e) | 116.750 tam giác, 8,29 MB | `cay_tre.glb`: 2.534 tam giác, 0,15 MB | 5 bụi tre góc Tây quảng trường bến khách |
| Mature Banana Tree (chuối) | [3dlabtools.com](https://3dlabtools.com/resources/mature-banana-tree-realistic-tropical-vegetation-3d-model-e13ee9f6) | 92.608 tam giác, 6,78 MB | `cay_chuoi.glb`: 2.075 tam giác, 0,13 MB | 5 cây sau ki-ốt nước và bên Đông nhà ga |
| Mobile Vendor Cart (xe đẩy bán nước dừa) | [3dlabtools.com](https://3dlabtools.com/resources/mobile-vendor-cart-street-food-and-retail-3d-environment-asset-ca06f61c) | 6.518 tam giác, 22 mesh, 21 vật liệu, 5,35 MB | `xe_day_hang.glb`: 6.518 tam giác, 1 mesh, 3 vật liệu, 0,36 MB | quảng trường bến khách, có va chạm |

**Cách giảm tải:** `assets/props/build_3dlabtools_pilot.py` (Blender, không giao diện), rồi `npm run models:compress` trong `client/`.
- Cây: lưới do AI dựng có nhiều cạnh "vây" nên Decimate thường không gộp được. Script hàn đỉnh, tách cạnh vây, Decimate nhiều lượt,
  xóa gai và mảnh vụn, rồi nướng màu gốc sang UV mới (texture 512 sau khi nén). Ảnh ORM gốc ghi kim loại ≈ 1 cho cả cây
  (làm cây tối sẫm), nên đặt kim loại về 0.
- Xe đẩy: gộp 22 mesh, nướng màu của 19 vật liệu đục vào một ảnh atlas 1024, giữ riêng 2 vật liệu trong suốt
  (mép lá mái `MAT_Xe_day_mep_la`, chữ trên biển `MAT_Xe_day_chu`).

**Hiệu năng đo bằng `?stats` (Mac, Chrome, chất lượng Cao):** tăng 2–5 lệnh vẽ và 17–30 nghìn tam giác tùy góc nhìn
(đã tính cả lượt vẽ bóng), vẫn 60 FPS. Chưa đo trên điện thoại.

[VanGiaProps.jsx](../client/src/world/vangia/VanGiaProps.jsx) đặt và vẽ cây theo nhóm. [VanGiaModel.jsx](../client/src/world/vangia/VanGiaModel.jsx) gọi hàm trong [layout.js](../client/src/world/vangia/layout.js) để gắn xe đẩy trước khi dựng lưới va chạm.
