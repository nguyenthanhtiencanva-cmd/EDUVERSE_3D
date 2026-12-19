# Thiết kế lại đảo Vĩnh Thực theo hiện trạng 2026

**Ngày đối chiếu 17/12/2026** · Bản game làm mốc `cb2542e` · [Bản triển khai giai đoạn 1–2, số đo và ảnh thử](du-lieu/README.md) · [Giai đoạn 3, tuyến Vạn Gia – Bến Hèn](van-gia-ben-hen/README.md) · [Bến Hèn, Đầu Đông và hải đăng trong bản chơi](ven-bien/README.md) · [Ngắm cảnh Bến Hèn và ảnh đối chiếu](canh-quan/README.md) · [Dựng cảnh từ ảnh và video](khao-sat-3d.md) · [17 nguồn ảnh, video và mô hình minh họa Bến Hèn](tu-lieu/index.html)

Các mục dưới đây mô tả đề xuất ban đầu và dữ liệu trước khi thay đổi bản chơi.

[Xem kế hoạch và bản đồ tương tác](index.html) · [PDF 4 trang](Vinh-Thuc-2026.pdf) · [Phiếu 13 việc khảo sát](khao-sat.csv) · [7 ghim và 6 lối game tự sinh cho QGIS](doi-chieu.geojson) · [Danh mục 6 lớp Sentinel-2](sentinel-2.csv)

## Quyết định thiết kế

**Chọn tuyến Vạn Gia – xóm đảo – Bến Hèn để dựng trước.** Một người chơi phải nhận ra mình đang ở bến nào, rẽ ở đâu, xuống xe chỗ nào và đi thế nào qua hàng phi lao tới bãi. Bản mẫu đi được hai chiều dự kiến cuối tuần 4. Sau khi duyệt, mở rộng sang Đầu Đông, hải đăng Đầu Tán, hai điểm trường, điểm thờ tự và đường phía tây. Bảng công việc tám tuần và tiêu chí nghiệm thu nằm ở trang 3 của PDF.

