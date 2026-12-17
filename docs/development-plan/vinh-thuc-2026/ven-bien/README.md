# Bến Hèn, Đầu Đông và Hải đăng Vĩnh Thực

Bản chơi trên đảo thu nhỏ, ngày 17/12/2026. Mở trong `client` bằng `npm run dev` và thêm `?cang=vangia&den=dao&diem=cat-uot&tiet=quang` sau địa chỉ Vite. Thay `diem` theo bảng. Có thể đi bộ, đi xe hoặc đi ca nô giữa các khu vực trong cùng cảnh.

| Điểm bắt đầu | Cách xem | Ảnh thử trong Chrome |
| --- | --- | --- |
| `cat-uot` | Đứng dọc mép sóng ở Bến Hèn. Thêm `&buoi=hoanghon` để xem khi triều rút | [Ban ngày](cat-uot.jpg) · [Hoàng hôn](cat-uot.hoanghon.jpg) |
| `bai-ben-hen` | Đi ra biển, so sánh trời quang với `tiet=mua` | [Bãi tắm](bai-ben-hen.jpg) · [Mưa](bai-ben-hen.mua.jpg) · [Màn hình dọc](bai-ben-hen.mobile.jpg) |
| `lang-chai` | Quay về phía nhà dân, giàn lưới, sọt và hàng phi lao ở Bến Hèn | [Xóm chài](lang-chai.jpg) |
| `bai-dau-dong` và `ghenh-da` | Từ bãi chính tới cụm đá phía rìa rừng | [Bãi tắm](bai-dau-dong.jpg) · [Mép đá](ghenh-da.jpg) |
| `doi-hai-dang` | Đi bộ lên bậc thang phía chân tháp. Thêm `&buoi=dem` để xem đèn quét | [Ngày](doi-hai-dang.jpg) · [Đêm](doi-hai-dang.dem.jpg) |

## Bản nâng cấp chuyển động tại Bến Hèn

Thêm `?cang=vangia&den=dao&diem=boi-ben-hen&tiet=quang` vào địa chỉ game để bắt đầu ngay trong nước. Giữ W để bơi sải, thả phím để nổi tại chỗ. Giữ Shift khi bơi để tăng tốc. Phím C dùng để lặn và nổi ở chỗ đủ sâu. Với `diem=cat-uot`, đi dọc mép bãi rồi nhìn lại dấu chân trên cát.

- [Bơi sải nam](boi-sai-nam.jpg) · [Bơi sải nữ](boi-sai-nu.jpg) · [Nổi tại chỗ](noi-tai-cho.jpg)
- [Bước chân sát bờ](buoc-tren-cat.jpg) · [Sóng lúc hoàng hôn](song-chieu.jpg) · [Cấu hình thấp, màn hình dọc](bo-doc.jpg)

Hai bộ xương MPFB của dự án dùng các động tác riêng với chu kỳ 48 khung hình ở 30 khung hình/giây. [Mã tạo chuyển động](../../../../client/scripts/bake-beach-motion.py) dùng Blender 5.3 và `loop_check.py` của skill Blender Animation để kiểm tra điểm nối trước khi ghi `beach-motion.json`. Chỉ cần chạy lại khi thay đổi động tác hoặc bộ xương. Bản web dùng dữ liệu đã xuất sẵn.

Nhịp sóng dùng chung cho vật liệu cát và mặt nước. Giọt bắn xuất hiện khi khớp tay hoặc chân cắt mặt nước. Người chơi đi chân trần để lại tối đa 16 dấu, mỗi dấu mờ dần trong khoảng 20 giây hoặc nhanh hơn khi nước tràn tới. Chuyển động phi lao và bóng cây cùng dựa trên hướng gió mô phỏng. Ở cấu hình thấp, game giảm số giọt nước, số khách và tắt bóng đổ động.

[Bài kiểm tra chuyển động](../../../../client/scripts/beach-motion.test.mjs) đọc hai GLB đã nén để đo độ cao cổ tay, đầu và chân trên mặt nước phẳng, đồng thời kiểm tra hướng sóng, vị trí bắt đầu, hành vi nhường đường và tốc độ mờ của dấu chân. Mô hình tránh người chỉ điều chỉnh quỹ đạo trong phạm vi gần. Đây là hiệu ứng sóng thời gian thực, chưa mô phỏng chất lỏng ba chiều.

## Phần dựng trong game

- Bọt sóng và màu nước dùng độ sâu lấy từ lưới địa hình trong vùng 192 × 192 quanh người chơi. Sóng dịch về bờ, cát sẫm và bóng theo mực triều. Đây là mô phỏng hình ảnh với đồng hồ riêng.
- Hai bãi có thêm tổng cộng năm nhà có nội thất, sáu giàn phơi và người trông lưới ban ngày. Đầu Đông có thêm dải phi lao và đá. Trời quang có tối đa ba khách bơi và hai khách lội ở bãi gần nhất. Chế độ đồ họa thấp giữ ba người bơi. Khách tắm biển rời nước khi mưa lớn và ban đêm.
- Bảy thuyền neo dùng ba mẫu sơn và trang bị. Thuyền nhấp nhô và có va chạm. Người chơi tiếp tục lái ca nô và tàu Bình Minh. Hải đăng có 16 bậc ngoài trời, chưa có lối đi trong tháp.
- [Mô hình Blender](../../../../client/scripts/roam-lighthouse.py) dựng lại phần ngoài dựa trên [hồ sơ mô hình của dự án](../../../../assets/landmarks/rebuild_lighthouse.py). Đã kiểm tra hình học và UV, xuất tệp GLB nén Draco dung lượng 99.904 byte.

## Dữ liệu và giới hạn

Kế thừa [nền địa lý](../du-lieu/README.md) và [tuyến từ Vạn Gia](../van-gia-ben-hen/README.md). Vị trí nhà, cây, đá, neo thuyền, bố trí bậc thang, hình dáng tháp, lịch sinh hoạt, ánh đèn và độ sâu vùng bơi là chi tiết minh họa. Cần ảnh thực địa có ngày chụp, tọa độ và trạng thái triều để xác nhận từng chi tiết. Không dùng bản chơi để dẫn luồng hoặc dự báo thủy triều.

## Kiểm tra lại

Trong `client`, chạy `npm run check` để kiểm tra logic, tài sản và bản dựng. [Sáu bài kiểm tra ven biển](../../../../client/scripts/coast-life.test.mjs) lấy mẫu người bơi ở ba mực triều, kiểm tra địa hình, độ cao bậc, nhà dân, thuyền neo, điểm dừng xe và đường về cảng. Ảnh dùng Chrome trên máy tính ở 1140 × 720 và khung nhìn 390 × 844. Chưa đo tốc độ khung hình trên điện thoại thật.
