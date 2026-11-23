# Kế hoạch cá nhân hoá nhân vật du khách

Ngày 23/11/2026. Thầy đã duyệt hướng làm; bước 1 đang chờ duyệt lại sau khi sửa.

## 1. Mục tiêu

Trước khi xuống tàu ở Cảng Vạn Gia, người chơi vào **Tủ đồ du khách** để chọn nhân vật **nam hoặc nữ**, rồi chọn **kiểu tóc, áo, quần hoặc váy, giày dép, ba lô** và màu cho từng món. Nhân vật đã chọn đi theo người chơi ở mọi cảnh 1:1 (Cảng Vạn Gia, khuôn viên trường, hải đăng) và được lưu lại cho lần sau.

## 2. Hiện trạng

| | Du khách hiện tại | Học sinh Phân hiệu Vĩnh Trung |
|---|---|---|
| Cách dựng | Meshy (AI), một khối liền | Blender + MPFB2 (MakeHuman, CC0), script `assets/characters/generate_students_mpfb.py` |
| Quần áo | Vẽ chung vào một texture, **không tách ra thay được** | Áo, quần/váy, giày, tóc là phần riêng, vật liệu `MAT_*`; ba lô là vật thể riêng |
| Nặng | 62 nghìn tam giác, 1,7 MB | 24 nghìn tam giác, 0,35 MB |
| Xương, hoạt ảnh | 24 khớp (Hips, LeftUpLeg…), Idle/Walk/Run | 18 khớp, Idle/Walk/Run/Sit/RaiseHand |

Vì vậy không thể tách đồ từ du khách Meshy hiện tại. Cần dựng lại du khách theo kiểu **bộ đồ lắp ghép**, như cách đã làm học sinh.

## 3. Cách làm: bộ nhân vật lắp ghép

### 3.1. Trong Blender

- **Hai thân người MPFB2** (nam, nữ, người lớn Châu Á, cao khoảng 1,70 m và 1,60 m) dùng **chung một bộ xương** 24 khớp, đặt tên khớp giống du khách hiện tại. Nhờ vậy code đi, chạy, bám chân trên bậc thang (`avatarMotion.js`) dùng lại được, và một bộ hoạt ảnh dùng cho cả hai giới.
- **Mỗi món đồ là một lưới riêng** gắn vào cùng bộ xương. Đề xuất ban đầu:

  | Loại | Nam | Nữ |
  |---|---|---|
  | Tóc | Ngắn gọn, vuốt dựng, đầu đinh, đội mũ lưỡi trai | Buộc đuôi ngựa, bob ngắn, dài xõa, búi, đội nón lá |
  | Áo | Áo phông, sơ mi cộc tay, áo khoác gió | Áo phông, sơ mi, áo chống nắng |
  | Quần/váy | Quần soóc, quần dài | Quần soóc, quần dài, váy |
  | Giày dép | Giày thể thao, dép quai hậu, dép tông | như nam |
  | Ba lô | Không mang, ba lô nhỏ, ba lô du lịch lớn, túi đeo chéo | như nam |
  | Phụ kiện | Kính (đã có), không kính | như nam |

- **Màu:** mỗi món có bảng 6 màu, chỉ đổi màu vật liệu, không cần thêm mô hình.
- **Không xuyên da:** phần thân bị áo, quần che sẽ được ẩn theo từng món, để da không lộ qua vải khi cử động. Kiểm tra bằng `blender-asset-qa` và các tư thế cử động.
- **Hoạt ảnh:** chuyển 3 clip Idle, Walk, Run hiện có sang bộ xương mới (skill `blender-animation`, `retarget.py`), thêm Vẫy tay, Chụp ảnh nếu thầy muốn.
- **Ngân sách:** cả nhân vật khi mặc đủ khoảng **15–20 nghìn tam giác**, tức nhẹ hơn khoảng 3 lần du khách hiện tại. Mỗi giới một file GLB chứa mọi món đồ, nén qua `models:compress`, dự kiến 1–1,5 MB.

### 3.2. Trên web

- Tải file GLB theo giới đã chọn, **chỉ bật các món đang mặc**, đổi màu vật liệu theo lựa chọn. Một nhân vật khoảng 6–8 lệnh vẽ.
- Lựa chọn lưu trong trình duyệt (`localStorage`), không cần tài khoản. Khi có chế độ nhiều người (`server/`), gửi kèm lựa chọn để người khác thấy đúng trang phục.
- `CharacterController` đổi từ tải `tourist.glb` sang dựng nhân vật theo lựa chọn. Cảnh hải đăng của thầy cũng dùng bộ điều khiển này, nên bản mới phải giữ nguyên tên khớp, tên clip và kích thước, để không phải sửa gì trong phần hải đăng.

### 3.3. Giao diện Tủ đồ du khách

- Mở ở lần vào đầu tiên, trước khi xuống tàu; sau đó mở lại bằng nút **Tủ đồ** trên thanh menu.
- Nhân vật xoay chậm ở giữa màn hình. Các thẻ chọn: **Nhân vật · Tóc · Áo · Quần/Váy · Giày dép · Ba lô**, mỗi thẻ có hình nhỏ cho từng kiểu và ô màu. Có nút **Ngẫu nhiên** và **Xong**.
- Dùng được trên điện thoại: thẻ chọn nằm dưới, nhân vật ở trên.
- (Tùy chọn, gắn bài học) Gợi ý trang phục hợp địa điểm: áo chống nắng và dép khi ra bãi biển, trang phục lịch sự khi vào Đền thờ Tướng quân Lê Bá Đức.

## 4. Các bước và duyệt

