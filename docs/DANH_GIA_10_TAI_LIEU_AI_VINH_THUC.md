# Áp dụng 10 tài liệu AI vào Du lịch Vĩnh Thực số

Đánh giá ngày 14/12/2026 trên bản làm việc EDUVERSE_3D, nhánh `main`, nền Git `914e166`, bao gồm thay đổi cục bộ ở Phân hiệu Vĩnh Trung. Nguồn là 10 tệp Markdown trong thư mục **AI FILE MD**. Các lệnh, vai trò và kế hoạch trong tài liệu được xem như đề xuất.

**Ưu tiên chuyến tham quan Cảng Vạn Gia.** Khách có thể đến đúng khu vực nhưng vẫn chưa tìm thấy người để trò chuyện. Khắc phục cách ghi nhận tiến độ và chỉ đường trước khi thêm mô hình. Giữ website React Three Fiber, các cảnh 3D hiện có và 7 địa danh toàn đảo.

## 1. Bằng chứng từ Cảng Vạn Gia

### Đến một nơi và mở nội dung đang dùng chung trạng thái

Khi người chơi vào vùng cách tâm điểm dừng dưới 8 m, ứng dụng thêm mã điểm vào `vanGiaVisited`. Khi mở bảng hoặc hội thoại, ứng dụng cũng cập nhật danh sách này. Thẻ tham quan dùng danh sách để đếm “Đã đến”, còn nút tương tác dùng nó để hiện “Đã xem”.

Trong mô phỏng bằng Node, tôi đặt vị trí lần lượt tại từng tâm điểm rồi đến gần bảng hoặc nhân vật, không kích hoạt tương tác. Cả 7 trường hợp đều hiện “Đã xem” khi tới gần đối tượng. Đi qua cả 7 tâm cũng đủ để bộ đếm “Đã đến” đạt 7/7. **Giữ cách đếm lượt đến. Tách riêng việc đã mở nội dung.**

| Điểm dừng trong cảnh cảng | Từ tâm đến đối tượng | Tầm bấm E | Bấm E ngay tại tâm | Hai vùng giao nhau |
|---|---:|---:|:---:|:---:|
| Bến phao ca nô | 8,06 m | 4,5 m | Không | Có |
| Nhà ga hành khách | 14,04 m | 4,5 m | Không | Không |
| Trạm kiểm soát | 4,00 m | 5 m | Có | Có |
| Bến phà | 13,15 m | 4,5 m | Không | Không |
| Bến tổng hợp | 7,21 m | 5 m | Không | Có |
| Kho hàng | 6,00 m | 4,5 m | Không | Có |
| Khu neo đậu tàu cá | 44,22 m | 5 m | Không | Không |

Khoảng cách tính trên mặt phẳng XZ trong mô hình, chưa tính vật cản hoặc lối đi. Ở 3 điểm, ngay cả hai vùng kích hoạt cũng tách rời. Tại khu neo đậu, giữa hai mép vùng còn khoảng 31,22 m. Sự tách biệt có thể phù hợp với bố trí thực tế. Tránh di chuyển ngư dân hoặc mở rộng bán kính hội thoại lên cả chục mét chỉ để làm hai tâm trùng nhau.

**Thay đổi đề xuất**

1. Giữ danh sách `vanGiaVisited` theo mã điểm dừng. Thêm danh sách nội dung đã mở theo mã tương tác. Chỉ đánh dấu khi người chơi mở bảng hoặc hội thoại thành công bằng phím E hay chạm. Không suy ngược lịch sử đã đọc từ dữ liệu đến nơi cũ.
2. Tại điểm đã đến, cho phép chọn “Tìm người hướng dẫn” hoặc “Tìm bảng thông tin”. Hiện hướng và khoảng cách đến đúng đối tượng. Nếu hiển thị số mét theo đường thẳng, ghi rõ đó là khoảng cách ước tính. Để người chơi tự chọn đi tiếp.
3. Dùng chung trạng thái đã mở cho nút tương tác và dấu trên đầu đối tượng. Kiểm tra bốn tình huống gồm chỉ đi ngang, mở qua bàn phím, mở bằng chạm và trở lại sau khi tải lại trang.
4. Gắn nhãn ngắn “Mô phỏng theo quy hoạch 2030” trong cảnh cảng. Phần mô tả trên bản đồ đã nhắc đến quy hoạch. Hãy duy trì thông tin này khi khách chuyển sang đi bộ và phân biệt hạng mục minh họa với thông tin đã đối chiếu.

