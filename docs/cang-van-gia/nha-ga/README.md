# Cảng Vạn Gia · Qua cửa nhà ga

16/12/2026 · [Mở trang xem ngoại tuyến](index.html) · [Video 38 giây](trai-nghiem.webm) · [Bản stereo](am-thanh.webm)

![Nhà ga lúc trời tối](studio.png)

## Đi bộ và nghe thoại

Trong `client`, chạy `npm run dev` rồi thêm một trong các đuôi sau vào địa chỉ Vite.

| Địa chỉ | Vị trí |
|---|---|
| `?cang=vangia` | Bến ca nô, thời tiết tự động |
| `?cang=vangia&den=cua&tiet=mua` | Trước nhà ga trong mưa. Giữ **W** để đi qua cửa giữa |
| `?cang=vangia&den=sanh&buoi=dem` | Trong sảnh, nhìn về quầy thông tin |
| `?nhanvat=vangia` | Chọn nhân vật, xem cận cảnh hoặc tới điểm gặp |

Bấm nút thời tiết bên phải loa để chuyển lần lượt từ tự động sang mưa, nhiều mây, trời quang và trở lại tự động. Có thể vào trực tiếp từng chế độ với `tiet=mua`, `tiet=may` và `tiet=quang`. Chu kỳ tự động dài 165 giây. Mưa làm đổi lớp mây, nắng, sương, sóng, độ ướt mặt đường và tiếng nền. Thời tiết là kịch bản mô phỏng.

Bấm loa hoặc chọn **Nghe thoại** trong hội thoại. Sáu người có lời chào, trong đó chị bán nước, du khách và ngư dân mang phao có thêm hai lời đáp mỗi người. Hệ thống chỉ tải câu đang nói. Chọn câu khác hoặc đóng hộp thoại sẽ dừng câu trước. Mức âm thanh điều khiển độ mở miệng. Khi tắt tiếng, cử động miệng dùng nhịp minh họa. Đây chưa phải hệ thống khớp từng âm vị.

## Phạm vi và nguồn

- Nhà ga là phương án minh họa cho mô phỏng 2030. Ba cửa trượt dẫn vào sảnh tầng trệt với 54 ghế, ba quầy, biển chỉ dẫn và cây xanh. Quầy là đạo cụ, chưa có giao dịch vé. Các lưới trang trí, cửa và phần mở tường được dựng khi tải cảnh, giữ nguyên GLB nguồn.
- Cảnh dùng Three.js với vật liệu PBR. Dữ liệu bề mặt liền mạch có kích thước 256, 512 hoặc 1024 px tùy mức đồ họa. Độ nhám, vi cấu trúc và màu của mặt lát thay đổi theo độ ướt. Chi tiết tóc, da và nét mặt dùng hệ tọa độ của mô hình trước khi biến dạng theo xương.
- Tối đa 6, 12 hoặc 18 người phụ trợ theo chất lượng thấp, vừa hoặc cao, ngoài sáu người có thoại. Tái sử dụng khung xương và mô hình có sẵn. Bản nhẹ bỏ người ngồi. Các tuyến đi bộ được đặt trước, có dừng, nhường người chơi và tránh mưa.
- Phim lưu ở giai đoạn nhà ga dùng giọng Linh trên macOS. Bản chơi hiện tại có [15 câu thoại dùng 5 giọng Việt và hướng dẫn tạo lại](../hanh-trinh/README.md).
- `npm run check` bao gồm các bài kiểm tra, kiểm tra GLB và dựng web. Đã thử bằng Chrome trên máy tính, trong đó có mô phỏng cảm ứng. Chưa đo hiệu năng trên điện thoại thật. Video quay từ lớp WebGL và Web Audio, có chuyển vị trí để giới thiệu các khu vực. Ảnh chụp giữ nguyên lớp điều khiển.
