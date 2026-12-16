# Tham quan Cảng Vạn Gia · Giai đoạn 1

Ngày kiểm tra 14/12/2026. Cảnh đi bộ tỉ lệ 1:1 mô phỏng theo quy hoạch 2030. Các chỉ dẫn chỉ dùng trong mô hình.

## Thử một chuyến đi

[Góc nhìn sau vai, di chuyển và bản đồ nhỏ](THE_GIOI_MO.md) · [Video đi từ phao tới nhà ga](goc-nhin.webm)

1. Từ sa bàn, chọn biểu tượng mỏ neo **Cảng Vạn Gia**. Khi vừa xuống phao, đi sang trái khoảng 4 m để đến gần nhân viên bến. Nhấn **E** hoặc chạm **Trò chuyện với nhân viên bến**.
2. Đóng bằng **E**, **Esc**, nút **×** hoặc **Tiếp tục khám phá**. Theo mũi tên qua cầu dẫn, lên quảng trường và đến bảng thông tin nhà ga. Dùng **WASD** hoặc cần di chuyển, kéo để đổi hướng nhìn.
3. Mở **Các điểm** để tự chọn một đích. Danh sách ghi khoảng cách thẳng tới người hoặc bảng. Mũi tên xoay theo camera và hiển thị khoảng cách tới mốc kế tiếp trên lối đi. Ở tâm khu neo đậu, ngư dân còn cách khoảng 44 m.
4. Sau khi mở đủ bảy nội dung, thẻ báo hoàn thành. Vẫn có thể chọn lại từng điểm và đọc lại.

![Chỉ dẫn về nhà ga sau khi trò chuyện với nhân viên bến](chi-duong-phao.png)

[Danh sách điểm trên màn hình dọc](danh-sach-diem.png) · [Trò chuyện với ngư dân](nhan-vat/hoi-thoai-ngu-dan.png) · [Sáu nhân vật và nút Ra cầu cá](nhan-vat/README.md)

**Đã đến** tăng khi đi vào vùng cách tâm chặng dưới 8 m hoặc đến gần bảng hay nhân vật của chặng. **Đã xem** chỉ tăng khi mở bảng hoặc hội thoại tại chỗ, trong phạm vi 4,5–5 m. Đọc phần giới thiệu trong danh sách không làm tăng bộ đếm. Mỗi điểm chỉ tính một lần.

**Gặp tại cảng** trong trang xem 3D đưa khách tới chị bán nước, du khách hoặc ngư dân mang phao. [Ba cuộc trò chuyện tự chọn](nhan-vat/README.md) có hai lời đáp cho mỗi người, giữ nguyên bảy chặng và đích đang chọn.

Ứng dụng giữ khóa cũ `eduverse-van-gia-stops-2030` và lưu riêng mã nội dung vào `eduverse-van-gia-opened-v1`. Tiến độ lưu theo trình duyệt và địa chỉ trang. Nếu trình duyệt chặn ghi, tiến độ chỉ tồn tại trong phiên hiện tại.

## Kiểm tra lại

Chạy từ thư mục `client/` sau khi cài các gói của dự án.

| Lệnh | Phạm vi |
|---|---|
| `npm run dev` | Chạy website cục bộ |
| `npm run test:vangia` | Bảy điểm, ảnh, hai bộ đếm, dữ liệu cũ, hướng camera, mốc tọa độ và đường đi |
| `npm run assets:check` | Kiểm tra cấu trúc GLB, SHA-256 và [bảng kê 3DLabTools](../../assets/3dlabtools.json) |
| `npm run check` | Chạy toàn bộ kiểm thử Node, kiểm kê mô hình và đóng gói bằng Vite |

### Kết quả trên bản làm việc

