# Một ngày ở xóm biển Vĩnh Thực

[Xem hai video có tiếng](index.html) · [Đến sân nhà bác Bình](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=xom-bien) · [Đến bếp lúc hoàng hôn](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=nha-dan&buoi=hoanghon) · [Lái ca nô](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=ca-no&buoi=hoanghon)

Các liên kết chơi dùng máy chủ cục bộ. Khi cần khởi động lại, vào `EDUVERSE_3D/client` và chạy `npm run dev -- --host 127.0.0.1 --port 4173` khi cổng trống. Album và hai video WebM vẫn mở được trong Chrome khi tắt máy chủ.

## Thử trong game

- Từ sân Bến Hèn, giữ W khoảng 2 giây. Dùng Q/E hoặc kéo màn hình để nhìn quanh. H hướng về cửa. Khi đứng tại bàn trà, cần đi vòng qua ghế trước khi ra cửa. Biểu tượng nhà vàng trên bản đồ nhỏ chỉ các nhà có thể vào. V đổi góc nhìn ngoài trời. Máy quay tự chuyển sang góc nhìn thứ nhất trong nhà.
- T bật hoặc tắt tua nhanh ×20. Hộ bác Bình bắt đầu đi chăm cây khoảng 08:35, vào bếp khoảng 17:29, dọn bàn trà khoảng 19:08, nghỉ tối khoảng 21:35. Các hộ dùng cùng lịch mẫu với giờ lệch nhau. Một ngày bình thường trong game dài 8 phút. Esc tạm dừng đồng hồ và chuyển động.
- F khi dừng xe hoặc ca nô để xuống, đến gần rồi nhấn F để lên lại. Người chơi có thể bơi từ bãi ra ca nô. Nút **Ra ca nô** gần cảng đưa người chơi đến sát mạn rồi phát đoạn lên tàu. Tăng ga bằng W, phanh bằng phím cách. [Xem tuyến phao](../ca-no/index.html).

## Thay đổi kỹ thuật

Các tệp dưới đây ở `client/src/world/roam`.

- `settlement.js`, `household.js`, `village.js`, `contact.js` tạo 82 căn có nền tương đối phẳng trong 234 nhà mô phỏng. Ba kiểu mái dùng chung mặt bằng. Đồ đạc, tường và hai bên hiên có hộp va chạm xoay. Bậc thềm nội suy độ cao. Xe máy chỉ ở ngoài. Cần máy quay thu ngắn khi vướng nhà hoặc cây. Nội thất được vẽ gần người chơi.
- `surfaces.js` dùng bản đồ dữ liệu tuyến tính liền mép tạo bằng mã, 1024 × 1024 hoặc 512 × 512 ở mức thấp. RG lưu pháp tuyến, B lưu độ nhám, A lưu hạt bề mặt. Màu vật liệu lấy từ màu đỉnh và hoa văn tính theo tọa độ. Đường, đất, gỗ, gạch bông, tường và mái dùng MeshStandardMaterial. Mặt đường và mái đổi độ nhám theo nước mưa.
- `reflection.js` và `Ocean.jsx` dùng camera phản xạ phẳng theo mực triều, làm lệch hình theo sóng và vệt tàu. Giới hạn bộ đệm 448 px và 18 lần/giây ở mức trung bình, 768 px và 30 lần/giây ở mức cao. Tắt lượt vẽ này khi lặn, ở trong nhà, ở cao hoặc khi chọn chất lượng thấp. Phản chiếu sóng là phép xấp xỉ.
- `Foliage.jsx` và `Landscape.jsx` bổ sung rễ, gân lá, ánh sáng xuyên tán, bụi hoa, cỏ gió và dừa gần có bóng. Nhà xa dùng lưới giản lược. Cây, cỏ và nhà được vẽ hàng loạt.
- `Residents.jsx` tái sử dụng tối đa 10 người gần nhất theo hai nhóm nam nữ, 4 ở mức thấp. Mỗi cư dân đi theo các điểm cố định từ sân qua cửa vào bếp, bàn trà và giường. Hai mẫu Meshy cục bộ có trang phục, nón gắn liền. Tư thế nghỉ đổi trực tiếp khi đến giường. Tay và đạo cụ chưa có ràng buộc tiếp xúc ở thời gian chạy. Các hộ, tên, nội thất và sinh hoạt đều là hư cấu.
- `transfer.js` và `Explorer.jsx` phối hợp đi bộ, ngồi lái, co gối, bơi, hướng nhìn và gợn nước. Phần lên xuống theo quỹ đạo nội suy và xương nhân vật. Bộ điều khiển khóa ga trong lúc chuyển tư thế. Vị trí mô phỏng đổi trước, hình ảnh chuyển dần đến vị trí mới.

## Dựng lại và kiểm tra

Chạy từ `EDUVERSE_3D/client` với Blender 5.3 cùng các skill Blender ở `~/.agents/skills`. Có thể dùng `--skills` để trỏ tới thư mục khác. Nếu có sẵn glTF Transform CLI 4.1.1, đặt `GLTF_TRANSFORM_BIN` thành đường dẫn của chương trình để nén ngoại tuyến.

```sh
blender -b --factory-startup --python-exit-code 1 -P ../assets/characters/build_island_residents.py -- /tmp/vinh-thuc-residents --review
npm run models:compress -- resident_
npm run check
```

Blender lấy `port_ngu_dan.glb` và `port_ban_hang.glb` trong `assets/web-models`. Kiểm tra lưới, UV, vòng lặp và xem hình nhiều góc trước khi xuất. Hai nhân vật lần lượt có 10.354 và 10.200 tam giác. Mỗi mẫu có Idle, Walk, Cook, Tea, Tend và Rest. Không gửi yêu cầu mới tới Meshy.

Ngày 16/12/2026, 98 bài kiểm tra đạt, kiểm kê 37 GLB và Vite dựng thành công. `scripts/van-gia-residents.test.mjs` kiểm tra đường đi của khách ở từng nhà, lịch từng phút trong 24 giờ, liên kết hoạt ảnh, camera, chuyển phương tiện và chế độ phản chiếu. Đã thử Chrome trên máy tính và khung nhìn điện thoại 390 × 844 mô phỏng, kiểm tra bốn liên kết, hình và tiếng của hai video. Chưa đo trên điện thoại thật.
