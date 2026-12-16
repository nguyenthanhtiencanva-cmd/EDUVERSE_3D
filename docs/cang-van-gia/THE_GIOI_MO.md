# Khám phá Vạn Gia từ góc nhìn sau vai

14/12/2026 · [Lượt chơi 34 giây](goc-nhin.webm) · [Màn hình dọc](sau-vai-doc.png) · [Bảy chặng tham quan](GIAI_DOAN_1.md)

Từ thư mục `client/`, chạy `npm run dev` rồi thêm `?cang=vangia` vào địa chỉ Vite hiển thị. Từ sa bàn đảo cũng có thể chọn biểu tượng mỏ neo. Trong cảng, chọn **Góc nhìn 3**, bấm **M** và chọn **Nhà ga hành khách**. Đi theo vạch vàng qua cầu, dừng cạnh du khách nếu muốn chụp ảnh, rồi rẽ phải ở quảng trường để đọc bảng nhà ga.

![Góc nhìn từ vai phải khi gặp du khách trên cầu dẫn. Bản đồ ở góc trái vẫn giữ đường đến nhà ga.](sau-vai.png)

## Điều khiển

| Thao tác | Bàn phím và chuột | Cảm ứng |
|---|---|---|
| Đi bộ, chạy | WASD hoặc phím mũi tên, giữ Shift để chạy | Đẩy cần, đẩy hết để chạy |
| Nhìn quanh | Giữ chuột trái và kéo, cuộn để thu phóng | Vuốt trên cảnh |
| Đổi vai trái hoặc phải | Q | Nút hai mũi tên cạnh bản đồ |
| Chọn một trong 7 điểm | M hoặc bấm bản đồ | Chạm bản đồ hoặc nút danh sách |
| Mở bảng, trò chuyện | E khi tới gần, Esc để đóng | Chạm nút tương tác và nút đóng |
| Đổi góc nhìn thứ nhất và thứ ba | V | Chọn góc nhìn ở thanh trên |

**Cách đọc bản đồ.** Tam giác trắng nằm ở vị trí người chơi, đỉnh màn hình là hướng camera. **N** chỉ hướng Bắc. Khi mới xuống phao, người chơi nhìn về phía Nam nên **N** ở phía dưới. Đường vàng đi theo các mốc dẫn đường. Hình thoi vàng chỉ đích gần hoặc nơi đường đi cắt vành trong khi đích còn xa. Chấm xanh nhạt là điểm chưa xem, xanh lục là điểm đã mở. Số mét trên thẻ chỉ tới mốc kế tiếp. Danh sách hiển thị khoảng cách thẳng tới đích.

## Skill đã đưa vào dự án

Ba tệp hướng dẫn từ [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) được đối chiếu theo mã Git của từng tệp và lưu trong `.agents/skills/` của EDUVERSE_3D cùng [giấy phép MIT](../../.agents/skills/LICENSE-threejs-skills.txt). Đây là tài liệu cho người phát triển và Codex. Trình duyệt chỉ tải mã ứng dụng.

| Skill cục bộ | Áp dụng tại cảng |
|---|---|
| [threejs-interaction](../../.agents/skills/threejs-interaction/SKILL.md) | Phân biệt thao tác kéo, đổi vai và chọn đích. Dò vật cản từ nhân vật tới camera. |
| [threejs-animation](../../.agents/skills/threejs-animation/SKILL.md) | Chuyển giữa đứng, đi và chạy theo vận tốc, điều chỉnh nhịp bước theo quãng đường thực đi. |
| [threejs-performance](../../.agents/skills/threejs-performance/SKILL.md) | Dùng lại vectơ trong mỗi khung hình, giữ lớp nền bản đồ SVG cố định và theo dõi số lệnh vẽ bằng `?cang=vangia&stats`. |

## Repo và quyết định tích hợp

Nền hiện tại là React 18.3.1, [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/introduction) 8.18.0, Drei 9.122.0 và Three.js 0.169.0. Phiên bản trong [tệp khóa](../../client/package-lock.json) là căn cứ khi chọn API từ các ví dụ mới hơn.

