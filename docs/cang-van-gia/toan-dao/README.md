# Vĩnh Thực · Khám phá toàn đảo

Bản mới có [ca nô, đồ bơi, nhà dân và va chạm](../ca-no/README.md). Các video dưới đây ghi lại giai đoạn trước.

[Xem hai video và ảnh trong trò chơi](index.html) hoặc [lái xe từ cảng](http://127.0.0.1:4173/?cang=vangia&den=dao). Để chạy lại máy chủ khi cổng 4173 trống, vào thư mục `EDUVERSE_3D/client` và chạy `npm run dev -- --host 127.0.0.1 --port 4173`. Có thể dùng địa chỉ khác do Vite cung cấp và giữ nguyên phần truy vấn.

## Vòng chơi đầu tiên

1. Ở nhà xe sau chuyến tàu, chọn **Xe máy · Khám phá toàn đảo**. Trên tuyến xe điện chọn **Xe máy · Toàn đảo**. Nếu đã xuống xe tại một trong hai bãi, chọn **Bơi và khám phá đảo** để bắt đầu ngay tại bãi đó.
2. Nhấn **M**, chọn một trong 8 điểm trên bản đồ. Xe tự chạy theo đường tô vàng. Nhấn **G** để bật hoặc tắt dẫn đường. Dùng **W/S** để tăng ga, hãm và lùi, **A/D** để rẽ, phím cách để phanh. Bấm phím lái để giành lại quyền điều khiển.
3. Khi xe dừng, nhấn **F** để xuống. Đi bộ bằng **WASD**, giữ **Shift** để chạy, kéo chuột hoặc dùng **Q/E** để xoay. Người chơi được rời đường. Khi lội đủ sâu, nhân vật tự bơi. **C** để lặn hoặc nổi, phím cách cũng cho phép nổi lên. Độ lặn giới hạn theo đáy biển và tối đa 3,7 m.
4. Nút **Nhìn về xe** xoay người chơi về hướng chấm cam trên bản đồ nhỏ. Giữ **W** để bơi vào bờ và đi về xe. Đến trong phạm vi 3,3 m rồi nhấn **F**. Xe giữ nguyên vị trí trong suốt thời gian người chơi đi bộ hoặc bơi.
5. **V** đổi góc nhìn, **T** tăng tốc thời gian lên 20 lần hoặc trở về bình thường, **Esc** tạm dừng hoặc tiếp tục. Biểu tượng loa bật âm thanh. **Về bến** trở lại cảnh nhà ga chi tiết. Trên màn hình cảm ứng, dùng nút hướng và vuốt trên cảnh khi đi bộ hoặc bơi.

## Điểm mở nhanh

| Địa điểm | Tham số |
| --- | --- |
| [Vạn Gia](http://127.0.0.1:4173/?cang=vangia&den=dao) | `?cang=vangia&den=dao` |
| [Bến Hèn](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=bai-ben-hen) | `&diem=bai-ben-hen` |
| [Đầu Đông với nhân vật nữ](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=bai-dau-dong&avatar=nu) | `&diem=bai-dau-dong&avatar=nu` |
| [Hải đăng ban đêm](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=hai-dang&buoi=dem) | `&diem=hai-dang&buoi=dem` |

Các điểm còn lại có mã `campus-vinh-trung`, `truong-vinh-thuc`, `den-le-ba-duc` và `tay`. Đích phía tây lấy từ đầu đường trên bản đồ.

## Phạm vi mô phỏng

- Các đoạn đường, đồi, bờ biển và nước dùng cùng hệ tọa độ. Địa hình được dựng theo từng ô 64 m quanh người chơi. Đi giữa các điểm, xuống xe và bơi không cần chuyển cảnh. Các cảnh chi tiết ở nhà ga, trường học và hải đăng vẫn được mở riêng. Nhà, cây, lối vào và lưu lượng giao thông mang tính minh họa. Chưa có mô phỏng va chạm đầy đủ giữa các xe.
- 100 m trên dữ liệu địa lý được thu thành 18 m trong thế giới chơi. Bản đồ nhỏ hiển thị hướng Bắc ở trên. Khoảng cách trên nút dẫn đường tính theo đường thẳng trong thế giới chơi. Tải lại trang sẽ bắt đầu phiên mới.
- Dữ liệu địa hình lấy từ `public/terrain/vinh-thuc.f32` và siêu dữ liệu Copernicus GLO-30. Đường dùng 12 đoạn của `island-road-lines.json`, ghép nút và thêm lối vào các mốc của `island-places.json`. Mặt cắt hai bãi, nền đáy, rong và cá được dựng cho trò chơi. Bãi Đầu Đông dùng tọa độ ước lượng trong hồ sơ dự án.
- Một ngày kéo dài 8 phút ở tốc độ mặc định. Mô hình triều hình sin có biên độ 0,62 m và chu kỳ 12 giờ trong trò chơi. Ánh sáng, mực nước, độ sâu bơi và đèn xe chuyển theo giờ mô phỏng. Những giá trị này không dùng để dự báo thủy triều hay dẫn đường ngoài thực địa.

## Nhân vật và kiểm tra

Bản nam sử dụng lại `assets/web-models/tourist_meshy.glb` của dự án. Blender 5.3 xử lý đỉnh trùng, mảnh rời, mặt chồng và chiều pháp tuyến. Tệp `client/src/assets/models/island_rider.glb` chứa 22.466 tam giác, một vật liệu, một khung xương và năm clip Idle, Walk, Run, Ride, Swim. Hai clip mới tạo trong Blender. Bản nữ dùng nhân vật MPFB hiện có và chuyển hướng xương theo hai clip mới khi tải. Tư thế cầm lái và quạt tay được làm cho mô hình mặc trang phục du lịch. Ở bản mới, cả hai nhân vật đều cất ba lô và giày khi mặc đồ bơi.

Để tạo lại tệp trong thư mục gốc `EDUVERSE_3D`, truyền thư mục chứa các skill Blender và thư mục lưu ảnh kiểm tra.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/characters/build_island_rider.py -- "$HOME/.agents/skills" /private/tmp/vinh-thuc-review review
```

Blender Asset QA đạt kiểm tra game ở tư thế nghỉ, không còn lỗi hay cảnh báo hình học. Trình xuất glTF báo một vật liệu dùng nhiều nút ảnh và dùng thiết lập lấy mẫu của nút đầu. Đã kiểm tra các góc nhìn của hai tư thế và hình ảnh trong Chrome.

Chạy `npm run check` trong `client`. Các bài kiểm thử mới trong `scripts/van-gia-island.test.mjs` kiểm tra 56 tuyến có hướng giữa 8 điểm, phanh và lên xuống xe, lặn và quay về bờ ở cả hai bãi khi triều cao và thấp, đồng hồ, tạm dừng và các clip GLB. Bài kiểm thử đường hiện dùng cả địa hình và vật cản tĩnh trong cảnh. Chrome đã chạy hành trình Vạn Gia – Bến Hèn – về xe – về bến, kiểm tra lối vào từ xe điện, kiểm tra nhân vật nữ và cảm ứng giả lập ở Đầu Đông.

## Nguồn dữ liệu

- © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018. Produced using Copernicus WorldDEM-30.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).