- **Mốc hiện trạng**. Địa bàn gồm hai xã cũ theo [Nghị quyết 1679, mục 21](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-1679-nq-ubtvqh15-sap-xep-cac-don-vi-hanh-chinh-cap-xa-cua-tinh-quang-ninh-nam-2025-119250616230259772.htm). Dùng “xã Vĩnh Thực, thành phố Quảng Ninh” theo [Nghị quyết 36/2026/QH16](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-36-2026-qh16-thanh-lap-thanh-pho-quang-ninh-tu-1-9-2026-119260903082603583.htm). Tên Vĩnh Trung vẫn chỉ địa bàn, thôn hoặc phân hiệu khi có căn cứ.
- **Vạn Gia**. [Quyết định 778/QĐ-UBND, Điều 1](https://www.quangninh.gov.vn/Lists/VanBanPhapQuy/Attachments/72222/Quy%E1%BA%BFt%20%C4%91%E1%BB%8Bnh%20C%C3%B4ng%20b%E1%BB%91%20B%E1%BA%BFn%20th%E1%BB%A7y%20n%E1%BB%99i%20%C4%91%E1%BB%8Ba%20x%C3%A3%20V%C4%A9nh%20Th%E1%BB%B1c.signed.pdf#page=1) ký ngày 06/11/2026. Ngày 12/11 là ngày [Báo Quảng Ninh đăng tin](https://baoquangninh.vn/mo-ben-thuy-noi-dia-xa-vinh-thuc-post3426831.html). Cần sửa sự nhầm lẫn này trong mô tả `vg-ben-pha` khi triển khai. Quy mô 16.000 m² gồm cả đất và nước, khác diện tích mặt bến 406 m². Dốc 8 × 24 m gắn với bến phà. Điểm ghim OSM đang làm gốc cảnh không đủ để đặt dốc. Chờ bản 1/500 và các mốc VN-2000 để xác định hướng, vị trí. Chưa xác minh lịch chạy phà vào ngày chốt.
- **Đời sống**. [Cổng thông tin Quảng Ninh](https://www.quangninh.gov.vn/Trang/ChiTietTinTuc.aspx?nid=165621) ghi nhận kết nối tàu cao tốc từ Mũi Ngọc, trải nghiệm nghề biển và ẩm thực. Giữ lại chuỗi kéo lưới, về bến và dùng bữa. Quầy chợ, giờ 18–23, cá, giá vỏ sò và tuyến nhiệm vụ là thiết kế trong game. Đưa vào chế độ trải nghiệm có nhãn riêng.
- **Khác biệt giữa các nguồn**. [Đại biểu Nhân dân](https://daibieunhandan.vn/dao-vinh-thuc-vien-ngoc-tho-noi-dia-dau-dong-bac-10428695.html) hỗ trợ đối chiếu hai bãi và phi lao. Cách gọi điểm thờ tự khác với nguồn địa phương và ghim dự án. Giữ nguyên mã địa điểm nội bộ, chờ biển tên trước khi viết lời dẫn. Tư liệu cũ về [đá ở Đầu Đông và bậc lên hải đăng](https://mongcai.gov.vn/vi-vn/tin/tuoi-tre-mong-cai-voi-hoat-dong-trai-nghiem-du-lich-cong-dong/24021-58053-327343) chỉ dùng lập danh sách góc cần chụp lại.

## Công việc kỹ thuật đầu tiên

1. Tạo nhánh dữ liệu theo năm. Lưu riêng tọa độ địa danh, vị trí nhãn, cổng vào, điểm đỗ xe và điểm bắt đầu đi bộ bằng khóa `poiId`. Giữ nguyên liên kết trò chơi và sổ hành trình cũ. Mỗi bản ghi cần nguồn, ngày quan sát, sai số, quyền dùng, người xác nhận và trạng thái hiện trạng, minh họa hoặc quy hoạch.
2. Đưa [lớp đối chiếu](doi-chieu.geojson) vào QGIS ở EPSG:4326. Lọc `kind=game_link`. Sáu đoạn thẳng là phép chiếu ngược từ [mã tạo đường](../../../client/src/world/roam/island.js). Đường ở bãi kết thúc tại điểm dừng game, có thể cách ghim. So với [đường phụ](../../../client/src/education/island-road-lines.json), [ghi chú đường xóm](../../../client/scripts/lib/village-lanes.mjs) và vệt GPS. Không xuất các đoạn tự sinh thành đường thực địa.
3. Kiểm tra 805 m ở Bến Hèn, 514 m gần điểm thờ tự, 438 m tại Đầu Đông, 80 m ở bến, 59 m tại phân hiệu và 49 m tại hải đăng. Tổng khoảng 1.945 m sau quy đổi 0,18 đơn vị game/m, tính theo chiều dài 6 đoạn đã làm tròn. Đây là khối lượng cần rà soát. Một phần có thể trùng đường hiện có. Trường Vĩnh Thực dùng nút hiện có, vẫn cần xác minh cổng.
4. Sau khi chốt tim đường và lối vào, cập nhật nền, đường và va chạm trước khi sinh lại nhà, cây. [Danh sách ghim](../../../client/src/education/island-places.json) ghi rõ các độ dịch và mốc thầy xác nhận. Các vùng cảnh chi tiết cần cùng gốc với [phép đổi tọa độ](../../../client/src/world/geo.js) và [cảnh cảng](../../../client/src/world/vangia/layout.js). Ghi rõ phần nào của [bảy điểm trong cảng](../../../client/src/education/van-gia-stops.json) chỉ dựa vào quy hoạch.
5. Thử hai chiều ở từng lối đi, kiểm tra lưu tiến độ khi chuyển lớp. Xác nhận sáu góc đối chiếu gồm nhìn từ biển vào bến, chân dốc, chỗ đón xe, ngã rẽ vào xóm, lối qua phi lao và từ cát nhìn ngược vào bờ. Không có ảnh nguồn thì hạ xuống mức minh họa.

## Đọc bản đồ và kiểm tra lại phép tính

- Mở `index.html` ngoại tuyến trong trình duyệt. Bật tắt trục chính, đường phụ và lối tự sinh để tìm đoạn trùng hoặc thiếu. Chuyển ba ngày chụp để xem độ che phủ. Bật “Địa hình” để xem riêng độ cao tương đối. Trang 4 có các đường dẫn dữ liệu gốc.
- Lấy lớp SCL 20 m ở hai ô 48QYJ và 48QZJ, Sentinel-2 L2A từ Earth Search. [Tệp CSV](sentinel-2.csv) lưu mã cảnh, UTC, đường dẫn, độ che mây **toàn ô** và SHA-256. Mã lớp theo [Sentinel Hub](https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-2/scene-classification/). Tỷ lệ toàn ô không thể thay cho tỷ lệ trên đảo.
- Khung so sánh 1.040 × 438 ô, góc tây bắc 107,816° Đ và 21,408° B. Lấy tâm ô cách nhau 20 m theo quy đổi của dự án, chuyển sang UTM 48N (EPSG:32648), đọc lớp SCL theo ô chứa điểm. Ghép YJ trước, ưu tiên ZJ có dữ liệu ở vùng chồng. Lấy mẫu song tuyến tính [DEM GLO-30](../../../client/public/terrain/vinh-thuc.json), chọn vùng liên thông bốn hướng lớn nhất có cao độ trên 0,3 m. Độ cao được tô bóng cho dễ đọc.
- Trong 88.187 ô mẫu, số ô thuộc lớp 3, 8, 9 hoặc 10 lần lượt là 0 ngày 21/09, 12.778 ngày 10/11 và 65.680 ngày 05/12. Mặt nạ phục vụ so sánh ba ngày, không phải ranh pháp lý. Chưa chuẩn hóa triều hay xác minh thay đổi công trình. Cần ảnh mặt đất để dựng mặt tiền, từng cây, bờ kè và lối nhỏ. Khi có ảnh mới, lưu ngày và trạng thái triều thay vì suy ra biến động bằng cách trừ hai mặt nước.
- Bản đồ sử dụng dữ liệu Copernicus Sentinel đã xử lý năm 2026, Copernicus DEM © DLR e.V. 2010–2014 và © Airbus Defence and Space GmbH 2014–2018, Produced using Copernicus WorldDEM-30, cùng dữ liệu [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Ảnh báo chí chỉ được dẫn nguồn để tham khảo.

## Bờ cát Bến Hèn trong bản chơi 3D

[Ban ngày](canh-quan/bo-cat.jpg) · [Hoàng hôn](canh-quan/bo-cat-chieu.jpg) · [Màn hình dọc](canh-quan/bo-cat-doc.jpg) · [Bộ tư liệu đối chiếu](tu-lieu/index.html)

Góc máy nhìn dọc bãi dựa trên [ảnh Bến Hèn của Bùi Thế Tâm, tháng 7/2018](https://commons.wikimedia.org/wiki/File:VinhThucBenHen.jpg). Ảnh giúp nhận diện dải cát vàng, các hàng sóng, cây bò sát cát và thuyền nhỏ. Dự án giữ nguyên địa hình và đường bờ trong dữ liệu đảo. Vị trí giàn phơi, kích thước thuyền, thảm cây và lịch làm việc của hai ngư dân là chi tiết mô phỏng. Chưa có bộ ảnh chồng phủ để đo kích thước và vị trí thực tế năm 2026.

- Mở bản chơi với chuỗi truy vấn `?cang=vangia&den=dao&diem=bo-cat-ben-hen&tiet=quang`. Thêm `&buoi=hoanghon` để xem màu cát và bọt sóng dưới nắng chiều.
- Nhấn **P** hoặc **Hiện điều khiển** để đi bộ. Đổi thành `diem=lang-chai` để xuất phát gần giàn lưới. Lúc trời khô vào ban ngày, quan sát trong 24 giây để xem một lượt đi và về giữa giàn và thuyền.
- Dải cát khô mở rộng về phía đất liền bằng vật liệu. Sóng ngoài bãi và chuyển động nổi của người bơi dùng chung cách tính pha theo độ sâu. Ở xa Bến Hèn, hiệu ứng chuyển dần về sóng mặc định.
- Chạy `npm run check` từ thư mục `client`. Các kiểm tra riêng nằm trong [ben-hen-shore.test.mjs](../../../client/scripts/ben-hen-shore.test.mjs).
