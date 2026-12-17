# Vĩnh Thực 2026 · Giai đoạn 1 và 2

Bản tích hợp ngày 17/12/2026. [Xem sa bàn](toan-dao.jpg) · [Bản đồ chọn điểm](ban-do.jpg) · [Điện thoại](dien-thoai.jpg) · [Lái xe](lai-xe.jpg) · [Kế hoạch và nguồn đối chiếu](../README.md)

Trong bản web, mở `/?map=new` để xem sa bàn hoặc `/?cang=vangia&den=dao&diem=ban-do&tiet=quang` để vào thẳng bản đồ khám phá. Chọn **3 · Bãi Bến Hèn**. Dùng **F** xuống xe, **W** đi tới bãi và **M** mở lại bản đồ. Xe dừng ở nút đường trong game. Khoảng cách ghi “theo bản đồ” khi xe tự chạy được tính dọc tim đường. Quãng đi bộ trên bản đồ là khoảng cách thẳng giữa điểm dừng và ghim. Đồng hồ, tốc độ và khoảng cách trong nhiệm vụ dùng tỷ lệ chơi.

## Hồ sơ địa lý

Kéo các tệp GeoJSON vào QGIS với hệ EPSG:4326. Thứ tự là kinh độ rồi vĩ độ. Để đo bằng mét, chuyển bản sao sang UTM 48N, EPSG:32648. Cách quy đổi cục bộ của game dùng mặt phẳng tiếp tuyến gần đúng quanh 107,93° Đ và 21,385° B. Trục X hướng Đông, Z hướng Nam. Sa bàn dùng 1 đơn vị cho 100 m, cảnh tự do dùng 18 đơn vị cho 100 m, cảnh cảng chi tiết dùng 1 đơn vị cho 1 m. Sa bàn mặc định phóng đại cao độ 3 lần.

| Lớp | Cách đọc |
|---|---|
| [Tiếp cận](tiep-can.geojson) | 7 ghim, 7 điểm dừng mô phỏng, 7 vị trí trong cảnh cảng. Lọc theo `kind` và `status`. Các điểm trong cảng dùng gốc OSM và độ lệch của mô hình 1:1, chưa khảo sát tọa độ. |
| [Đường](giao-thong.geojson) | 12 đoạn chính 27,14 km, 63 nhánh 10,89 km, 16 đường mòn 8,57 km, 1 tuyến phà tham khảo chưa xác minh lịch. Các độ dài làm tròn từ đường gấp khúc. |
| [Nút giao và đầu đường](nut-duong.geojson) | 62 nút bậc 3 trở lên và 65 nút bậc 1 trên đồ thị xe. Đầu đoạn trong dữ liệu có thể là chỗ thiếu bản đồ. |
| [Mép nước](mep-nuoc.geojson) | 42 đường trong toàn khung quan sát, gồm cả ao, đầm, đất lân cận. Lấy đường đồng mức 0 của lưới khoảng cách, giản lược với ngưỡng 3,2 m. |
| [Đối chiếu từng điểm và SHA-256](kiem-tra.json) | `anchor` là mốc tham chiếu dự án khi có, `displayPin` là ghim hiển thị, `gate` chờ đo, `parkingGame` và `walkStartGame` là vị trí dừng và bắt đầu đi bộ theo thiết kế. Người chơi thực tế bước sang bên xe khi xuống. |
| [Bản trước](../doi-chieu.geojson) | Lọc `game_link` để so 6 đoạn nối tự tạo của bản cb2542e với mạng mới. Tổng độ dài cũ khoảng 1.945 m. |

| Điểm đến | Đoạn tự tạo đã bỏ (m) | Theo đường từ bến (m) | Từ điểm dừng đến ghim (m) |
|---|---:|---:|---:|
| Cảng Vạn Gia | 80 | 0 | 8 |
| Bãi Bến Hèn | 805 | 5.477 | 101 |
| Bãi Đầu Đông | 438 | 4.459 | 341 |
| Phân hiệu Vĩnh Trung | 59 | 6.697 | 59 |
| Trường TH&THCS Vĩnh Thực | 0 | 3.115 | 21 |
| Hải đăng | 49 | 10.486 | 18 |
| Điểm thờ tự gần Bến Hèn | 514 | 5.251 | 502 |

## Dữ liệu đã dùng và giới hạn

