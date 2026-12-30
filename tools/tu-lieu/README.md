# Thu thập tư liệu Vĩnh Thực

Chạy tại thư mục `EDUVERSE_3D/client` bằng Node 24 và môi trường Python 3.12. Dữ liệu chỉ nằm trên máy. Không cần chạy máy chủ để xem danh mục.

- `npm run island:media` cập nhật Commons, đọc lại các trang sau 24 giờ và tải tệp mới. Khi đã có URL trong bộ nhớ đệm, công cụ kiểm tra lại tệp trên máy. Lệnh này không đăng ký lịch chạy nền.
- `npm run island:media -- --refresh` đọc lại trang nguồn ngay. `npm run island:media -- --offline` dựng lại danh mục chỉ từ dữ liệu đã có.
- Từ thư mục chứa `EDUVERSE_3D` mở `Tu-lieu-Vinh-Thuc.html` hoặc `Nguon-tu-lieu.csv`. Thư mục `Anh ...` có danh mục riêng. Không sửa trực tiếp HTML và CSV sinh tự động vì lần chạy sau sẽ ghi lại. Chương trình không dọn tệp thủ công.
- Cần cài trên máy khác thì từ `EDUVERSE_3D/tools/tu-lieu` chạy các lệnh sau.

```sh
npm ci --ignore-scripts
uv venv --python 3.12 ../../.capture/web-venv
uv pip install --python ../../.capture/web-venv/bin/python -r requirements.txt
npm test
npm run collect
```

## Nguồn và kiểm tra

Crawlee đọc các bài trong `pages.json` và [danh mục ban đầu](../../docs/development-plan/vinh-thuc-2026/tu-lieu/nguon.csv). Cheerio ưu tiên ảnh gốc trong bài, chú thích tại từng hình và URL phim công khai. Khi thêm nguồn mới, kiểm tra bộ chọn HTML và miền tệp được phép trong `extract.mjs`. Scrapy tuân thủ robots.txt, kiểm tra HTTPS và không tự đi theo chuyển hướng tệp. Pillow đọc ảnh, FFmpeg kiểm tra phim. Xem lỗi ở `EDUVERSE_3D/.capture/web/report.json`, trạng thái trang ở `crawl.json` và metadata ở `items.json`.

MWN tra API Commons. Sáu ảnh gốc trong dự án được kiểm tra SHA-1. Với kết quả mới, chỉ nhập các tên tệp liên quan đã chọn để tránh lẫn địa phương. Google APIs dùng biến môi trường `YOUTUBE_API_KEY` nếu có. Không có khóa thì dùng danh sách liên kết sẵn có. Bộ thu thập tự động chỉ lập danh sách liên kết YouTube.

## Cảnh bay Vạn Gia

Khi có `.capture/web/files/van-gia-qtv-clip.mp4` đã duyệt, `publish.py` kiểm tra mã SHA-256 và đưa đoạn 80 khung hình vào `Anh Cang Van Gia/Flycam tham khao` cùng nguồn và mốc giây của phóng sự. Nếu thiếu đoạn này, chương trình vẫn xuất các tư liệu khác. Để tái lập đám mây điểm, xem [ghi chú hai bến](../../docs/development-plan/vinh-thuc-2026/canh-quan/hai-ben.md#tái-lập-dữ-liệu-vạn-gia). Quá trình đó dùng đoạn nguồn dài hơn trong kho nội bộ.

## Lô Mũi Ngọc và Vĩnh Thực ngày 21/12/2026

Danh sách `mui-ngoc-2026.json` gồm 34 ảnh và 8 phim. Ảnh đăng lại được đối chiếu với kho cũ qua `review.json`. Thư mục `Anh Tuyen Mui Ngoc` chứa cả tư liệu dọc tuyến. Đọc chú thích từng mục để biết có xác định được bến trong hình hay chưa.

Từ `EDUVERSE_3D/client`, đặt phim tham khảo được phép sử dụng trong `../.capture/web/files/2026-12-21/` với tên `ID.mp4` theo mã phim ở tham số `v` của liên kết. Chạy `../.capture/web-venv/bin/python ../tools/tu-lieu/harbor_media.py --photos` để bổ sung ảnh công khai còn thiếu. Bỏ `--photos` để chỉ đọc tệp trên máy. Khi đủ tệp, chạy `npm run island:media -- --offline`. Nếu một tệp lỗi, công cụ giữ nguyên danh mục lô đã xác minh lần trước.

Danh mục chung có thể báo các URL cũ bị robots.txt chặn hoặc ảnh quá nhỏ. Kiểm tra riêng lô Mũi Ngọc trong `.capture/web/harbor-media.json`. Xem [cách dựng kè từ các khung hình](../../docs/development-plan/vinh-thuc-2026/canh-quan/hai-ben.md).

## Dùng cho dựng cảnh

- Mỗi tệp giữ mã SHA-256, nguồn, kích thước, ngày theo nguồn khi có và tình trạng quyền sử dụng trong CSV. Ngày xuất bản chưa chắc là ngày chụp. Tên nguồn báo có thể là tên tòa soạn hoặc tác giả bài. Cần xác minh người sở hữu ảnh và video trước khi sử dụng trong sản phẩm.
- `review.json` ghép những bản đăng lại đã nhận diện, bỏ logo, lưu vị trí đã kiểm tra và các mốc cắt theo SHA-256 của phim. Các đoạn trích xem nhanh không có tiếng, chiều rộng tối đa 1920 px. Phim đầy đủ giữ nguyên độ phân giải đã tải. Đoạn trong `Flycam can xac minh` chỉ là ứng viên theo đặc điểm cảnh quan. Các cảnh không rõ vị trí nằm ở thư mục toàn đảo.
- Sau khi có quyền, chọn **một cảnh liên tục** đủ góc chồng phủ cho từng lượt `npm run capture -- solve ten-dot "/duong-dan/clip.mp4" --fps 5` từ `client`. Kiểm tra chuyển động máy, độ nét và điểm khớp trước khi kết luận có thể dựng 3D. Tránh trộn các ảnh khác máy hoặc phim đã cắt cảnh. Công cụ không tự gửi dữ liệu sang Meshy hay đưa tệp vào bản web.