Mã đối chiếu gồm [dữ liệu 7 điểm](../client/src/education/van-gia-stops.json), [vùng ghi nhận đã đến](../client/src/world/vangia/layout.js), [tọa độ tương tác](../client/src/player/interactions.js), [trạng thái](../client/src/store/useStore.js), [thẻ tham quan](../client/src/ui/VanGiaTourCard.jsx), [nút và hội thoại](../client/src/ui/InteractionHUD.jsx) và [dấu trên đối tượng](../client/src/world/InteractionMarkers.jsx).

## 2. Nên lấy gì từ từng tài liệu

| Tệp trong thư mục AI FILE MD | Ưu tiên | Áp dụng cụ thể |
|---|---|---|
| `EDUVERSE_AI_GAME_FACTORY.md` | Ngay | Thêm ca kiểm thử “đã đến nhưng chưa mở” vào nhóm gameplay. Kiểm tra đường đi, mép bến và quay lại cảnh. Lưu tọa độ, thao tác và kết quả để tái hiện lỗi. Chưa cần điều phối nhiều agent. |
| `UI_UX_PRO_MAX_SKILL_RESEARCH.md` | Ngay | Kiểm tra thẻ hướng dẫn, nút E, cần di chuyển và nút nhảy trên màn hình hẹp. Cho hộp thoại dài cuộn được, kiểm tra đóng bằng bàn phím và trả tiêu điểm. Giữ phong cách giao diện hiện tại. |
| `3DLabTools_Claude_Code_EDUVERSE_Integration.md` | Ngay | Bổ sung bảng kê có thể đọc bằng chương trình cho tre, chuối và xe đẩy. Đối chiếu mã băm trước khi tải hay tạo mới. Tận dụng script Blender và nén GLB đang có. |
| `BlenderGIS_Nghien_cuu_va_tich_hop_EDUVERSE_3D.md` | Ngay ở bước kiểm tra dữ liệu | Lưu gốc, trục, hệ số tỷ lệ, mốc cao độ và độ tin cậy. Kiểm tra 5 điểm đối chiếu ở cảng. Chỉ thử tiện ích BlenderGIS riêng khi có lớp dữ liệu cụ thể cần nhập. |
| `img2threejs_EDUVERSE_AI_3D_Studio.md` | Thử nhỏ | Tạo một mẫu biển chỉ đường có thể thay chữ và mũi tên, dùng tại nhà ga hoặc bến phà. Đối chiếu với ảnh đã duyệt. So sánh với hàm dựng biển hiện có trước khi thêm công cụ. |
| `HOAI_THANH_90_AI_MUSIC_FACTORY.md` | Thử nhỏ | Mượn quy trình duyệt lời, kiểm tra tiếng Việt, cân âm, phụ đề. Thử một lời chào ở bến ca nô có nút phát, dừng và bản chữ. Không cần hệ thống ca sĩ ảo. |
| `AI_REPO_INTELLIGENCE.md` | Dùng khi chọn công cụ | Ghi ngắn gọn nguồn, phiên bản, mục đích, giấy phép cần đối chiếu, kết quả thử và cách gỡ. Chỉ đánh giá các kho giải quyết được nhu cầu thực tế. |
| `Terrain3D_EDUVERSE_Open_World_Research.md` | Để sau | Tái sử dụng ý tưởng phân vùng và giảm chi tiết vật thể ở xa nếu đo được nghẽn đồ họa. Giữ nhánh Godot/Terrain3D cho trường hợp cần ứng dụng máy tính độc lập. |
| `EduLab_AI_V1_Claude_Code.md` | Ngoài ứng dụng | Có thể thử buổi học với 3–5 máy cùng mở website qua Wi-Fi, theo dõi thời gian tải và phục hồi mạng. Giữ đăng nhập Windows, điểm danh và quản trị lớp ở hệ thống riêng. |
| `CrossDesk_Nghien_cuu_va_trien_khai.md` | Ngoài ứng dụng | Chỉ liên quan đến hỗ trợ máy trình diễn từ xa nếu có nhu cầu. Website du lịch không cần quyền điều khiển máy. |

