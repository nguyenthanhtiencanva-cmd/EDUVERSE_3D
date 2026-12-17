# Bến Hèn, Đầu Đông và Hải đăng Vĩnh Thực

Bản chơi trên đảo thu nhỏ, ngày 17/12/2026. Mở trong `client` bằng `npm run dev` và thêm `?cang=vangia&den=dao&diem=cat-uot&tiet=quang` sau địa chỉ Vite. Thay `diem` theo bảng. Có thể đi bộ, đi xe hoặc đi ca nô giữa các khu vực trong cùng cảnh.

| Điểm bắt đầu | Cách xem | Ảnh thử trong Chrome |
| --- | --- | --- |
| `cat-uot` | Đứng dọc mép sóng ở Bến Hèn. Thêm `&buoi=hoanghon` để xem khi triều rút | [Ban ngày](cat-uot.jpg) · [Hoàng hôn](cat-uot.hoanghon.jpg) |
| `bai-ben-hen` | Đi ra biển, so sánh trời quang với `tiet=mua` | [Bãi tắm](bai-ben-hen.jpg) · [Mưa](bai-ben-hen.mua.jpg) · [Màn hình dọc](bai-ben-hen.mobile.jpg) |
| `lang-chai` | Quay về phía nhà dân, giàn lưới, sọt và hàng phi lao ở Bến Hèn | [Xóm chài](lang-chai.jpg) |
| `bai-dau-dong` và `ghenh-da` | Từ bãi chính tới cụm đá phía rìa rừng | [Bãi tắm](bai-dau-dong.jpg) · [Mép đá](ghenh-da.jpg) |
| `doi-hai-dang` | Đi bộ lên bậc thang phía chân tháp. Thêm `&buoi=dem` để xem đèn quét | [Ngày](doi-hai-dang.jpg) · [Đêm](doi-hai-dang.dem.jpg) |

## Phần dựng trong game

- Bọt sóng và màu nước dùng độ sâu lấy từ lưới địa hình trong vùng 192 × 192 quanh người chơi. Sóng dịch về bờ, cát sẫm và bóng theo mực triều. Đây là mô phỏng hình ảnh với đồng hồ riêng.
- Hai bãi có thêm tổng cộng năm nhà có nội thất, sáu giàn phơi và người trông lưới ban ngày. Đầu Đông có thêm dải phi lao và đá. Trời quang có tối đa ba khách bơi và hai khách lội ở bãi gần nhất. Chế độ đồ họa thấp giữ ba người bơi. Khách tắm biển rời nước khi mưa lớn và ban đêm.
- Bảy thuyền neo dùng ba mẫu sơn và trang bị. Thuyền nhấp nhô và có va chạm. Người chơi tiếp tục lái ca nô và tàu Bình Minh. Hải đăng có 16 bậc ngoài trời, chưa có lối đi trong tháp.
- [Mô hình Blender](../../../../client/scripts/roam-lighthouse.py) dựng lại phần ngoài dựa trên [hồ sơ mô hình của dự án](../../../../assets/landmarks/rebuild_lighthouse.py). Đã kiểm tra hình học và UV, xuất tệp GLB nén Draco dung lượng 99.904 byte.

## Dữ liệu và giới hạn

Kế thừa [nền địa lý](../du-lieu/README.md) và [tuyến từ Vạn Gia](../van-gia-ben-hen/README.md). Vị trí nhà, cây, đá, neo thuyền, bố trí bậc thang, hình dáng tháp, lịch sinh hoạt, ánh đèn và độ sâu vùng bơi là chi tiết minh họa. Cần ảnh thực địa có ngày chụp, tọa độ và trạng thái triều để xác nhận từng chi tiết. Không dùng bản chơi để dẫn luồng hoặc dự báo thủy triều.

## Kiểm tra lại

Trong `client`, chạy `npm run check` để kiểm tra logic, tài sản và bản dựng. [Sáu bài kiểm tra ven biển](../../../../client/scripts/coast-life.test.mjs) lấy mẫu người bơi ở ba mực triều, kiểm tra địa hình, độ cao bậc, nhà dân, thuyền neo, điểm dừng xe và đường về cảng. Ảnh dùng Chrome trên máy tính ở 1140 × 720 và khung nhìn 390 × 844. Chưa đo tốc độ khung hình trên điện thoại thật.
