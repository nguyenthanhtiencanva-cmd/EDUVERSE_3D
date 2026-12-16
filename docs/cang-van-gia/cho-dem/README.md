# Chợ đêm và những đàn cá ở Bến Hèn

[Xem bốn video trong game](index.html) · [Chợ đêm](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=cho-dem) · [Lái tàu](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=lai-tau&buoi=hoanghon) · [Lặn ngắm cá](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=ran-ca) · [Bếp Sóng](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=quan-an)

## Trải nghiệm

- Chợ đêm mở từ 18 giờ đến trước 23 giờ theo đồng hồ trong game. Liên kết vào chợ đặt giờ bắt đầu lúc 19 giờ 15. Khi đi từ nơi khác, nhấn **J** để tìm đường và **T** để tua giờ. Ở quầy giữa nhấn **R** gặp chị Ngọc. Bán cá câu được 15 vỏ sò mỗi con hoặc mua một phần mực với 8 vỏ sò. Hai quầy bên là cảnh nền. Món mực tính tiền ngay và chưa có hoạt cảnh ăn riêng.
- Tại điểm câu Bến Hèn nhấn **N** để lái tàu Bình Minh. **W/S** tăng ga và lùi, **A/D** đổi hướng, **Space** phanh. Trên điện thoại dùng các nút góc dưới. Tới gần phao vàng, tàu tự giảm ga rồi dừng trong bán kính 9 m. Nhấn **K** để thả lưới, kéo bốn lần đúng nhịp xanh rồi trả cá nhỏ về biển. **N** quay mũi và tự lái về bến. **Esc** về nhanh, chỉ có mẻ cá sau khi đã phân loại. [Chuyến tàu có người lái](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=nghe-ca) vẫn hoạt động.
- Giao cả mẻ cho chị Mận tại chợ cá để nhận 24 vỏ sò. Trạng thái lưu ở trình duyệt. Nếu đã có mẻ chờ giao, liên kết ra khơi đưa người chơi đến chị Mận. Cá câu bán lẻ và mẻ cá trên tàu được tính riêng.
- Dùng **WASD** bơi, **Shift** tăng tốc, **Q/E** xoay, **V** đổi góc nhìn và **C** nổi hoặc lặn. Tối đa 66 cá thuộc ba đàn, giảm còn 41 con ở cấu hình thấp. Cá bơi theo đàn, tránh người lặn và ca nô, thay đổi độ sâu theo địa hình, triều và ánh sáng. Đây là mô phỏng cục bộ quanh người chơi. Loài cá, mật độ, giờ chợ, giá và tuyến tàu là thiết kế cho trò chơi.

## Chạy trên máy

Trong `EDUVERSE_3D/client`, chạy `npm run dev -- --host 127.0.0.1 --port 4173` khi chưa có máy chủ web. Trên Mac Apple Silicon có uv, mở một Terminal khác tại cùng thư mục, chạy `npm run ai:local` và đợi `NPC ready`. Dùng `npm run ai:local -- --check` để kiểm tra riêng mô hình và giọng. Trong game, bật loa và nhấn **R**. Gõ “Chú kể cho em nghe chuyện vui ở chợ cá với nhé” rồi nhấn Enter.

- Mô hình [Qwen3 4B MLX](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) tạo câu trả lời. [V-TTS ONNX của letrggghieu](https://huggingface.co/letrggghieu/v-tts-onnx) tạo âm thanh theo cụm câu sau khi có văn bản. Các đoạn sau được tổng hợp khi đoạn trước đang phát. Âm lượng và phổ tần điều khiển môi. Đóng hộp thoại hoặc chọn câu khác để dừng tiếng cũ. Người chơi nhập chữ, không cần micro. Câu trả lời tự do có thể sai, giọng có thể bỏ qua từ ngoài bảng phiên âm.
- Máy chủ nhận `POST /reply` và `POST /speak` tại `127.0.0.1:18472` từ trang cùng máy dùng cổng 4173 hoặc 3000. Không gửi câu hỏi lên dịch vụ bên ngoài. Lần đầu cần mạng để tải gói và trọng số khoảng 2,3 GiB vào `.island-ai` đã loại khỏi Git. Mô hình dùng cho bản thử phi thương mại, xem [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/) và [ghi chú nguồn](../hanh-trinh/README.md).
- Tám tệp dự phòng mới bổ sung cho 48 câu có sẵn. Tái tạo bằng `uv run --python 3.12 --with onnxruntime --with scipy --with huggingface-hub node scripts/island-voice.mjs --extra`. Bảng phiên âm bổ sung dựa trên Popular.txt từ viphoneme 3.0.0, kèm [giấy phép](../../../client/scripts/island-ipa-LICENSE.txt). Nếu máy chủ tắt, game vẫn phát câu cố định. Nếu lỗi giữa một câu AI tự do, văn bản vẫn hiện.
- Chị Mận, chú Hòa, chị Ngọc và thuyền trưởng sử dụng bốn lưới Meshy khác nhau có sẵn trong dự án. Blender xuất thêm `market_hoa.glb` và `market_mai.glb` cho chú Hòa và chị Ngọc, lần lượt 10.240 và 10.284 tam giác trước nén. Dùng tùy chọn `--market` của `assets/characters/build_island_residents.py` và `npm run models:compress -- market_`. Các hộ dân tiếp tục dùng biến thể của hai lưới cư dân. Môi và mắt dùng biến dạng đỉnh theo mốc khuôn mặt.

## Kiểm tra

`npm run check` chạy 120 bài, kiểm tra 39 GLB và dựng Vite. Bộ bổ sung `node --test scripts/van-gia-night.test.mjs` kiểm tra lái tàu, thanh toán, giờ chợ, đàn cá, lưới và phát giọng. Chrome đã thử màn hình 968 × 605 và mô phỏng cảm ứng 390 × 844, chạy hết chuyến tự lái, tải lại trang để giao cá và thử cả hai giọng đọc.
