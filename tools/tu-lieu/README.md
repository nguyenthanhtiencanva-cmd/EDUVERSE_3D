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

MWN tra API Commons. Sáu ảnh gốc trong dự án được kiểm tra SHA-1. Với kết quả mới, chỉ nhập các tên tệp liên quan đã chọn để tránh lẫn địa phương. Google APIs dùng biến môi trường `YOUTUBE_API_KEY` nếu có. Không có khóa thì dùng danh sách liên kết sẵn có. Không tải luồng YouTube.

## Dùng cho dựng cảnh

- Mỗi tệp giữ mã SHA-256, nguồn, kích thước, ngày theo nguồn khi có và tình trạng quyền sử dụng trong CSV. Ngày xuất bản chưa chắc là ngày chụp. Tên nguồn báo có thể là tên tòa soạn hoặc tác giả bài. Cần xác minh người sở hữu ảnh và video trước khi sử dụng trong sản phẩm.
- `review.json` ghép những bản đăng lại đã nhận diện, bỏ logo, lưu vị trí đã kiểm tra và các mốc cắt theo SHA-256 của phim. Đoạn trích không có tiếng, giữ nguyên kích thước khung hình. Đoạn trong `Flycam can xac minh` chỉ là ứng viên theo đặc điểm cảnh quan. Các cảnh không rõ vị trí nằm ở thư mục toàn đảo.
- Sau khi có quyền, chọn **một cảnh liên tục** đủ góc chồng phủ cho từng lượt `npm run capture -- solve ten-dot "/duong-dan/clip.mp4" --fps 5` từ `client`. Kiểm tra chuyển động máy, độ nét và điểm khớp trước khi kết luận có thể dựng 3D. Tránh trộn các ảnh khác máy hoặc phim đã cắt cảnh. Công cụ không tự gửi dữ liệu sang Meshy hay đưa tệp vào bản web.
