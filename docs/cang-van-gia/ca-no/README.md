# Vĩnh Thực · Ca nô, trang phục bơi và nhà ven biển

[Xem ba phim có âm thanh](index.html) hoặc [vào ca nô ngay](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=ca-no). Các nút chơi dùng máy chủ cục bộ. Nếu cần khởi động lại, từ `EDUVERSE_3D/client` chạy `npm run dev -- --host 127.0.0.1 --port 4173` khi cổng trống. Các tham số truy vấn cũng dùng được trên địa chỉ khác do Vite cung cấp.

## Hai cách ra khơi

1. [Từ Vạn Gia](http://127.0.0.1:4173/?cang=vangia&den=dao), dừng xe gần cảng và chọn **Ra ca nô**. Thao tác này đưa nhân vật thẳng vào ghế lái ca nô gần cảng. Có thể vào chế độ toàn đảo từ nhà xe hoặc từ tuyến xe điện.
2. Từ [Bến Hèn](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=bai-ben-hen&avatar=nam) hoặc [Đầu Đông](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=bai-dau-dong&avatar=nu), chọn **Nhìn về ca nô**. Giữ **W** để đi rồi bơi tới. Dừng khi thấy **Lên ca nô** và nhấn **F**. Chấm xanh dương trên bản đồ đánh dấu ca nô và chấm cam là xe máy.

| Thao tác | Phím |
| --- | --- |
| Lên ga, hãm và lùi | W, S |
| Đánh lái trái, phải | A, D |
| Phanh | Phím cách |
| Xuống nước khi đã giảm tốc hoặc lên ca nô gần nhất khi đang nổi | F |
| Lặn và nổi lên | C |
| Đổi đồ bơi và đồ đi đường trên bờ | B |
| Bản đồ, góc nhìn, tua giờ, tạm dừng | M, V, T, Esc |

Trên màn hình cảm ứng dùng các nút tương ứng. Nhân vật mặc áo phao khi lái, tự cất ba lô và giày khi xuống nước. Có thể bơi ra xa, lặn rồi bơi về ca nô đã đỗ. Vị trí phương tiện được giữ đến khi rời chế độ toàn đảo hoặc tải lại trang.

## Vòng phao

Ca nô bắt đầu ở phao gần nhất. Lái vào trong bán kính 22 m mô phỏng quanh phao để chuyển mục tiêu. Số phía trước là thứ tự chặng trong lượt chơi. Tên phao là số cố định trên tuyến. Ví dụ khi xuất phát ở Đầu Đông, chặng đầu hướng đến phao 11. Nhấn **M** để xem lộ trình. Chọn địa danh trên bờ sẽ chuyển sang chỉ phương hướng thẳng, có thể qua đất liền. Chọn **Theo 34 phao quanh đảo** để bắt đầu lượt mới tại phao gần nhất.

Các mốc, luồng đi, khoảng cách, thủy triều và đáy biển được dựng cho trò chơi trên bản đồ thu nhỏ. Chỉ dùng để khám phá trong game. Địa hình từ Copernicus GLO-30, tuyến đường từ dữ liệu OpenStreetMap. Không dùng bản thử để dẫn đường thực địa.

## Cách dựng và giới hạn

- `client/src/world/roam/settlement.js` bố trí 234 nhà minh họa theo ba kiểu mái. Nhà có hiên, cửa chớp, bậc thềm, chậu cây, một số có bồn nước và tấm thu năng lượng. Các vị trí được điều chỉnh để tránh nền quá dốc và mặt đường. Chưa có nội thất vào được cho nhà dân.
- `Foliage.jsx` dùng cụm lá vẽ bằng Canvas, cành, thân cây và gió cho vùng gần. Tre và chuối tái sử dụng mô hình [3DLabTools đã có trong dự án](../../THIRD_PARTY_ASSETS.md). Mô hình xa dùng mức chi tiết thấp.
- `contact.js` xử lý tiếp xúc giữa nhân vật hoặc xe máy với nhà, cây, xe đi qua và phương tiện đang đỗ. Mô hình dùng hộp xoay và đĩa, đẩy ra khỏi vật cản, trượt và giảm tốc theo hướng va chạm. Tàu lấy mẫu đáy dưới mũi, đuôi, hai mạn và kiểm tra tàu khác. Chưa có mô phỏng biến dạng hay hư hỏng.
- `marine.js` và `Ocean.jsx` dùng sóng nền để tính độ nhấp nhô và nghiêng thân tàu. Dấu sóng gần nhất được lưu theo vị trí và thời gian để tạo gợn nước và bọt sau chân người, tay bơi và động cơ. Đây là mô phỏng thời gian thực đơn giản.
- Trang phục dùng bộ xương MPFB của du khách nam và nữ có sẵn. Chuyển động lái và bơi lấy từ các clip Blender của nhân vật Meshy trong dự án. Nhân vật nam dùng mô hình MPFB khi đổi từ mẫu Meshy sang bộ bơi nên khuôn mặt và vóc dáng có thể khác nhẹ.

## Tái tạo và kiểm tra

Từ thư mục `EDUVERSE_3D`, chạy Blender với các tệp du khách gốc và thư mục skill trên máy.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/characters/build_island_swim.py -- "$HOME/.agents/skills" /private/tmp/vinh-thuc-swim-review review
```

Tệp phụ kiện `swim_male.glb` có 956 tam giác, `swim_female.glb` có 936. Đã kiểm tra lưới và các góc nhìn. Blender Asset QA đạt tiêu chí game, có cảnh báo gấu quần cách mặt đất 0,555 m và 0,53 m. Giữ độ cao này để khớp xương khi mặc.

Từ `client` chạy `npm run check`. Các kiểm thử trong `scripts/van-gia-marine.test.mjs` lái bằng tín hiệu ga và lái mô phỏng từ cả ba điểm xuất phát qua 34 phao, kiểm tra va chạm, lùi khỏi bờ, sóng, thay trang phục và lên xuống tàu. `scripts/van-gia-island.test.mjs` chạy với cây và nhà đã đặt trên bản đồ. Chrome đã chạy thử chặng đầu, xuống nước và lên lại, cả trên màn hình cảm ứng mô phỏng.

© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018. Produced using Copernicus WorldDEM-30. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).

