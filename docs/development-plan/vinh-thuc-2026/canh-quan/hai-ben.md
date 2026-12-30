# Vạn Gia và Mũi Ngọc

Hai bến nằm ở hai đầu tuyến ca nô và phà trong chế độ khám phá đảo. Các ảnh trên trang này chụp từ bản dựng 3D.

| Vạn Gia trên đảo Vĩnh Thực | Mũi Ngọc phía đất liền |
| --- | --- |
| ![Cầu bê tông giật cấp và thuyền neo trước cảng](flycam-van-gia.jpg) | ![Nhà chờ, cầu thép và sàn phao](flycam-mui-ngoc.jpg) |
| ![Lốp đệm và bậc lên xuống nhìn từ bên cầu](anh-van-gia.jpg) | ![Giàn thép vàng nhìn chéo từ bờ](anh-mui-ngoc.jpg) |
| [Ảnh đối chiếu của Bùi Thế Tâm, 2018](https://commons.wikimedia.org/wiki/File:VinhThucCang.jpg) | [Ảnh đối chiếu của Bùi Thế Tâm, 2018](https://commons.wikimedia.org/wiki/File:MuiNgocBen.jpg) |

## Cách xem

Từ bãi xe Vạn Gia, mở mục **Lái xe điện** và chọn **Toàn cảnh · Cảng Vạn Gia** hoặc **Ra bến ca nô đi Mũi Ngọc**. Để vào thẳng một cảnh, thêm `?cang=vangia&den=dao&diem=toan-canh-van-gia&tiet=quang` sau địa chỉ bản chơi. Đổi tham số `diem` theo bảng dưới đây.

| Góc nhìn | Vạn Gia | Mũi Ngọc |
| --- | --- | --- |
| Toàn bến nhìn từ biển | `toan-canh-van-gia` | — |
| Đi bộ dọc bờ kè | `ke-van-gia` | — |
| Nhìn ra biển từ mặt bến phà | `doc-van-gia` | — |
| Mặt bằng bến, hướng bắc ở trên | — | `mat-bang-mui-ngoc` |
| Sân đón khách | — | `san-mui-ngoc` |
| Flycam gần cầu khách | `flycam-van-gia` | `flycam-mui-ngoc` |
| Nhìn ngang theo ảnh tư liệu | `anh-van-gia` | `anh-mui-ngoc` |
| Đầu lối ra tàu | `ben-van-gia` | `ben-mui-ngoc` |
| Sân thu mua cá | — | `cho-mui-ngoc` |

Trong chế độ ngắm cảnh, **F** đổi giữa flycam và mặt đất, **G** mở hoặc đóng góc mô phỏng ảnh năm 2018. Ở Vạn Gia, nhấn **O** hoặc **Toàn cảnh bến** để thấy cả dốc và cầu khách. Ở Mũi Ngọc, nhấn **O** hoặc **Mặt bằng bến** để xem từ trên xuống. Nhấn **P** để hiện lại điều khiển đi bộ. Thêm `&buoi=binhminh` để xem [cầu phao lúc sáng sớm](binh-minh-mui-ngoc.jpg). Giờ trong game chạy nhanh hơn đồng hồ thật.

Từ màn hình khởi hành ở Mũi Ngọc, chọn **Mặt bằng bến** để xem khu vực quanh quầy vé. Khi đứng gần quầy hoặc đầu cầu, chọn **Ca nô hoặc phà đến Vạn Gia** để quay lại bảng chọn chuyến. **L** mở vé ca nô. Mua vé rồi ra cửa A để đi ca nô (42 giây trên biển) hoặc cửa B để đi phà (72 giây). **Esc** tạm dừng hoặc tiếp tục. **Đến bến ngay** bỏ qua chặng biển. Xem [cách lên tàu và hoàn vé](../../../cang-van-gia/nhan-vat/minh.md). Xe máy ở lại trên đảo. **M** mở bản đồ, nét đứt xanh biểu thị tuyến.

## Mặt bằng Mũi Ngọc

![Bờ kè, sân đón, đường Mũi Ngọc và rừng phía đông nhìn từ trên xuống](mat-bang-mui-ngoc.jpg)

Hai ảnh chụp màn hình Google Maps do người dùng cung cấp cùng thể hiện một khu vực. Đặt phía bắc ở trên và biển ở bên trái. Thước 20 m trên ảnh rộng khoảng 176 px. Trong `muiNgoc.js`, `fromPlan` đặt mép kè gần lối ra tàu ở pixel (1050, 1050) của ảnh 2880 × 1800. Cứ 8,8 px tương ứng khoảng một mét trong cảnh bến. Tỉ lệ này chỉ dùng cục bộ vì thế giới giữa các điểm đến đã được thu nhỏ. Ở góc nhìn **Mặt bằng bến**, thước 20 m trong game tính theo độ cao của camera so với mặt sân, nên chỉ dùng để đối chiếu khoảng cách trên sân.

Từ đường Mũi Ngọc, đi qua gốc cây lớn ở khúc cua và băng qua sân bê tông để tới quầy vé. Xe đỗ dọc kè và nhà chờ mái xanh nằm về phía nam. Dốc thu mua cá ở phía bắc.

![Từ sân đón đi về phía cầu tàu](san-mui-ngoc.jpg)

Đường kè, hai nhánh đường và cụm mái nhà dựa trên các mốc nhìn thấy trong ảnh. Cao độ, chiều cao nhà, vị trí từng cây và xe là ước lượng. Nhà chờ, quầy vé, cầu dẫn và chỗ đậu ca nô, phà được bố trí để chơi. Ngày chụp màn hình không cho biết ngày thu nhận ảnh vệ tinh. Ảnh tham khảo chỉ dùng để xác định bố cục.

## Cơ sở dựng cảnh và giới hạn

- **Vạn Gia.** Điểm đặt theo dữ liệu địa danh của dự án ở 107.94538° Đ, 21.39299° B. Ảnh ngày 05/07/2018 cho thấy đoạn bến bê tông, bậc thấp dần, lan can, cặp lốp treo, đá ven bờ và các lớp tàu neo. Bảy tâm lốp trên được đánh dấu bằng tay trong ảnh quy về chiều rộng 860 px. Mô hình lặp nhịp này ở hai mặt. Khoảng cách và số lốp mặt khuất là ước lượng. Hình dáng bến và dãy nhà đã được đối chiếu thêm với đoạn bay bên dưới.
- **Mũi Ngọc.** Điểm đặt kế thừa từ `GeoIslandModel.jsx` ở 107.96556° Đ, 21.43522° B. Ảnh cùng ngày cho thấy nền gạch, giàn thép vàng, phao xanh và ca nô có máy đuôi. Một đầu giàn cố định trên sân, đầu kia theo mực triều mô phỏng. Vị trí nhà chờ, chiều dài giàn, bậc bên hông và bờ kè được nội suy. Tông trời lấy tham chiếu từ [ảnh bình minh Mũi Ngọc của Cấn Đình Loan, đăng năm 2024](https://congdankhuyenhoc.vn/vinh-thuc-hon-dao-xinh-dep-den-la-de-nho-179240905095813093.htm).
- **Đối chiếu năm 2026.** [Cổng thông tin Quảng Ninh](https://www.quangninh.gov.vn/Trang/ChiTietTinTuc.aspx?nid=164750) xác nhận tuyến tàu cao tốc giữa hai bến. [Báo Quảng Ninh ngày 12/11/2026](https://baoquangninh.vn/mo-ben-thuy-noi-dia-xa-vinh-thuc-post3426831.html) mô tả thêm bến nghiêng bê tông tại thôn Vạn Gia. Cảnh đặt dốc ở phía tây cầu khách. Chưa có bình đồ để xác nhận vị trí chính xác. Ca nô và phà trong trò chơi chỉ chở khách. Lựa chọn đi phà, giá và thời gian trên vé là quy ước của trò chơi.
- **Màu nước.** Năm mẫu nước lấy từ đoạn 61,35–65,60 giây tại Đầu Đông trong [phim về Vĩnh Thực](https://congdankhuyenhoc.vn/kham-pha-dao-vinh-thuc-hoang-so-nhung-an-chua-nhieu-dieu-thu-vi-179260905112222202.htm) chỉ tham chiếu màu nước xa bờ. Hai vùng nước trong cảng còn dùng màu từ ảnh của từng bến. Các góc flycam trong game do camera ảo ghi lại.
- **Di chuyển.** Nền địa hình dùng lưới DEM và dữ liệu bờ có sẵn của dự án. Đường cong qua vùng nước đi được trong game vòng về phía tây doi đất. Đáy biển, luồng, tốc độ và thủy triều đều được mô phỏng cho bản đồ thu nhỏ. Không sử dụng để dẫn tàu ngoài thực địa.

## Vạn Gia nhìn từ phía biển

![Bản dựng Vạn Gia với cầu khách, bờ kè, tháp viễn thông, dốc và nhóm thuyền neo](toan-canh-van-gia.jpg)

[Phóng sự Quảng Ninh TV đăng ngày 16/08/2025](https://www.youtube.com/watch?v=1nUrWc4vgR8&t=477s) có một cú máy liên tục từ giây 476,75 đến 480,08. Tháp trên đồi, nhà mặt tiền đỏ, nhà mái ngói, đầu cầu trên cọc, đường kè cong và cụm cọc phía tây cùng xuất hiện trong [ảnh Hữu Việt do Báo Quảng Ninh đăng ngày 12/11/2026](https://baoquangninh.vn/mo-ben-thuy-noi-dia-xa-vinh-thuc-post3426831.html). Ngày chụp ảnh chưa được xác nhận. Bố trí thuyền gần như trùng nhau nên hai tư liệu có thể cùng một lượt bay. Ảnh báo dùng để đối chiếu bố cục và lấy mẫu màu, tách khỏi bộ camera COLMAP.

COLMAP khớp 20/20 khung hình 1920 × 1080 lấy ở 6 hình/giây. Camera tiến gần như thẳng vào bờ nên dùng khung đầu và cuối làm cặp khởi tạo, giữ tiêu cự cố định và thử ba giá trị. Bộ dữ liệu lưu trong dự án có các kết quả sau.

| Tiêu cự giả định (px) | Điểm 3D thưa | Sai số chiếu lại trung bình (px) |
| --- | ---: | ---: |
| 1.120 | 5.113 | 0,469 |
| 1.380 | 4.546 | 0,476 |
| 1.660 | 4.043 | 0,482 |

Dùng nghiệm giữa để lấy vị trí tương đối của các cụm điểm tĩnh. Giữ điểm nhìn thấy từ ít nhất 6 ảnh, sai số tối đa 1,35 px. Mỗi vùng đánh dấu phải có ít nhất 12 điểm. So sánh độ sâu trung vị ở cầu, hai mặt tiền và sân phía tây giữa ba nghiệm. Sai số chiếu lại chỉ cho biết mức khớp trên ảnh. Tệp PLY lưu các điểm gốc, kể cả điểm ngoại lai, đặt gốc ở đầu cầu với các trục phải, sâu, lên theo camera đầu. Tọa độ dùng đơn vị tương đối.

`van-gia-profile.json` cung cấp các mốc cho `vanGia.js`. Trục ngang và chiều sâu được co giãn riêng để nối với bản đồ đảo thu nhỏ, giữ lối lên ca nô và nhánh đường hiện có. Mặt khuất, kích thước từng nhà, công năng nhà có biển cảng, cột đèn và thuyền là phần mô phỏng. Trò chơi dựng hình học từ các mốc và vật liệu, không tải phim hoặc đám mây điểm khi chạy.

[Quyết định 778/QĐ-UBND ngày 06/11/2026, Điều 1](https://www.quangninh.gov.vn/Lists/VanBanPhapQuy/Attachments/72222/Quy%E1%BA%BFt%20%C4%91%E1%BB%8Bnh%20C%C3%B4ng%20b%E1%BB%91%20B%E1%BA%BFn%20th%E1%BB%A7y%20n%E1%BB%99i%20%C4%91%E1%BB%8Ba%20x%C3%A3%20V%C4%A9nh%20Th%E1%BB%B1c.signed.pdf#page=1) ghi dốc bê tông 8 × 24 m và mặt bến 406 m². Khu giữa khung hình thiếu thị sai nên vị trí và độ dốc được ước lượng theo ảnh và đầu nhánh đường. Hệ số tại bến là 0,54 đơn vị game/m, diện tích nhân 0,54². Việc dùng kích thước trong quyết định cho dốc thấy trên phim năm 2025 là một giả định. Chưa có mốc VN-2000 hay bản vẽ để kiểm chứng.

| Dốc xuống nước | Bờ kè nhìn về cầu khách |
| --- | --- |
| ![Dốc bê tông ở bến phà](doc-van-gia.jpg) | ![Lối đi bên bờ kè](ke-van-gia.jpg) |

## Tái lập dữ liệu Vạn Gia

Chạy trong `EDUVERSE_3D/client` với tư liệu đã kiểm tra trên máy. `../.capture/web/files/van-gia-qtv-source.mp4` là đoạn hình không tiếng từ giây 475 đến 481 của phóng sự. `../.capture/web/files/2026-12-21/van-gia-ben-nghieng.img` là ảnh báo gốc. Chương trình đối chiếu SHA-256 trước khi chạy. Đoạn xem nhanh 80 khung hình trong thư mục địa điểm đã được cắt và mã hóa lại nên không thay thế được đoạn nguồn sáu giây.

```sh
npm run capture -- setup
../.capture/venv/bin/python scripts/trace-van-gia.py --solve --ply "../../Anh Cang Van Gia/Du lieu 3D/Van-Gia-QTV.ply"
node --test scripts/harbors.test.mjs
```

`--solve` chuẩn bị những bộ camera còn thiếu. Khi đã có dữ liệu trong `../.capture/jobs/van-gia-qtv/solve-*/0`, có thể bỏ tùy chọn này. Xem `van-gia-report.json` trong thư mục công việc để biết kết quả của ba nghiệm. Báo cáo `report.json` của lần chạy tự động ban đầu không được dùng để đặt mốc. Số điểm có thể dao động nhẹ khi khớp lại từ đầu. Tệp nguồn, cơ sở dữ liệu và PLY chỉ lưu trên máy.

## Đối chiếu Mũi Ngọc bằng flycam

![Sân phân loại hải sản trong bản dựng](cho-mui-ngoc.jpg)

Từ [flycam của Khang Thỏ BN đăng ngày 26/04/2023](https://www.youtube.com/watch?v=ETX2x4Gk7l8&t=108s), lấy 29 khung hình trong khoảng 108–196 giây. COLMAP khớp được cả 29 góc máy, cho 14.553 điểm và sai số chiếu lại trung bình 0,534 pixel. Con số này đo mức khớp giữa các ảnh. Chưa có mốc khống chế trắc địa để suy ra sai số ngoài thực địa.

Trên khung 4, 13 và 28, đánh dấu bằng tay cửa ra bến, đầu kè bắc, rìa hàng cây và chân tòa nhà hai tầng. Ba mốc đầu xác định mặt phẳng gần đúng của sân. Chiếu đường mép kè lên mặt phẳng này, quy khoảng cách từ lối ra tàu đến đầu kè bắc thành 42 đơn vị trong trò chơi. Bản dựng giữ các mốc kè phía bắc từ `mui-ngoc-profile.json`. Đoạn kè phía nam và các cụm nhà theo mặt bằng trong ảnh vệ tinh. Đoạn nối với cầu phao và dốc xuống nước được chỉnh theo tỉ lệ nhân vật. Vị trí nhà dân, địa hình khuất, số tàu và khu thu mua là ước lượng.

- [Video mặt đất của Trần Gia Bảo ngày 11/06/2023](https://www.youtube.com/watch?v=LWDIJOB9uqw&t=4s) cho thấy khối nhà hai tầng màu kem, trụ hồng, lan can trắng và nắp đỏ. Công trình này tách khỏi nhà chờ.
- [Ảnh Hữu Việt trên Báo Quảng Ninh ngày 15/06/2026](https://baoquangninh.vn/quyet-tam-go-the-vang-vi-tuong-lai-nghe-ca-ben-vung-3411256.html) là căn cứ dựng tàu gỗ xanh có mái che, lốp chắn, sọt và xe thu mua. Có chín thuyền neo gần Mũi Ngọc, trong đó bốn chiếc tập trung ở dốc thu mua cá. Nhân vật ở sân hoạt động từ 4 giờ 30 đến 18 giờ 30 khi trời không mưa lớn. Đây là lịch mô phỏng.
- [Ảnh Hồng Việt ngày 11/06/2026](https://baoquangninh.vn/dam-bao-ttatgt-phuc-vu-ky-thi-tot-nghiep-thpt-2026-post3411042.html) dùng để đối chiếu màu ca nô trắng vàng trên tuyến. Chưa xác định được đầu bến trong ảnh.

## Tái lập dữ liệu Mũi Ngọc

Chạy từ `EDUVERSE_3D/client` trên máy có kho tư liệu. Lệnh ghép ảnh tạo một thư mục mới cho mỗi đợt. Giữ bộ kết quả đã có khi chỉ cần xuất lại đường kè. Chạy hai lệnh Python cuối để xuất dữ liệu từ đợt đã ghép.

```sh
mkdir -p ../.capture/mui-ngoc-flight
ffmpeg -ss 108 -i ../.capture/web/files/2026-12-21/ETX2x4Gk7l8.mp4 -t 88 -vf "fps=1/3,scale=1440:-2" -q:v 2 ../.capture/mui-ngoc-flight/%03d.jpg
npm run capture -- solve mui-ngoc-2023-ke-cong ../.capture/mui-ngoc-flight
../.capture/venv/bin/python scripts/measure-mui-ngoc.py
../.capture/venv/bin/python scripts/trace-mui-ngoc.py
```

Có thể thêm `--ply duong-dan.ply` vào lệnh cuối để xuất đám mây điểm thưa có màu, trục Z hướng lên. Tệp cục bộ `Anh Tuyen Mui Ngoc/Du lieu 3D/Ke-Mui-Ngoc-2023.ply` có thể còn điểm nhiễu ngoài bờ. Bản web chỉ đọc các mốc và màu trích xuất. Để xác nhận thời điểm thay đổi, cần biết ngày chụp thực tế của ảnh vệ tinh.

## Dựng lại và kiểm tra

Trong `EDUVERSE_3D/client`, chạy `../.capture/venv/bin/python scripts/measure-harbors.py` khi có kho tư liệu và `Nguon-tu-lieu.csv`. Cần Python 3.11 trở lên, Pillow, NumPy và imageio-ffmpeg. Chương trình đối chiếu SHA-256, sau đó ghi `src/education/harbor-observations.json`. Hai ảnh của Bùi Thế Tâm được ghi nguồn theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Ảnh báo chí và video được giữ trong kho tham khảo cục bộ. Bản web dùng dữ liệu đã trích và hình học dựng bằng mã, không đóng gói các tệp tư liệu gốc.

Chạy `node --test scripts/harbors.test.mjs` để kiểm tra vị trí góc nhìn, mực triều ở hai đầu cầu, nhân vật, độ giảm sóng, tránh tàu neo và hành trình đi về. Kiểm tra tuyến lấy 1.501 mẫu tâm tàu trên lưới game. Chạy `npm run check` để kiểm tra toàn dự án, tài sản GLB và biên dịch bản web.
