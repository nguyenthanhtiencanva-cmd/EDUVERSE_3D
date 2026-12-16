# Cảng Vạn Gia · Ánh sáng, mặt biển và cư dân

15/12/2026 · [So sánh bốn góc máy](index.html) · [Xem lượt chơi](van-gia.webm) · [Ảnh màn hình dọc](phone.png)

Trong thư mục `client/`, chạy `npm run dev`. Thêm một trong các đuôi địa chỉ dưới đây vào URL do Vite hiển thị.

| Đường vào | Góc nhìn đầu tiên |
|---|---|
| `?cang=vangia` | Ban ngày, từ phao nhìn lên nhà ga |
| `?cang=vangia&buoi=hoanghon` | Từ phao nhìn về nắng chiều trên biển |
| `?cang=vangia&buoi=dem` | Đèn cầu dẫn và cửa kính nhà ga |

Dùng ba biểu tượng thời gian trên thanh công cụ để đổi ánh sáng mà vẫn đứng nguyên tại chỗ. Từ bến phao, đi thẳng lên cầu để gặp du khách. Bấm **E**, chọn câu nhờ chụp ảnh rồi chào tạm biệt. Khi lối đi trống, du khách tiếp tục hành trình. [Hướng dẫn điều khiển](../THE_GIOI_MO.md).

![Ánh hoàng hôn trên mặt biển và bến phao](life-dusk.png)

## Thay đổi trong bản web

- [Ánh sáng](../../../client/src/world/vangia/PortLighting.jsx) dùng hướng chiếu chung với bầu trời và biển, bóng đi theo camera. Đèn gần người xem tạo vùng sáng cục bộ. Sương thưa hơn ở Flycam để nhìn được bến hàng. Ba thời điểm là các thiết lập mỹ thuật cho mô hình quy hoạch 2030.
- [Mặt biển](../../../client/src/world/vangia/PortWater.jsx) kết hợp hai sóng dài và các lớp gợn nhỏ. Tàu, phao luồng và phao câu dùng chung [hàm độ cao sóng](../../../client/src/world/vangia/atmosphere.js). Bọt ven bờ chỉ xuất hiện tại một số đoạn kè và phao. Ở mức **Cao** với hỗ trợ kết xuất màu dấu phẩy động, mặt biển phản chiếu cảnh qua một lượt vẽ 640×384. Các cấu hình khác dùng màu trời và hướng nắng để giảm tải.
- [Vật liệu](../../../client/src/world/vangia/surfaces.js) dùng tọa độ theo mét, thêm mạch lát, hạt bê tông, vệt ẩm, kính và bóng tiếp xúc. Kính nhà ga mô phỏng phản sáng và đèn bên trong. Bốn bồn cây dùng chung lưới lá. Các thay đổi này chạy trong Three.js và giữ nguyên tệp Blender, GLB cùng lưới va chạm.
- [Cư dân](../../../client/src/world/vangia/VanGiaLife.jsx) nhìn về phía khách ở gần, giảm tốc khi quay đầu và dừng nếu có người chắn đường. Du khách có nhịp ngắm biển và chụp ảnh ở đầu cầu. [Chuyển động bổ sung](../../../client/src/world/vangia/behavior.js) được hoàn lại trước khi đọc khung xương kế tiếp, giữ nguyên động tác cầm cần, máy ảnh, phao và trái dừa. Các tuyến đi và hành động vẫn được lập trình sẵn.

## Kiểm tra

- `npm run test:vangia` đạt 25/25, gồm kiểm tra phao theo sóng, khớp đầu, nhường lối, ba hướng sáng và khôi phục vật liệu khi rời cảng.
- `npm run check` đạt 65/65, kiểm tra 32 GLB web và đóng gói thành công.
- Chrome cục bộ đã thử đi qua cầu, đổi vai, ba thời điểm, Flycam và hai lựa chọn trả lời của chị bán nước và ngư dân mang phao. Lượt chơi 1280×800 ghi lại tương tác chụp ảnh với du khách. Đã kiểm tra giao diện cảm ứng mô phỏng 390×844, chưa đo trên điện thoại thật.
- Mở `index.html` ngay trong thư mục này để kéo vạch so sánh ảnh chụp từ hai bản ở cùng vị trí và hướng nhìn. Tàu và người đi bộ có thể ở những thời điểm khác nhau trong chu kỳ chuyển động.
