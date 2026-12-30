# Minh, nhân vật điều khiển trên đảo Vĩnh Thực

Mở **Chọn nhân vật** trên bản đồ hoặc dùng `?nhanvat=trainghiem&avatar=minh`. Kéo để xoay, xem cận mặt và thử đi bộ hoặc chạy. Bấm **Đến bến Mũi Ngọc** để lưu nhân vật trên trình duyệt và bắt đầu ở bến. Người đã chọn nam hoặc nữ ở bản trước vẫn giữ lựa chọn của mình.

![Màn hình chọn nhân vật](minh-studio.jpg)

## Từ Mũi Ngọc ra Vạn Gia

![Chọn chuyến ở Mũi Ngọc](mui-ngoc-chon-chuyen.jpg)

Chọn **Ca nô** (phím **1**) hoặc **Phà** (phím **2**). Nếu muốn xem bến trước, chọn **Đi dạo ở bến** rồi mở lại bảng chọn ở lối ra cầu tàu. Nhân vật tự đi dọc cầu tàu và bước qua cầu dẫn theo mực triều. Cảnh chuyển thẳng từ lối lên tàu tới ghế ca nô hoặc boong phà. Dùng **Lên tàu ngay** để bỏ qua đoạn đi bộ.

Chặng đi biển kéo dài 42 giây bằng ca nô và 72 giây bằng phà trong game. Đây là tuyến và thời gian mô phỏng. Khi tàu chạy, **V** đổi giữa góc toàn cảnh và góc trên tàu, **Esc** tạm dừng hoặc tiếp tục. Bấm **Đến bến ngay** để bỏ qua chặng vượt biển. Khi cập Vạn Gia, người chơi có thể tự đi bộ vào cảng hoặc chọn chuyến về Mũi Ngọc.

| Lên phà tại Mũi Ngọc | Đi qua cầu dẫn khi cập Vạn Gia |
| --- | --- |
| ![Lên phà](mui-ngoc-len-pha.jpg) | ![Rời phà](van-gia-roi-pha.jpg) |

![Phà trên đường ra đảo](mui-ngoc-pha.jpg)

## Mở trực tiếp các cảnh

| Điểm vào | Phần truy vấn sau địa chỉ ứng dụng |
| --- | --- |
| Chọn chuyến ở Mũi Ngọc | `?cang=vangia&avatar=minh&tiet=quang&den=dao&diem=khoi-hanh-mui-ngoc` |
| Đi bộ trên kè Vạn Gia | `?cang=vangia&avatar=minh&tiet=quang&den=dao&diem=di-bo-van-gia` |
| Bãi Bến Hèn | `?cang=vangia&avatar=minh&tiet=quang&den=dao&diem=bai-ben-hen` |
| Bơi gần bờ | `?cang=vangia&avatar=minh&tiet=quang&den=dao&diem=boi-ben-hen` |
| Nhà ga mô phỏng 2030 | `?cang=vangia&avatar=minh` |

Minh là du khách Việt hư cấu 28 tuổi, cao 1,73 m. Áo thể thao, quần đi biển, đồng hồ và giày lội nước nằm trên cùng lưới. Bấm **B** khi đứng trên bờ để đeo hoặc cất ba lô. Khi vào nước, Minh tự cất ba lô. Khi điều khiển ca nô, nhân vật mặc áo phao. Dùng **WASD** để di chuyển, giữ **Shift** để chạy hoặc bơi nhanh và **V** để đổi góc nhìn trên đảo.

![Minh trên kè Vạn Gia](minh-van-gia.jpg)

## Dựng lại từ tệp nguồn

Từ thư mục `EDUVERSE_3D`, dùng Blender 5.3 và glTF Transform 4.1.1. Hai tệp `assets/characters/player/minh-rig.glb` và `minh-motion.json` chứa bộ xương, lưới, vật liệu và chuyển động gốc đã rút gọn. Quy trình này chạy cục bộ, không gọi API Meshy.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets/characters/build_minh.py
cd client
npm run models:compress -- player_minh
npm run check
```

- Blender ghi `assets/characters/player/minh.blend` và `assets/web-models/player_minh.glb`. Bản web nằm tại `client/src/assets/models/player_minh.glb`.
- Thêm `-- --qa /tmp/minh-review --review` sau tên tập lệnh Blender để kiểm tra lưới, UV, chuyển động và kết xuất ảnh. Tùy chọn này dùng các công cụ Blender trong `~/.agents/skills`. Có thể chỉ định đường dẫn khác bằng `--skills`.
- Chỉ dùng `--capture` khi cần lấy lại mẫu từ `.capture/meshy-vangia/minh-walking.glb` và `minh-running.glb`. Tham số này ghi lại tệp chuyển động. Tác vụ Meshy ban đầu dùng mô tả trong `client/scripts/meshy-vangia-cast.mjs`. Giữ khóa API và tệp tác vụ ngoài Git.
- Ảnh nền màn hình chọn người chơi được kết xuất từ cảnh `bo-cat-ben-hen` của dự án. Ba chân dung được kết xuất bằng Blender từ các mô hình tương ứng.

## Kiểm tra chuyển động

Mô hình có 17.500 tam giác. Hai chuyển động **Walk** và **Run** lấy từ Meshy, được chỉnh tiếp đất và làm mượt đoạn nối trong Blender. Sáu chuyển động **Idle**, **Sit**, **Ride**, **Eat**, **Tread** và **Crawl** dùng xương riêng của Minh. Cảnh quán ăn tự hạ gốc nhân vật theo độ cao ghế. Cảnh dưới nước tự nghiêng thân theo độ sâu và tốc độ.

[Báo cáo Blender](minh.json) · [Góc cận mặt](minh-face.jpg) · [Bãi Bến Hèn trên điện thoại](minh-ben-hen.jpg)