- **Bề mặt** dùng [Copernicus DEM GLO-30](../../../../client/public/terrain/vinh-thuc.json), bản phát hành 2021, EGM2008. Dùng đủ lưới 1 giây cung thay vì bỏ cách mẫu. Lưới sa bàn khu vực có 114.154 đỉnh, 217.114 tam giác. DEM gồm cả ảnh hưởng của tán cây và công trình. Không có phép đo cao độ mới năm 2026.
- **Mép nước** lấy từ [hai ô Sentinel-2 L2A](../sentinel-2.csv) ngày 21/09/2026 lúc khoảng 10 giờ 32 giờ Việt Nam. Hai ngày 10/11 và 05/12 bị che nhiều hơn trên đảo. [Danh mục cửa sổ ảnh và mã băm](../../../../client/scripts/data/island-bands-2026.json) gồm B02, B03, B04, B08 ở 10 m và SCL ở 20 m. Dùng NDWI, phân lớp SCL, lọc nhiễu và đối chiếu DEM. Tại các ô nghi ngờ, dùng DEM hỗ trợ. Chỉ số NDVI được tổng hợp ở 40 m. Chưa quy về cùng mực triều. Độ phân giải ô khác với sai số định vị. Nền đáy, sóng, bề rộng đường, vật liệu, nhà và cây là mô phỏng. Ảnh nền ngoài khung đảo giữ nguồn EOX 2016.
- **Đường** lấy từ [bản trích OSM ngày 19/11/2026](../../../../client/src/education/island-roads.json) vì lần cập nhật trực tuyến không thành công. Chỉ ghép nút trùng tọa độ đã lưu. Bản trích thiếu mã nút gốc, phân tầng cầu, quyền đi lại và hướng một chiều. Dẫn đường hai chiều trong game không xác nhận quyền lưu thông thực tế. Xe máy tự dẫn có 74 đoạn nối được, xe điện mô phỏng ưu tiên trục chính, đường mòn dành cho đi bộ. Cảnh riêng của xe điện vẫn dùng lý trình rút gọn với lát cắt bờ đã cập nhật.
- **Kiểm tra thực địa** ưu tiên nhánh `lane-62` có phần nội suy theo [chỉ dẫn Bến Hèn](../../../../client/scripts/lib/village-lanes.mjs), sau đó là `lane-61` cách nút mạng gần nhất khoảng 897 m và sáu đoạn `review_water=true` có đỉnh gần mép nước. Hai ghim bãi đã dịch 25 m và 220 m trong dự án cũ, không suy ngược thành tọa độ đo. Tên điểm thờ tự, cổng trường, dốc phà, điểm đỗ, lịch phà và sáu nhóm P0 trong [phiếu khảo sát](../khao-sat.csv) còn chờ kiểm chứng. Chưa có mốc độc lập để tính RMSE. Các trường chưa biết để trống. Lớp này phục vụ trò chơi và rà soát dữ liệu.
- **Nguồn và quyền** · Contains modified Copernicus Sentinel data 2026. Copernicus DEM © DLR e.V. 2010–2014 và © Airbus Defence and Space GmbH 2014–2018, Produced using Copernicus WorldDEM-30. [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Các mục có ghi hồ sơ dự án cần đối chiếu quyền riêng khi tái sử dụng.

## Dựng lại từ thư mục client

Dùng Node theo dự án. Phần dựng ảnh cần Python 3 có numpy, scipy, Pillow và scikit-image. Trình dựng cây dùng sips trên macOS. Bản web đã có dữ liệu đóng gói và không cần tải lại khi chơi.

```sh
npm run island:fetch
npm run island:surface
npm run island:build
npm run models:compress -- vinh_thuc_terrain
npm run models:compress -- vinh_thuc_roads
npm run check
```

Hai lệnh đầu chỉ cần khi dựng lại lớp Sentinel-2. Bộ tải ghi các cửa sổ raster vào `.geo-cache` ở gốc kho. Trình dựng đối chiếu mã băm trước khi tạo lưới. Giữ nguyên bản trích đường để tái tạo mốc tháng 11. Lệnh `npm run island:audit` chỉ xuất lại hồ sơ đường, nút và tiếp cận. Lớp mép nước do `island:surface` xuất.

Bản kiểm tra gồm 124 bài đạt, 39 GLB web hợp lệ, 56 hành trình có hướng qua tám điểm gồm cả đầu đường phía tây, kiểm tra từng đoạn xe máy, bơi về hai bãi, vòng 34 phao và kiểm tra tọa độ hai chiều. Đã mở Chrome ở 1280 × 850 và 390 × 844. Kiểm thử phần mềm chỉ đánh giá tính nhất quán của mô hình.
