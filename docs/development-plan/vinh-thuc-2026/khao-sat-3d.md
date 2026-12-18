# Đưa ảnh thực địa vào cảnh Bến Hèn

Dùng ảnh hoặc video đã được phép sử dụng. Chọn một khu vực tĩnh như mặt tiền, bờ kè hay thuyền nằm trên cạn. Đi dọc và vòng quanh đối tượng, giữ nguyên tiêu cự, chụp liên tiếp với vùng chồng khoảng 70% theo [hướng dẫn RealityScan](https://dev.epicgames.com/documentation/realityscan-mobile/Photogrammetry-Camera-Movement?lang=en-US). Tránh người đi qua, sóng và lá rung mạnh. Chỉ xoay máy tại một điểm sẽ thiếu thị sai. Ghi riêng vị trí GPS, hướng chụp và một kích thước đã đo để đối chiếu tỷ lệ.

## Dựng lần đầu trên máy của dự án

Mở Terminal tại `EDUVERSE_3D/client`. Chạy hai lệnh sau, thay đường dẫn video bằng đường dẫn thật. Có thể dùng đường dẫn tới cả thư mục ảnh JPG hoặc PNG cùng kích thước thay cho video.

```sh
npm run capture -- doctor
npm run capture -- build ben-hen-01 "/duong-dan/ben-hen.mov" --fps 2 --steps 7000
```

`build` dùng FFmpeg tách khung hình, PyCOLMAP ghép máy ảnh và dựng điểm thưa, sau đó [Brush](https://github.com/ArthurBrussee/brush) huấn luyện Gaussian trên GPU. Mỗi lượt dùng 10–500 ảnh. Với video dài nên chia đoạn hoặc giảm `--fps`. Từ 76 ảnh, công cụ ghép theo thứ tự tên tệp nên dùng số có độ dài cố định. Không ghi đè lượt cũ. Đổi mã đợt khi cần làm lại.

- Tệp mở trong game là `EDUVERSE_3D/.capture/jobs/ben-hen-01/brush-7000/scene.ply`. Trên macOS, nhấn **Cmd + Shift + G** trong hộp chọn tệp và dán đường dẫn tuyệt đối từ dòng cuối của lệnh.
- `report.json` ghi số ảnh ghép được, số điểm và sai số chiếu lại tính bằng pixel. Công cụ dừng trước khi huấn luyện nếu mô hình lớn nhất ghép dưới 60% số ảnh hoặc không có điểm. Sai số này không đo độ chính xác GPS.
- Muốn kiểm tra trước khi dùng GPU, chạy `npm run capture -- solve ben-hen-02 "/duong-dan/anh"` rồi `npm run capture -- train ben-hen-02 --steps 300`. Thử ít bước để xác nhận dữ liệu. Dùng số bước khác để lưu một bản huấn luyện mới.
- Ảnh được xử lý cục bộ. Thư mục `.capture` ở gốc kho đã được loại khỏi Git. Giữ bản gốc ngoài `client/public`. Kiểm tra và làm mờ thông tin riêng tư trước khi chia sẻ kết quả.

## Xem trên đảo

Chạy `npm run dev -- --host 127.0.0.1` rồi mở [Khảo sát Bến Hèn trên máy](http://127.0.0.1:3000/?cang=vangia&den=dao&diem=ngam-ben-hen&tiet=quang&khaosat=1). Nếu Vite cấp cổng khác, đổi cổng theo Terminal. Có thể thêm `&khaosat=1` vào đường dẫn khám phá đảo khác.

1. Chọn **Chọn tệp 3D** và mở GLB tự chứa có ảnh nhúng hoặc Gaussian PLY nhị phân little-endian chưa nén với thuộc tính float. Giới hạn 80 MiB và 600.000 Gaussian. PLY điểm thưa từ COLMAP cần được huấn luyện trước.
2. Dùng các thanh trượt để đặt kích thước cạnh dài nhất, khoảng cách, độ cao tâm và ba góc. Chọn **Đặt trước mặt** để đặt lại theo hướng nhìn. Nhấn **P** để đi bộ, bấm tiêu đề để thu gọn bảng.
3. **Lưu vị trí** ghi các thông số vào trình duyệt theo mã SHA-256 của tệp. Khi mở lại cần chọn lại cùng tệp trên cùng địa chỉ web và trình duyệt. **Gỡ** chỉ gỡ lớp xem thử. Không tự lưu ảnh hoặc tệp 3D lên máy chủ.

Đây là lớp xem thử đặt thủ công trên đảo thu nhỏ. Mô hình chưa được định vị địa lý tự động, chưa thay địa hình hay bổ sung va chạm. Ánh sáng trong ảnh quét có thể lệch với thời tiết mô phỏng.

## Vật thể tĩnh, Blender và Meshy

```sh
npm run capture -- mesh thuyen-01 "/duong-dan/thuyen.obj"
```

Blender nhận OBJ kèm MTL và ảnh hoặc GLB tĩnh. Mốc kiểm tra là 300.000 tam giác. Xem `mesh.qa.json` và `mesh.glb` trong thư mục đợt. Khi cài skill `blender-asset-qa`, mọi lỗi QA sẽ chặn xuất. Nếu thiếu skill, chỉ chạy kiểm tra cơ bản. Có thể chỉ định `BLENDER` và `BLENDER_QA_DIR`.

Meshy là tùy chọn cho đạo cụ bị thiếu. Lệnh sau **gửi một ảnh đã chọn tới Meshy và có thể trừ tín dụng**. Chỉ dùng với ảnh đã được phép gửi. Khóa `MESHY_API_KEY` nằm trong môi trường máy, không đặt trong biến Vite.

```sh
npm run capture -- meshy dao-cu-01 "/duong-dan/ro.jpg" --send
npm run capture -- mesh dao-cu-01 ../.capture/jobs/dao-cu-01/meshy.glb
```

## Dùng máy NVIDIA để huấn luyện

Sau bước `solve`, sao chép thư mục `dataset` và `scripts/capture/train.py` sang máy đã cài môi trường PyTorch CUDA tương ứng. Công cụ không tự gửi bộ ảnh. Chạy một trong hai lệnh trong môi trường của bộ huấn luyện đã chọn.

```sh
python train.py nerfstudio ./dataset ./ket-qua-ns --steps 30000
GRAPHDECO=/duong-dan/gaussian-splatting python train.py graphdeco ./dataset ./ket-qua-gd --steps 30000
```

[Nerfstudio Splatfacto](https://docs.nerf.studio/nerfology/methods/splat) dùng `ns-train` và `ns-export gaussian-splat`. Với [Graphdeco](https://github.com/graphdeco-inria/gaussian-splatting), kiểm tra điều khoản giấy phép của kho gốc trước khi sử dụng. Hai nhánh CUDA chưa chạy thử trên máy Mac. Kiểm tra giới hạn kích thước và số điểm trước khi đưa kết quả về trình duyệt.

## Cài lại trên máy khác

Cần Node.js, npm, uv và Blender nếu xử lý lưới. Từ thư mục `client` chạy `npm ci` rồi `npm run capture -- setup --brush` trên Mac Apple Silicon. Lệnh kiểm tra SHA-256 của Brush v0.3.0 và cài thư viện Python trong `.capture/venv`. Trên hệ máy khác dùng `npm run capture -- setup` và trỏ `BRUSH` đến tệp thực thi Brush phù hợp. Chạy `npm run capture -- doctor` để kiểm tra cấu hình.
