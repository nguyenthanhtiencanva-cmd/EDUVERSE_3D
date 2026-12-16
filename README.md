# DU LỊCH VĨNH THỰC SỐ

Dự án tái hiện không gian du lịch và khám phá đảo Vĩnh Thực (Móng Cái, Quảng Ninh) trên môi trường 3D tương tác Web (Website + PWA), định hướng phong cách **Stylized Realistic (Style C)**.

## 📌 Tổng Quan Dự Án
- **Mục tiêu:** Tái tạo khuôn viên trường học thực tế (dự kiến: *Trường TH&THCS Vĩnh Thực*).
- **Công nghệ nền tảng:** Blender, Three.js / React Three Fiber, React, Zustand, Tailwind CSS, Vite. Triển khai trên Vercel.
- **Phong cách thị giác:** Stylized Realistic (Style C - hình khối rõ nét, tối ưu hiệu năng WebGL/Mobile, thân thiện như Roblox nhưng bám sát kiến trúc thực).
- **Quy mô mở rộng:** Dự kiến hỗ trợ 10--50 người chơi đồng thời ở giai đoạn sau. Hiện chưa có phần nhiều người chơi.

## 📁 Cấu Trúc Thư Mục
```text
EDUVERSE_3D/
├── assets/          # Mô hình 3D, textures, âm thanh
│   ├── school/      # Công trình, sân bãi, cây xanh, props
│   ├── characters/  # Avatar người chơi
│   └── textures/    # Texture atlas, material maps
├── client/          # Ứng dụng Web / PWA (React + React Three Fiber)
├── server/          # Dành cho backend nhiều người chơi (hiện chỉ có thư mục rỗng)
└── docs/            # Tài liệu kiến trúc, hồ sơ khảo sát, mặt bằng
    └── EDUVERSE_3D_PROJECT_HANDOFF.md
```

## 📋 Tài Liệu & Dữ Liệu Dự Án (Project Documentation & Backups)
Toàn bộ tài liệu kỹ thuật, hồ sơ bàn giao, kế hoạch triển khai và nhật ký phân tích được sao lưu trực tiếp trong thư mục `docs/`:
- **Kiểm duyệt & bản thiết kế nâng cấp (14/11/2026):** [docs/EDUVERSE_3D_UPGRADE_BLUEPRINT.md](docs/EDUVERSE_3D_UPGRADE_BLUEPRINT.md)
- **Hồ sơ bàn giao & bối cảnh dự án:** [docs/EDUVERSE_3D_PROJECT_HANDOFF.md](docs/EDUVERSE_3D_PROJECT_HANDOFF.md)
- **Thiết kế kiến trúc kỹ thuật & Pipeline:** [docs/architecture/EDUVERSE_3D_TECHNICAL_BLUEPRINT.md](docs/architecture/EDUVERSE_3D_TECHNICAL_BLUEPRINT.md)
- **Báo cáo khảo sát mặt bằng & Kiến trúc thực tế:** [docs/school-blueprint/SCHOOL_SITE_PLAN_ANALYSIS.md](docs/school-blueprint/SCHOOL_SITE_PLAN_ANALYSIS.md)
- **Quy chuẩn lưới & Hướng dẫn Blockout 3D:** [docs/architecture/BLOCKOUT_3D_SPECIFICATION.md](docs/architecture/BLOCKOUT_3D_SPECIFICATION.md)
- **Kịch bản tự động sinh Blockout 1:1:** [assets/school/generate_blockout.py](assets/school/generate_blockout.py)
- **File mô hình 3D Blender dự án:** [assets/school/school_campus_blockout.blend](assets/school/school_campus_blockout.blend)
- **File 3D WebGL GLB xuất bản:** [assets/school/school_campus_blockout.glb](assets/school/school_campus_blockout.glb)
- **Kho ảnh tư liệu khảo sát thực tế:** [docs/school-blueprint/reference_photos/](docs/school-blueprint/reference_photos/)
- **Quy tắc sao lưu dữ liệu:** Mọi tài liệu thiết kế, phân tích, đặc tả yêu cầu, nhật ký tiến độ sẽ luôn được ghi và sao lưu trực tiếp vào cây thư mục của dự án (`docs/`).