1. **Bộ khung:** dựng hai thân nam, nữ chung xương, chuyển hoạt ảnh, mặc một bộ đồ mặc định, thay du khách hiện tại. **Gửi thầy ảnh xem từ nhiều góc và đoạn đi, chạy để duyệt.**
2. **Tủ đồ:** dựng các món đồ ở mục 3.1, kiểm tra xuyên da. **Gửi thầy bảng ảnh tất cả món đồ.**
3. **Giao diện:** màn hình Tủ đồ, lưu lựa chọn, nhân vật trong cảnh đổi theo. Kiểm tra trên điện thoại.
4. **(Tùy chọn)** Dùng chung bộ đồ để sinh du khách ngẫu nhiên đi lại ở Cảng Vạn Gia, bãi biển.

Ước lượng: bước 1 khoảng một phiên; bước 2 một đến hai phiên; bước 3 một phiên.

## 5. Cần thầy quyết định

1. **Dựng lại du khách bằng MPFB2** (giống học sinh, tách đồ được, nhẹ hơn), hay giữ du khách Meshy hiện tại làm một lựa chọn "nhân vật mẫu" không thay đồ?
2. **Danh sách món đồ** ở mục 3.1 có hợp không, thầy muốn thêm hay bớt món nào (ví dụ nón lá, áo dài, mũ bảo hiểm)?
3. **Màu:** cho chọn màu tự do theo bảng 6 màu, hay chỉ các mẫu phối sẵn?
4. Có làm **gợi ý trang phục theo địa điểm** (mục 3.3) không?

## 6. Tiến độ

- **23/11/2026, bước 1 (chờ thầy duyệt):** script `assets/characters/generate_tourist_avatars.py` dựng du khách nam (1,70 m) và nữ (1,60 m) bằng MPFB2, dùng lại các hàm của script học sinh.
  - Mỗi món là một lưới riêng trong cùng file GLB: `Body`, `Body_Feet` (da bàn chân, web ẩn khi đi giày kín), `Hair_*`, `Top_*`, `Bottom_*`, `Shoes_*`, `Bag_*`. Vật liệu `MAT_Top`, `MAT_Bottom`, `MAT_Shoe`, `MAT_Hair`, `MAT_Bag`… để đổi màu.
  - Bộ đồ mặc định: nam áo phông xanh, quần soóc kaki, tóc ngắn; nữ áo phông trắng, quần dài, tóc buộc đuôi ngựa; cả hai giày thể thao, ba lô.
  - Áo phông dựng theo lát cắt ngang của thân, rủ thẳng từ ngực xuống, nên không lộ hình cơ thể; quai ba lô bám theo mặt áo.
  - Bộ xương 20 khớp, tên khớp trùng du khách cũ (Hips, LeftUpLeg, LeftToeBase, Head…), 3 clip Idle, Walk, Run. Cảnh hải đăng và code bám chân dùng nguyên, không sửa.
  - Nhẹ hơn du khách Meshy cũ: nam 21 nghìn tam giác, 0,28 MB; nữ 24 nghìn tam giác, 0,31 MB (cũ 62 nghìn, 1,7 MB).
  - Web: chọn nhân vật lưu trong trình duyệt (`avatarGender`), thêm `?avatar=nu` để xem nhân vật nữ khi chưa có Tủ đồ. Bản Meshy cũ vẫn giữ ở `assets/web-models/tourist_salomon_glasses.glb`.
  - Còn thô, sẽ làm ở bước 2: vai áo hơi vuông, tóc còn đơn giản (dạng mũ ôm đầu), chưa có kính.

- **23/11/2026, sửa bước 1 theo mẫu thầy chọn** (danh sách 20 nhân vật miễn phí; mẫu tham khảo: Nathan #11 cho nam, Casual Girl #05 cho nữ). Không dùng file của các mẫu đó vì giấy phép không cho phân phối lại, khối liền không tách đồ được và quá nặng.
  - Thay áo, quần, giày, tóc tự dựng bằng **đồ MakeHuman CC0** do MPFB2 tự khớp theo dáng người: nam áo phông xanh, quần jeans, tóc ngắn `short02`; nữ áo phông trắng, quần jeans, tóc đuôi ngựa `ponytail01`; cả hai giày thể thao trắng/hồng `shoes05`. Hết vai áo vuông và tóc dạng mũ.
  - Ảnh áo đổi sang ảnh xám, xoá logo MakeHuman in trên áo, nhân với màu `MAT_Top` để Tủ đồ đổi màu. Sửa lỗi màu nhuộm bị mất khi xuất glTF (tóc, da, áo giờ đúng màu trên web).
  - Da bị che: `Body_Feet` ẩn khi đi giày kín, `Body_Legs` (da cẳng chân) ẩn khi mặc quần dài; da đùi trên gấu quần soóc bỏ hẳn. Quai ba lô chếch từ nách lên vai như ba lô thật.
  - Nặng hơn bản trước nhưng vẫn nhẹ hơn du khách Meshy cũ: nam 30 nghìn tam giác, 0,48 MB; nữ 29 nghìn tam giác, 0,55 MB (Meshy cũ 62 nghìn, 1,7 MB).
  - Thêm **bác ngư dân ngồi câu** (`assets/characters/generate_fisherman_npc.py`, `port_ngu_dan_cau_ca.glb`, 28 nghìn tam giác, 0,45 MB): thân MPFB2, đồ lao động và giày MakeHuman, nón lá, ghế nhựa đỏ, cần câu, dây và phao; clip `Idle` 4 giây có giật cần. Đặt ở đầu Đông cầu cá khu neo đậu (x = −476, z = 73,6), ngoài dãy thuyền đậu. Mẫu Sketchfab #08 không tải được vì cần tài khoản Epic Games.

