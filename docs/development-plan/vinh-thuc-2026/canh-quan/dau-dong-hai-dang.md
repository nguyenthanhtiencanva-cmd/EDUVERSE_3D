# Bãi Đầu Đông và Hải đăng Vĩnh Thực

Hai cảnh nằm trong chế độ khám phá toàn đảo. Các hình dưới đây là ảnh chụp trong game. Ảnh báo chí và phim gốc chỉ dùng để đối chiếu ở kho tư liệu cục bộ.

| [Flycam Đầu Đông](flycam-dau-dong.jpg) | [Tháp đèn lúc hoàng hôn](flycam-hai-dang.jpg) |
| --- | --- |
| ![Đường bờ, kè và hai thuyền trên cát](flycam-dau-dong.jpg) | ![Tháp, nhà trạm và cầu thang lên sân](flycam-hai-dang.jpg) |
| [Đi bộ trên bãi](bo-cat-dau-dong.jpg) | [Nhìn từ chân cầu thang](san-hai-dang.jpg) |

## Góc quan sát

Thêm `?cang=vangia&den=dao&diem=flycam-dau-dong&tiet=quang` vào địa chỉ bản chơi. Thay giá trị `diem` để chọn góc khác. Có thể nối thêm `&buoi=hoanghon` hoặc `&buoi=dem`.

| Giá trị `diem` | Vị trí |
| --- | --- |
| `flycam-dau-dong` | Từ phía kè nhìn dọc bãi về phía hàng phi lao |
| `bo-cat-dau-dong` | Hai thuyền gỗ kéo lên cát |
| `ghenh-da` | Đứng gần cuối kè nhìn ra dải đá ngập triều |
| `flycam-hai-dang` | Máy quay đi vòng trước tháp và nâng dần để nhìn mái trạm |
| `san-hai-dang` | Đường lên sân từ chân cầu thang |

Khi đi bộ gần địa điểm, nhấn **P** để ngắm cảnh, **F** để chuyển giữa mặt đất và flycam. Nhấn **Esc** hoặc **Hiện điều khiển** để tiếp tục chơi tại vị trí đang đứng. Trên màn hình cảm ứng dùng nút **Flycam** hoặc **Mặt đất**.

## Đối chiếu tư liệu

- **Đầu Đông.** Dải đá, kè và hàng cây dựa trên [ảnh Đại biểu Nhân dân](https://daibieunhandan.vn/dao-vinh-thuc-vien-ngoc-tho-noi-dia-dau-dong-bac-10428695.html) cùng đoạn 61,35–65,60 giây của [phim Công dân và Khuyến học](https://congdankhuyenhoc.vn/kham-pha-dao-vinh-thuc-hoang-so-nhung-an-chua-nhieu-dieu-thu-vi-179260905112222202.htm). [Ảnh trên Wikimedia Commons](https://commons.wikimedia.org/wiki/File:VinhThucDauDong.jpg) và [ảnh du lịch Quảng Ninh](https://dulichso.quangninh.gov.vn/article/kham-pha-dao-vinh-thuc-day-nang-va-gio-o-quang-ninh-14e) cho thấy nền cát thoải, đá lẫn cát và thuyền nhỏ khi nước rút.
- **Hải đăng.** Mặt đứng theo ảnh Đại biểu Nhân dân. Đối chiếu [ảnh cầu thang, cụm nhà và phim Công dân và Khuyến học](https://congdankhuyenhoc.vn/print/hai-dang-vinh-thuc-mat-than-cua-bien-dong-bac-179260815143455238.htm) ở đoạn 71,50–75,65 giây. Vị trí nhà trạm tính từ tháp theo tỷ lệ ngang giữa mép mái và đường kính vành đế tròn. Mái có ba cửa nhỏ, viền trắng và sân thượng phẳng. Nhịp đèn trắng mô phỏng ba chớp mỗi 10 giây.
- **Giới hạn.** Ảnh và các đoạn phim có chuyển cảnh, thiếu thông số ống kính và điểm khống chế. Mô hình dùng đường bờ và lưới cao độ của dự án, có chỉnh cục bộ để đi bộ được. Độ rộng bãi, chiều cao kè, vị trí cây, thuyền và nhà phụ là ước lượng. Đảo thu nhỏ có 16 bậc từ đường tới sân, trong khi chú thích ảnh thực địa ghi 150 bậc. Chỉ dựng ngoại thất nhà trạm trong chế độ toàn đảo. Không sử dụng các kích thước và ánh đèn mô phỏng để đo đạc hoặc dẫn đường.

## Tái lập

Từ thư mục `EDUVERSE_3D/client` chạy `../.capture/venv/bin/python scripts/measure-east-coast.py` với NumPy, Pillow, imageio-ffmpeg và hai thư mục tư liệu `Anh Dau Dong`, `Anh Hai Dang Vinh Thuc` cạnh `EDUVERSE_3D`. Mỗi thư mục có bảng `Nguon-tu-lieu.csv` để tra nguồn theo mã SHA-256.

- Công cụ lấy 11 lát cắt ngang trên ảnh và từng khung hình bãi tại các chỉ số 0, 27, 54, 81, 108 của đoạn trích 30 hình/giây. Sau khi loại xu hướng phối cảnh tuyến tính của từng ảnh, trung vị của các tỷ lệ điều khiển bề rộng cát dọc bờ. Đường nước trung bình bám lớp khoảng cách bờ. Triều, sóng và người bơi dùng cùng nền đáy.
- Với tháp, lấy mẫu màu mái tại các khung 0, 60, 120, 180, 216 của đoạn trích 60 hình/giây. Mốc mép mái và đế tháp được đánh dấu thủ công trên ba ảnh quy về chiều ngang 820 pixel. Dữ liệu lưu tại `src/education/east-coast-observations.json`. Số đo này chỉ phản ánh tỷ lệ biểu kiến.
- `scripts/roam-lighthouse.py` tái tạo tháp trong Blender. Tệp GLB nén Draco sử dụng màu đỉnh theo từng mặt và hai vật liệu, tổng cộng 9.100 tam giác. Nhà trạm và kè được tạo riêng bằng Three.js. Các cụm cây và đá dùng chung hình học.
- `node --test scripts/east-coast.test.mjs` kiểm tra địa hình, va chạm, đường đi, góc nhìn, vật liệu và nhịp đèn. `npm run check` chạy toàn bộ kiểm thử, kiểm tra GLB và dựng bản web.