---

## 🚀 Trải Nghiệm 3D Trực Tiếp Trên Trình Duyệt

- **Bản trực tuyến:** [https://client-gilt-eta-41.vercel.app](https://client-gilt-eta-41.vercel.app)
- **Chạy trên máy:**
  ```bash
  cd client
  npm install
  npm run dev
  ```
  Sau đó mở [http://localhost:3000](http://localhost:3000). Điện thoại cùng Wifi mở theo địa chỉ "Network" mà Vite in ra.
- **Mô hình 3D:** bản nguồn nằm ở `assets/web-models/`. Sau khi sửa hoặc thêm mô hình, chạy `npm run models:compress` trong `client/` để sinh bản nén vào `client/src/assets/models/` (cần mạng ở lần chạy đầu để tải công cụ `gltf-transform`).
- **Lưu ý:** `node_modules` phải được cài trên chính máy đang chạy. Bản cài từ hệ điều hành khác (đồng bộ qua Google Drive) sẽ không build được.

### Các không gian
- **[Chợ đêm Bến Hèn, tự lái tàu, lặn ngắm cá và lồng tiếng AI](docs/cang-van-gia/cho-dem/README.md)** mở từ `?cang=vangia&den=dao&diem=cho-dem`. [Xem bốn video](docs/cang-van-gia/cho-dem/index.html).
- **[Chuyến biển Bình Minh và hội thoại AI tiếng Việt](docs/cang-van-gia/nghe-ca/README.md)** mở bằng `?cang=vangia&den=dao&diem=nghe-ca`. Nhấn **K** thả và kéo lưới, **N** về bờ. [Xem hai video trải nghiệm](docs/cang-van-gia/nghe-ca/index.html).
- **[Chợ cá, Bếp Sóng và sáu dấu khám phá](docs/cang-van-gia/cho-ca/README.md)** mở bằng `?cang=vangia&den=dao&diem=cho-ca`. Nhấn **R** trò chuyện, **K** câu cá, **O** đóng mở cửa nhà và **J** mở sổ. [Ảnh và hai video có tiếng](docs/cang-van-gia/cho-ca/index.html).
- **[Ca nô vòng đảo, đồ bơi và đường làng](docs/cang-van-gia/ca-no/README.md)** mở bằng `?cang=vangia&den=dao&diem=ca-no`. Lái qua 34 phao, phanh và nhấn **F** để xuống nước. [Xem ba video trong game](docs/cang-van-gia/ca-no/index.html).
- **[Xe máy, đi bộ, bơi và lặn trên đảo Vĩnh Thực](docs/cang-van-gia/toan-dao/README.md)** mở bằng `?cang=vangia&den=dao`. Nhấn **M** chọn điểm đến, **F** xuống xe, **C** lặn hoặc nổi và **T** tua chu kỳ ngày đêm. [Xem hai video trải nghiệm](docs/cang-van-gia/toan-dao/index.html).
- **[Lái xe và đi bộ ở Bến Hèn, Đầu Đông](docs/cang-van-gia/kham-pha-dao/README.md)** mở bằng `?cang=vangia&den=xe`. Nhấn **F** khi tới mỗi bãi để xuống xe. Mở thẳng cảnh đi bộ bằng `?cang=vangia&den=ben-hen` hoặc `?cang=vangia&den=dau-dong`. [Xem phim lái xe và khẩu hình](docs/cang-van-gia/kham-pha-dao/index.html).
- **[Mua vé, lên tàu và lái xe điện ở Vĩnh Thực](docs/cang-van-gia/hanh-trinh/README.md)** mở bằng `?cang=vangia&den=ve`. Bấm loa, nhấn **F** ở quầy 02 rồi làm theo chỉ dẫn. [Xem phim và các chặng](docs/cang-van-gia/hanh-trinh/index.html).
- **[Đi vào nhà ga Vạn Gia](docs/cang-van-gia/nha-ga/README.md)** mở bằng `?cang=vangia&den=cua&tiet=mua`. Giữ **W** qua cửa trượt, bấm loa để nghe tiếng mưa và lời thoại Việt. [Xem ảnh và phim ngoại tuyến](docs/cang-van-gia/nha-ga/index.html).
- **[Nhà ga, tàu, cây ven bờ, nét mặt và âm thanh 3D](docs/cang-van-gia/chi-tiet/README.md)** tại `?cang=vangia`. Bật loa cạnh biểu tượng mặt trăng rồi quay về phía tàu để nghe hướng động cơ thay đổi. [Video có âm thanh](docs/cang-van-gia/chi-tiet/trai-nghiem.webm).
- **[Ánh sáng, biển và cư dân Vạn Gia](docs/cang-van-gia/anh-sang/README.md)** mở bằng `?cang=vangia&buoi=hoanghon` hoặc `?cang=vangia&buoi=dem`. [So sánh trước và sau](docs/cang-van-gia/anh-sang/index.html) · [Video 33 giây](docs/cang-van-gia/anh-sang/van-gia.webm).
- **[Đi bộ sau vai tại Vạn Gia](docs/cang-van-gia/THE_GIOI_MO.md)** mở trực tiếp bằng `?cang=vangia`. Giữ **Shift** để chạy, **Q** đổi vai, **M** chọn đích và **E** tương tác. [Xem lượt chơi từ bến phao tới nhà ga](docs/cang-van-gia/goc-nhin.webm).
- **[Nhân vật Cảng Vạn Gia](docs/cang-van-gia/nhan-vat/README.md)** có trang xem 3D tại `?nhanvat=vangia`. Chọn bến ca nô hoặc bến phà, kéo để xoay và bấm **Vẫy chào**. Trong cảnh cảng, mở **Các điểm → Xem nhân vật 3D**.
- **[Cảng Vạn Gia](docs/cang-van-gia/GIAI_DOAN_1.md)** mô phỏng theo quy hoạch 2030. Khi đi bộ, mở **Các điểm** để chọn một trong bảy chặng. Theo mũi tên đến gần người hướng dẫn hoặc bảng, bấm `E` hoặc chạm nút tương tác. Ứng dụng lưu riêng số điểm đã đến và số nội dung đã xem trên từng trình duyệt.
- **Bản đồ đảo Vĩnh Thực (mặc định):** địa hình thật từ dữ liệu Copernicus phủ ảnh vệ tinh Sentinel-2, có ghim địa danh, danh sách **Các chặng** và thẻ thông tin. Tọa độ địa danh nằm trong `client/src/education/island-places.json`.
- **Sa bàn đảo vẽ tay (bản cũ, mở bằng `?map=old`):** nhìn toàn cảnh từ trên cao, 6 góc nhìn có sẵn (toàn đảo, cảng Vạn Gia, phân hiệu Vĩnh Trung, Trường TH&THCS Vĩnh Thực, hải đăng, cảng Vụng Dầm).
- **Phân hiệu Vĩnh Trung:** khuôn viên trường tỷ lệ 1:1, có chế độ tham quan.
- **Trạm hải đăng Vĩnh Thực (1962):** leo cầu thang sườn đồi và cầu thang xoắn trong tháp lên ban công.

### Tính năng
- **Flycam:** xoay, phóng to/thu nhỏ, chuyển nhanh giữa các góc nhìn có sẵn.
- **Đi bộ góc nhìn thứ ba:** phím `W, A, S, D` hoặc mũi tên để đi, `Shift` để chạy, `Space` để nhảy, kéo chuột để xoay, `E` để lên/xuống tháp hải đăng. Điện thoại dùng cần điều khiển ảo.
- **Bản đồ mini:** hiện vị trí và hướng nhìn của nhân vật.
- **Điểm tham quan (POI):** bấm vào huy hiệu để xem thông tin và ảnh thực địa.
- **Ánh sáng:** ban ngày, hoàng hôn, ban đêm.
- **Chất lượng hình ảnh:** ba mức Thấp, Vừa, Cao (nút đồng hồ trên thanh công cụ). Ứng dụng tự hạ mức khi máy chạy chậm, cho đến khi người dùng tự chọn.
- **Đo hiệu năng:** thêm `?stats` vào cuối địa chỉ trang để xem FPS, số lệnh vẽ và số tam giác.
