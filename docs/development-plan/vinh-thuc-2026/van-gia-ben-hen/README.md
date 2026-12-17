# Giai đoạn 3 · Từ Cảng Vạn Gia tới Bãi Bến Hèn

Bản tích hợp 17/12/2026 · [Lớp địa lý, độ tin cậy và giới hạn đo đạc](../du-lieu/README.md) · [Phiếu khảo sát](../khao-sat.csv)

## Đi thử trong game

Mở đường dẫn tương ứng ở máy chủ đang chạy bản game.

| Điểm vào | Đường dẫn |
|---|---|
| Bãi xe trong cảng 1:1, bấm F rồi chọn dẫn đường bằng xe máy | `/?cang=vangia&den=bai-xe&tiet=quang` |
| Khởi hành và đi tự động | `/?cang=vangia&den=dao&diem=van-gia-ben-hen&tiet=quang` |
| [Trước ngã rẽ đầu](nga-re.jpg) | `/?cang=vangia&den=dao&diem=nga-re` |
| [Xóm Bến Hèn](xom-ben-hen.jpg) | `/?cang=vangia&den=dao&diem=xom-ben-hen` |
| [Đường bê tông xuống bãi](loi-xuong-bai.jpg) · [Khung điện thoại](mobile.jpg) | `/?cang=vangia&den=dao&diem=loi-xuong-bai` |
| [Từ bãi trở về cảng](ben-hen-van-gia.jpg) | `/?cang=vangia&den=dao&diem=ben-hen-van-gia` |

Các điểm xem dọc đường mở ở trạng thái dừng. **G** bật hoặc tắt dẫn đường. **WASD** nhận lại tay lái. Tới điểm dừng, bấm **F** xuống xe và **W** đi theo hướng đã xoay về bãi. Muốn quay lại, chọn **Nhìn về xe**, đi lại gần và bấm **F**, rồi **Lái về Cảng Vạn Gia**. **Về bến nhanh** là lựa chọn bỏ qua chặng chạy xe. Tới cảng, chọn **Vào cảng** để chuyển sang cảnh 1:1.

[Điểm dừng](stop.jpg) · [Xuống xe cạnh hàng phi lao](walk.jpg) · [Đi bộ ra bãi](sand.jpg)

## Cơ sở dựng cảnh

- Dùng tim đường từ bản trích [OpenStreetMap](https://www.openstreetmap.org/copyright) ngày 19/11/2026 và [chỉ dẫn Bến Hèn](../../../../client/scripts/lib/village-lanes.mjs) của dự án. Chiều dài mô hình tới nút dừng là 5.477 m. Hai nút rẽ chính lần lượt ở khoảng 2,60 và 4,63 km từ cảng. Ghim bãi cách điểm dừng khoảng 101 m đường thẳng. Tỷ lệ ngang trong cảnh khám phá là 0,18 đơn vị game/m. Giá trị trên biển và thanh dẫn đường đã quy đổi về mét địa lý.
- [Công báo Quảng Ninh, trang 149](https://congbao.quangninh.gov.vn/congbao/congbao.nsf/CC6D4E07F566334147258C1C002A540D/%24file/QD%2062-.signed.pdf#page=149) ghi nhận địa danh đường rẽ Bến Hèn. [Visit Quảng Ninh, ngày 28/09/2026](https://visitquangninh.com/vi/dao-vinh-thuc-ve-dep-hoang-so-tho-mong-tai-quang-ninh-5388) cung cấp tham chiếu chung về đường nhỏ, thảm cây và mức độ giao thông. [Cổng Quảng Ninh](https://quangninh.gov.vn/Trang/ChiTietTinTuc.aspx?nid=170997) mô tả bến, khu chờ và bãi xe.
- Nhà mái ngói, mái tôn, nhà sân thượng, biển chỉ hướng, điểm dừng và dải 82 cây phi lao đều là minh họa. Vị trí biển, số cây, khe bê tông, màu sơn và luồng xe chưa được khảo sát từng điểm. Phần cuối nhánh đường xóm có nội suy. Cần vệt GPS và ảnh theo phiếu RD01, BH01, BH02, VG01 và VG02.
- Cảnh cảng 1:1 vẫn có nội dung quy hoạch 2030. Giữa hai tỷ lệ dùng chuyển mờ từ khung hình cũ sau khi cảnh mới dựng xong, kết hợp hoạt cảnh lên xe. Giờ mô phỏng được ghi khi về cảng và khôi phục khi đi tiếp trong cùng phiên. Cảnh cảng dùng ba mức sáng. Tuyến xe điện riêng vẫn rút gọn.

## Kiểm tra

Chạy `npm run check` trong `client`. Bộ [kiểm thử tuyến](../../../../client/scripts/ben-hen.test.mjs) kiểm tra biển hai chiều, nền khô, va chạm, đi bộ từ xe ra bãi và trở lại, giao thông ngày khô và mưa. Bản tích hợp đạt 127 bài, kiểm tra 39 GLB và dựng web thành công. Đã kiểm tra trên Chrome với khung máy tính và mô phỏng màn hình điện thoại. Các ảnh đính kèm là ảnh game để phục vụ đối chiếu khi có ảnh thực địa.
