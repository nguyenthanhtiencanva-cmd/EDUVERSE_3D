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