## 3. Những gì có thể tái sử dụng ngay

### Mô hình, chi phí và dữ liệu nguồn

- Đã có [quy trình 3DLabTools](THIRD_PARTY_ASSETS.md), [script xử lý](../assets/props/build_3dlabtools_pilot.py), [nén mô hình](../client/scripts/compress-models.mjs) và [bố trí vật thể trong cảng](../client/src/world/vangia/VanGiaProps.jsx). Ba tệp gốc tổng cộng 20,42 MiB. Ba bản web tổng cộng 0,61 MiB, giảm khoảng 97% về dung lượng tệp. Đây không phải số đo tốc độ khung hình.
- Trong 5 GLB ở thư mục ngoài `3dlabtools.com/` và 3 GLB nguồn của dự án có 7 nội dung khác nhau. Tệp kết thúc bằng `20261202T225229266.glb` trùng SHA-256 với `young_bamboo_plant.glb` (tiền tố `fac49a1e8185`). Bốn tệp ngoài còn lại cần nhận diện nguồn và đối chiếu quyền sử dụng trước khi chọn. Giữ nguyên bản gốc.
- Mỗi dòng bảng kê nên nối tệp gốc, nguồn, thông tin quyền sử dụng, mã SHA-256 đầy đủ, số tam giác, bản web, cảnh sử dụng và kết quả kiểm tra. Cùng nội dung có thể có nhiều tên tệp. Kiểm tra trùng trước khi dùng Meshy.
- [Script Meshy](../client/scripts/meshy-api.mjs) đã có lệnh xem trạng thái. Nên lưu mã tác vụ sau mỗi bước, đặt thời hạn chờ và cho phép tiếp tục từ mã cũ khi gián đoạn. Kiểm tra tệp đầu ra ở thư mục tạm trước khi thay bản dùng cho web.
- [Script dựng cảng](../assets/landmarks/cang_van_gia/build_cang_van_gia.py) đã có chữ trên biển, cột đèn, thuyền cá và phao. Thử một biển chỉ đường giúp tìm đúng người hướng dẫn sẽ có giá trị hơn dựng lại cả bộ mẫu trong đề xuất img2threejs.

### Hai tỷ lệ bản đồ cần giữ riêng

[Sa bàn đảo](../client/src/world/geo.js) dùng 100 m cho mỗi đơn vị ngang, mặc định phóng đại chiều đứng 3 lần. [Cảnh cảng](../client/src/world/vangia/layout.js) dùng mét, đổi dấu trục Bắc và hạ mô hình 3,5 m để mặt bến ở y = 0. Gốc Blender và ghim cảng trong [danh sách địa danh](../client/src/education/island-places.json) khác nhau khoảng 0,43 m theo công thức hiện tại. Đây là chênh lệch giữa hai giá trị lưu, chưa phản ánh sai số thực địa.