- **60/60 kiểm thử đạt** và đóng gói thành công, gồm [sáu bài về camera, di chuyển và bản đồ](../../client/scripts/port-camera.test.mjs). [Kiểm thử cảng](../../client/scripts/van-gia.test.mjs) nạp lưới cảng và xe đẩy từ GLB, thử 7 đường từ tâm tới đối tượng, 42 đường giữa các đối tượng, một lượt đi và về liên tục cùng 6 tình huống bắt đầu gần vật cản. Một lần thử mở rộng riêng kiểm tra thêm 426 đường từ các vị trí quanh rìa tương tác, bước 0,22 m. Cả 426 đường tới được đích. Các mốc dẫn đường được đặt theo mặt bằng hiện tại.
- **Năm mốc đối chiếu** trong [hồ sơ cảng](NGHIEN_CUU_CANG_VAN_GIA.md) khớp trong ngưỡng 1 m khi đổi tọa độ làm tròn. Sa bàn dùng 100 m mỗi đơn vị ngang. Cảnh cảng lấy gốc bến khách, 1 m mỗi đơn vị, +X hướng Đông, +Z hướng Nam và hạ mô hình 3,5 m để mặt bến ở y = 0. Phép thử kiểm tra đơn vị và chiều trục. Độ chính xác thực địa còn phụ thuộc nguồn khảo sát.
- **32 GLB web** tổng cộng 15,83 MiB. Đã so khớp bản gốc cục bộ, bản đã xử lý và bản nén của tre, chuối, xe đẩy. Tìm thấy một bản tre trùng nội dung trong thư mục ngoài. Giữ nguyên các tệp gốc. Hồ sơ quyền sử dụng theo [tài liệu dự án](../THIRD_PARTY_ASSETS.md).
- **Chrome trên máy tính** mở được cả bảy bảng và hội thoại, giải mã đủ bảy ảnh WebP từ [ảnh dựng của dự án](../../assets/landmarks/cang_van_gia/). Đã đi qua cầu bằng bàn phím. Các điểm ở xa được kiểm tra giao diện bằng cách đặt nhân vật cạnh từng đối tượng. Đã thử dữ liệu cũ, quay lại đảo, tải lại và trả tiêu điểm sau khi đóng danh sách. Trên bản đóng gói, đã đi từ phao tới nhân viên bến, mở bằng E, đóng bằng Esc và kiểm tra lại tiến độ sau khi tải lại.
- **Màn hình** 360×640, 568×320, 740×360, 768×1024, 1024×680 và 1440×820. Thẻ chỉ đường không đè lên cần di chuyển hoặc nút nhảy ở các kích thước đã thử. Thao tác chạm dùng giả lập Chrome. Chưa thử trên điện thoại thật.

### Đo nhanh trước và sau

Chrome không giao diện, Apple M1, 1024×680, chất lượng Thấp, Vite cục bộ với `?stats`. Đo từ thao tác chọn cảng tới khi nhân vật đã vào cảnh và điểm tương tác nhân viên bến xuất hiện. Mỗi lượt lấy 36 khoảng khung hình tại sáu vị trí cố định trên tuyến phao, cầu dẫn, quảng trường và trở lại. Hai lượt sau dùng lại phiên trình duyệt.

| Chỉ số theo thứ tự lượt đầu, lượt 2, lượt 3 | Trước | Sau |
|---|---|---|
| Thời gian vào cảng (ms) | 722 / 422 / 384 | 297 / 403 / 404 |
| FPS trung bình | 60 / 60 / 61 | 61 / 60 / 61 |
| Thời gian khung hình phân vị 95 (ms) | 19,1 / 17,7 / 18,3 | 20,8 / 20,0 / 20,0 |

FPS trung bình tương đương. Thời gian khung hình phân vị 95 cao hơn khoảng 2 ms ở mẫu sau. Dữ liệu ngắn, thao tác trỏ vào nút có thể kích hoạt tải trước. Chưa đủ cơ sở kết luận tốc độ tải được cải thiện hoặc suy ra hiệu năng điện thoại.
