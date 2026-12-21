# Ngắm cảnh Bãi Bến Hèn

![Hoàng hôn trên bãi trong bản chơi](hoang-hon.jpg)

## Mở trong bản chơi

Thêm `?cang=vangia&den=dao&diem=ngam-ben-hen&tiet=quang` sau địa chỉ web để xem [bãi buổi sáng](ngam-ben-hen.jpg). Thêm `&buoi=hoanghon` để nhìn dọc bờ theo hướng ngược lại lúc chiều muộn. Vị trí đứng được chọn theo mực triều trong game.

Khi đi bộ ngoài trời, bấm **P** hoặc chọn **Ngắm cảnh**. Kéo để quay góc nhìn. Bấm **P**, **Esc** hoặc chọn **Hiện điều khiển** để chơi tiếp.

## So sánh cùng góc đi bộ

| [Bản c4792c1](truoc.jpg) | [Sau nâng cấp](sau.jpg) |
| --- | --- |
| ![Bờ cát trước nâng cấp](truoc.jpg) | ![Bờ cát sau nâng cấp](sau.jpg) |
| 122 lệnh vẽ, 892.297 tam giác | 122 lệnh vẽ, 800.131 tam giác |

Ảnh chụp Chrome ở 1080 × 680, chất lượng cao, `?stats&cang=vangia&den=dao&diem=cat-uot&tiet=quang`. Số liệu phản ánh từng khung hình ở vị trí này. Hiệu năng trên điện thoại cần đo trên thiết bị thật.

## Vật liệu và phạm vi mô phỏng

Trời và mặt biển dùng cùng một ảnh bầu trời, điều chỉnh màu theo thời điểm và mây mưa. Bọt sóng mờ dần trên cát ướt. Hai bãi Bến Hèn và Đầu Đông có thêm những cụm vỏ sò, sỏi và cành nhỏ theo cao độ bờ. Hình dáng cây, thuyền và các chi tiết này được dựng để mô phỏng cảnh quan. Ảnh bầu trời và bề mặt cát là mẫu tham khảo từ [Poly Haven, giấy phép CC0](https://polyhaven.com/license), chưa được đối chiếu với ảnh khảo sát tại Bến Hèn.

Các tệp trong `client/src/assets/coast/` được phục vụ cùng bản web.

- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) cung cấp `day.hdr` 2K cho mức cao và `day-low.hdr` 1K cho các mức còn lại.
- [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01) cung cấp màu, độ nhám và bản đồ pháp tuyến 1K trong `sand-diff.jpg`, `sand-arm.jpg`, `sand-nor_gl.jpg`.
- [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) cung cấp lớp cát thô `shore.jpg`. Mức thấp bỏ qua lớp này và giảm số cụm sỏi.

## Hiệu chỉnh theo tư liệu Bến Hèn

[Toàn cảnh](flycam-ben-hen.jpg) · [Góc dọc](flycam-doc.jpg) · [Đường phi lao](duong-phi-lao.jpg) · [Chòi lưới](choi-luoi.jpg) · [Bờ lúc chiều](bo-chieu.jpg)

Mở `?cang=vangia&den=dao&diem=flycam-ben-hen&tiet=quang`. Trong chế độ ngắm cảnh gần Bến Hèn, nhấn **F** hoặc chọn **Flycam** để bay dọc bãi, nhấn lần nữa để về mặt đất. **Esc** hoặc **Hiện điều khiển** trả lại chế độ chơi. Đổi `diem` thành `duong-phi-lao`, `choi-luoi` hoặc `bo-cat-ben-hen` cho các vị trí khác.

### Dữ liệu và giới hạn

- Đường bờ được dò từ lưới khoảng cách Sentinel-2 bước 10 m của đảo, làm trơn theo hướng dọc bãi. Địa hình và va chạm cùng lấy mẫu trên lưới tam giác. Dải cát đắp thêm có vùng chuyển tiếp với DEM. Tại 231 vị trí từ −150 đến +80 đơn vị dọc bãi, sai lệch lớn nhất của đường tham chiếu làm trơn so với trường khoảng cách của dự án xấp xỉ 1,95 m quy đổi. Đây là phép so sánh nội bộ. Sai số tuyệt đối ngoài thực địa, cao độ thủy chuẩn và vị trí bờ năm 2026 vẫn chưa được đo.
- [Ảnh toàn cảnh có chú thích Bến Hèn của Đại biểu Nhân dân](https://daibieunhandan.vn/dao-vinh-thuc-vien-ngoc-tho-noi-dia-dau-dong-bac-10428695.html) cho 15 dải điểm ảnh. Chọn vùng cát sáng, bỏ xu hướng tuyến tính theo khoảng cách trong ảnh và giới hạn tỉ lệ 0,75–1,25. Phân bố dọc bờ là ước lượng. Không dùng số pixel để suy ra chiều rộng thực. Ở bến kéo thuyền có chừa khoảng trống để đi lại.
- [Phim của Công dân và Khuyến học](https://congdankhuyenhoc.vn/kham-pha-dao-vinh-thuc-hoang-so-nhung-an-chua-nhieu-dieu-thu-vi-179260905112222202.htm) từ 43,35 đến 47,30 giây chưa xác nhận địa danh. Năm mẫu khung hình cho tỉ lệ sáng biểu kiến giữa cát ướt và bọt khoảng 0,70. Chỉ dùng để chỉnh độ tương phản. Không gán tọa độ theo phim.
- [Ảnh đường vào của Báo Quảng Ninh](https://baoquangninh.vn/du-lich-vinh-thuc-vinh-trung-cho-duoc-danh-thuc-post2364122.html) và [ảnh bãi của Thanh Niên](https://thanhnien.vn/kham-pha-dao-nang-tho-cua-vung-bien-dong-bac-check-in-hai-dang-vinh-thuc-1851442764.htm) làm căn cứ bố trí hàng cây, gốc quét vôi và khoảng cát thoáng. Số cây, cột điện, chòi tre và mành hiên là lựa chọn tạo cảnh. Cần ảnh mặt đứng và các mốc định vị để xác nhận từng công trình.
- Từ thư mục `client`, khi có bộ tư liệu cục bộ và môi trường capture, chạy `../.capture/venv/bin/python scripts/measure-ben-hen.py` để tạo lại [số liệu đo](../../../../client/src/education/ben-hen-observations.json). Bản web sử dụng số liệu và hình học tạo bằng mã. Không đóng gói ảnh báo hay video nguồn. Kiểm tra bằng `npm run check`.

## Khám phá tiếp

[Xem Bãi Đầu Đông và Hải đăng Vĩnh Thực](dau-dong-hai-dang.md)