| Nguồn | Quyết định | Lý do |
|---|---|---|
| [pmndrs/maath](https://github.com/pmndrs/maath/tree/main/packages/maath) | Dùng trực tiếp bản 0.10.8, MIT | `easing.damp` làm mềm chuyển vai, thay đổi độ cao và khoảng lùi khi chạy. Gói đã có trong cây phụ thuộc. |
| [gkjohnson/three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Dùng tiếp bản 0.7.8, MIT | `raycastFirst` dò mặt lưới cảng và xe đẩy. Dùng chung lưới với phần kiểm tra đường đi. |
| [yomotsu/camera-controls](https://github.com/yomotsu/camera-controls) | Tham khảo cách kiểm tra vật cản ở mép camera | Bộ điều khiển hiện có phụ trách cả góc nhìn thứ nhất, sau vai và hội thoại. Chỉ một nơi cập nhật camera khi đi bộ. |
| [pmndrs/ecctrl](https://github.com/pmndrs/ecctrl) | Để dành cho thử nghiệm vật lý | Bộ điều khiển nhân vật dùng Rapier. Cầu dốc, sàn phao và mép bến hiện có kiểm tra va chạm riêng. |
| [Mugen87/yuka](https://github.com/Mugen87/yuka) | Tham khảo cho bước phát triển cư dân | Có thể dùng hành vi tránh nhau khi tăng mật độ khách. Hiện du khách đi lệch 0,9 m để chừa lối giữa cầu. |

## Những điểm cần biết khi sửa

- [Bộ điều khiển](../../client/src/world/CharacterController.jsx) gọi [hàm chuyển động và camera](../../client/src/world/vangia/shoulder.js) ở góc nhìn thứ ba tại cảng. Tốc độ tối đa khi đi và chạy lần lượt là 2,6 và 5,2 m/s. Nhân vật hãm dần khi thả phím và dừng ngay khi mở danh sách hoặc hội thoại.
- Khi đường lùi thông thoáng, góc nhìn dọc mở từ 56° lên 63° lúc chạy. Ba tia kiểm tra tâm và hai bên camera. Gặp vật cản, camera thu vào ngay rồi lùi ra dần khi hết vướng. Ở cự ly quá sát, ứng dụng ẩn mô hình người chơi để tránh nhìn xuyên ba lô.
- [Bản đồ SVG](../../client/src/ui/PortRadar.jsx) vẽ giản lược theo [mặt bằng Blender](../../assets/landmarks/cang_van_gia/build_cang_van_gia.py). Một đơn vị ngang ứng với một mét, trục X hướng Đông và Z hướng Nam. [Đường vàng](../../client/src/world/vangia/radar.js) dùng chung [mốc dẫn đường](../../client/src/world/vangia/tour.js) với thẻ hướng dẫn. Khi sửa hình dáng bến, cần cập nhật lớp nền SVG và kiểm tra lại mốc. Chỉ dẫn phục vụ mô hình quy hoạch 2030.
- Cảnh dùng nhân vật và công trình của dự án. Phiên bản này tập trung vào điều khiển, góc máy và định hướng. Vật liệu, ánh sáng và mật độ cư dân giữ theo bản mô phỏng hiện có.

## Kiểm chứng

| Cách thử | Kết quả ngày 14/12/2026 |
|---|---|
| `npm run test:vangia` trong `client/` | 20/20. [Kiểm thử camera và bản đồ](../../client/scripts/port-camera.test.mjs) so quãng đường ở bước thời gian 30, 60 và 120 Hz, đổi vai, phanh, xoay bản đồ và ghim qua khúc rẽ. [Kiểm thử cảng](../../client/scripts/van-gia.test.mjs) dùng cả mô hình GLB để thử sát tường nhà ga. |
| `npm run check` | 60/60 toàn dự án, 32 mô hình GLB web được kiểm tra, Vite đóng gói thành công. |
| Chrome 1280×800, bản đã đóng gói | Từ phao tới du khách, mở hội thoại, chạy qua cầu, quay về phía bảng nhà ga và mở bảng. Bộ đếm ghi 2 điểm đã đến, 1 nội dung đã xem. Thử đổi vai và đổi góc nhìn, không ghi nhận lỗi JavaScript trong lượt chơi. |
| Cảm ứng mô phỏng | Kiểm tra bố cục ngang và dọc, từ 320×568 đến 768×1024, gồm 568×320 và 844×390. Trên 390×844 đã thử đổi vai, chạm chọn nhà ga và đẩy cần qua cầu. Chưa đo trên điện thoại thật. |
