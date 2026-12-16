# Vĩnh Thực · Từ xe điện xuống bãi biển

[Xem hai phim và ảnh chụp trong trò chơi](index.html) trên Chrome. Trang này đọc tệp ngay trong thư mục. Các nút vào trò chơi dùng máy chủ cục bộ ở cổng 4173. Để khởi động lại, chạy `npm run dev -- --host 127.0.0.1 --port 4173` trong `EDUVERSE_3D/client` khi cổng trống.

| Bắt đầu | Thao tác |
| --- | --- |
| [Lái xe từ Vạn Gia](http://127.0.0.1:4173/?cang=vangia&den=xe) | Giữ W để tăng tốc, S để hãm và lùi, A/D để lái, phím cách để phanh. Nhấn F khi thấy **Xuống xe**. Xe tự đỗ bên lề. |
| [Bãi Bến Hèn](http://127.0.0.1:4173/?cang=vangia&den=ben-hen) · [Bãi Đầu Đông](http://127.0.0.1:4173/?cang=vangia&den=dau-dong) | WASD để đi bộ, Shift để chạy, kéo chuột hoặc Q/E để xoay, V đổi giữa góc nhìn sau vai và góc nhìn thứ nhất. Dùng nút hướng và vuốt trên màn hình cảm ứng. |
| Trở lại đường | Nhấn F từ bất cứ đâu trên bãi hoặc chạm **Trở lại xe**. Xe đợi làn trống rồi nhập làn. Esc tạm dừng hoặc tiếp tục. Ở cuối tuyến chọn **Vào tham quan hải đăng**. |
| [Quầy 02](http://127.0.0.1:4173/?cang=vangia&den=ve) | Nhấn F và chọn **Nghe thoại**. Có thể tiếp tục [mua vé và lên tàu](../hanh-trinh/README.md). |

Mỗi bãi có một đoạn cát dài khoảng 132 m để khám phá. Có khách đi dạo và chụp ảnh, tiếng bước chân, dấu chân và âm thanh sóng theo vị trí. Người chơi có thể đi vòng quanh ghế và ô tới gần mép nước. Hiện chưa có bơi hoặc đi bộ xuyên đảo. Khi quay về xe, nhân vật chuyển về chỗ ngồi ngay.

## Dữ liệu và mô phỏng

- Từ thư mục `client`, chạy `npm run coast:build` để tạo lại `src/education/van-gia-coast.json` từ lưới độ cao Copernicus GLO-30 ở `public/terrain/vinh-thuc.f32`, siêu dữ liệu đi kèm, các tuyến trong `island-road-lines.json` và địa danh trong `island-places.json`. Không cần tải dữ liệu mới.
- 171 mẫu dọc tuyến lưu tọa độ, cao độ đường, độ cao mặt đất và các đỉnh lân cận. Trò chơi làm mượt độ dốc, uốn đường theo dữ liệu gốc và rút ngắn hành trình còn 680 m. Bến Hèn ở mốc 168 m, Đầu Đông ở mốc 388 m. Các điểm đỗ và lối xuống được sắp đặt để chơi. Khoảng cách này chỉ dùng trong trò chơi.
- Mỗi bãi có 45 mặt cắt trên đoạn bờ 440 m. Mốc cao độ 1 m dùng để ước lượng hình dáng bờ biển. Độ phân giải lưới khoảng 30 m, hướng mặt cắt và vị trí Đầu Đông còn gần đúng. Cảnh chưa mô phỏng thủy triều, không dùng để dẫn đường.
- 12 xe tự chạy theo hai chiều, điều chỉnh khoảng cách và giảm tốc khi mưa. Xe người chơi có trợ lái và chờ khoảng trống khi nhập làn. Lưu lượng xe được mô phỏng.
- Khuôn mặt dùng cường độ và phổ âm thanh để điều khiển độ mở hàm, độ tròn và độ rộng của môi. Mắt, má và lông mày chuyển động bổ trợ. Đây là khẩu hình ước lượng theo tiếng nói, chưa khớp từng âm vị tiếng Việt.

## Kiểm tra

Chạy `npm run check` trong `client`. Bốn bài kiểm thử trong `scripts/van-gia-mobility.test.mjs` kiểm tra nội suy độ cao, cự ly xe, đỗ và nhập làn, giới hạn đi bộ, va chạm và phản ứng khẩu hình. Phim ghi trực tiếp hình 3D và âm thanh. Ảnh có cả giao diện điều khiển. Lượt thử trên Chrome đã đi qua hai bãi tới hải đăng và thử cảm ứng mô phỏng 390 × 844.

## Nguồn

- © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018. Produced using Copernicus WorldDEM-30.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
- Giọng tổng hợp [V-TTS ONNX của letrggghieu](https://huggingface.co/letrggghieu/v-tts-onnx), [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/), dùng cho bản thử giáo dục phi thương mại.