Tài liệu BlenderGIS nêu múi 49N như một ứng viên. Cảng ở 107,94538°Đ, thuộc phạm vi [UTM 48N, EPSG:32648](https://epsg.io/32648). Hải đăng ở 108,00246°Đ, thuộc [UTM 49N, EPSG:32649](https://epsg.io/32649). Nếu thử GIS tại cảng, đối chiếu 48N trước. Với toàn đảo, giữ tọa độ địa lý nguồn và chuyển thống nhất về một hệ cục bộ đã kiểm tra. Không ghép trực tiếp tọa độ easting từ hai múi. Mã hiện tại dùng phép quy đổi cục bộ và không có dấu hiệu đang gán nhầm mã EPSG.

Chọn 5 điểm đã có tọa độ từ [hồ sơ cảng](cang-van-gia/NGHIEN_CUU_CANG_VAN_GIA.md), gồm mốc bến khách, hai đầu mép bãi hàng hóa, lối vào bãi và nhà mái dài phía Đông. Kiểm tra dấu trục và tỷ lệ qua các bước chuyển đổi. Ghi riêng độ tin cậy của nguồn ảnh, phần mô phỏng quy hoạch và sai số tính toán. Không dùng dữ liệu cao độ nền để quyết định chiều cao bậc thềm hay cầu dẫn.

### Trải nghiệm trên điện thoại và nội dung giáo dục

- 7 tương tác ở cảng đang dùng cùng ảnh toàn đảo. Chọn trước hai hình đúng ngữ cảnh cho bến ca nô và nhà ga. Hình chụp lại cảnh 3D cần được ghi là minh họa. Kiểm tra ảnh và chữ không che nút đóng ở màn hình thấp.
- Cả 19 mục trong [danh sách tương tác](../client/src/player/interactions.js) đều để `audioUrl` trống. Có thể thử một tệp tiếng Việt đã duyệt tại bến ca nô. Khách chủ động phát, âm thanh dừng khi đóng hoặc đổi cảnh, phần chữ vẫn đọc được nếu tệp lỗi.
- [Danh sách tải trước](../client/src/world/models.js) của cảng có 11 GLB, tổng 4,70 MiB trên đĩa. [Bộ đo hiện có](../client/src/world/PerfProbe.jsx) hiển thị FPS, lệnh vẽ và số tam giác. Đo thêm thời gian từ lúc vào cảng đến lúc điều khiển được, thời gian mỗi khung hình ở phân vị 95 và lượng tải thực tế. Chỉ thử chia nhỏ cảnh nếu phép đo chỉ ra nút thắt.

## 4. Cách nghiệm thu lần thử đầu

| Lượt kiểm tra | Kết quả mong đợi |
|---|---|
| Đi từ phao ca nô tới nhà ga rồi quay lại | Đến nơi làm tăng số điểm đã đến đúng một lần. Chỉ mở nội dung mới tạo nhãn “Đã xem”. Chỉ dẫn tới đúng bảng và nhân vật. |
| Tới khu neo đậu | Có thể tìm được ngư dân từ vùng dừng, kể cả sau khi đã được tính là tới điểm cuối. |
| Mở thông tin trên màn hình rộng 360, 768, 1024 và 1440 px | Đọc và đóng được toàn bộ nội dung. Thử thêm điện thoại xoay ngang, phím E, thao tác chạm và bàn phím. |
| Quay lại đảo rồi vào cảng, tải lại trang và thử với dữ liệu cũ | Hai loại tiến độ độc lập, không tự đánh dấu đã mở các mục cũ. Không mất tiến độ đã đến. |
| Chạy cùng tuyến 3 lần trước và sau | Giữ nguyên thiết bị, góc máy, độ phân giải và mức chất lượng. Ghi riêng lượt tải mới và lượt đã có bộ nhớ đệm. |

**Phạm vi đã kiểm tra.** Chạy `node --test scripts/*.test.mjs` tại `client/` đạt 38/38. Thử bổ sung trong bộ nhớ bằng Node, dùng dữ liệu điểm dừng, hàm tìm tương tác và trạng thái thật của dự án. Khi kết xuất hai thành phần React thành văn bản, dùng trạng thái hiện thời cho ảnh chụp trạng thái phía máy chủ. Mô phỏng đặt tọa độ trực tiếp, chưa đi qua lưới va chạm hoặc kiểm thử trên điện thoại. Chưa cài các công cụ được đề xuất, chưa xác minh lại từng giấy phép, chưa đo FPS mới và chưa gọi dịch vụ tạo mô hình.
