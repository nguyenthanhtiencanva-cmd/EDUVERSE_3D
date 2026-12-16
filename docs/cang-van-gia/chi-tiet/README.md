# Cảng Vạn Gia · Từ bến phao đến nhà ga

15/12/2026 · [Xem video có tiếng, 29 giây](trai-nghiem.webm) · [Chỉ nghe âm thanh stereo](am-thanh.webm)

![Cầu dẫn và nhà ga lúc hoàng hôn](return.png)

## Đi thử

Trong thư mục `client`, chạy `npm run dev` rồi thêm `?cang=vangia` vào địa chỉ Vite hiển thị. Dùng tai nghe và bấm **Bật âm thanh 3D** cạnh biểu tượng mặt trăng. Âm thanh mặc định tắt, tạm dừng khi ẩn thẻ và đóng khi rời cảng.

1. Quay về phía [tàu Vĩnh Thực 08](vessel.png), sau đó quay lại cầu dẫn. Tiếng động cơ đổi hướng theo góc máy. Tàu Vĩnh Thực 06 và phà Vĩnh Thực 01 có lịch cập bến riêng. Tốc độ di chuyển điều khiển tiếng máy và vệt bọt sau tàu.
2. Đi dọc cầu bằng **W**, giữ **Shift** để chạy. Nghe sự thay đổi của tiếng bước chân khi từ cầu lên quảng trường. Đổi sang [ban đêm](night.png) để xem dải đèn dưới mái và nghe tiếng biển khi chim ngừng gọi.
3. Đến gần [chị bán nước](vendor2.png), bấm **E** và chọn một câu hỏi. Âm nền giảm trong lúc trò chuyện. Muốn xem rõ mắt, môi và cử động của từng người, mở `?nhanvat=vangia`, chọn [bác ngư dân](face0.png) hoặc một nhân vật khác rồi bấm **Cận cảnh**.

## Phạm vi mô phỏng

- [Mặt tiền nhà ga](station.png) có ba mái đón, cửa lùa mô phỏng, lam chắn nắng, giằng và chỉ dẫn Việt – Anh. Đây là phương án ngoại thất minh họa cho cảnh quy hoạch 2030. Cửa cố định, chưa có nội thất tham quan.
- 18 cây dừa dùng chung một lưới. Lá dao động khác pha, bản chất lượng thấp giảm số lá chét. Va chạm dùng thân cây và khung sảnh đơn giản để giữ đường đến bảy điểm tham quan.
- Phụ kiện đi cùng thân của tám tàu cá và ba tàu khách. Mô hình GLB gốc được giữ nguyên. Các chi tiết mới được dựng trong Three.js khi tải cảnh.
- Sáu nhân vật dùng các mốc mắt và miệng đo trên lưới Meshy. Chớp mắt, khóe môi và nhịp mở miệng chuyển theo trạng thái hội thoại. Hội thoại vẫn bằng chữ, chưa có lồng tiếng hoặc đồng bộ khẩu hình theo âm vị.
- Web Audio tổng hợp sóng, gió, máy tàu, chim biển và bước chân. Các nguồn định vị dùng HRTF để tạo cảm giác về hướng khi nghe bằng tai nghe. Tiếng gió là lớp nền chung. Video ghi trực tiếp hình 3D và âm thanh của cảnh, có chuyển vị trí giữa các điểm và không chứa lớp nút điều khiển.

## Kiểm tra

Chạy `npm run test:vangia` cho các bài kiểm tra riêng của cảng hoặc `npm run check` để kiểm tra toàn dự án và dựng bản web. Kiểm tra bằng Chrome gồm các mức đồ họa, bật tắt âm thanh, chuyển góc máy, hội thoại, sáu khuôn mặt và [giao diện cảm ứng mô phỏng](touch568.png). Thiết bị di động thực tế có thể cho kết quả khác.
