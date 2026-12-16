# Sáu nhân vật tại Cảng Vạn Gia

Ngày 14/12/2026 · Blender 5.3 · React Three Fiber

![Bác ngư dân ngồi câu cá trên trang xem nhân vật](cau-ca.png)

[Xem video 34 giây](van-gia.webm) · [Toàn cảnh giật cần](giat-can.png) · [Tại cầu cá](cau-ca-tai-ben.png) · [Hội thoại trên điện thoại mô phỏng](hoi-thoai-ngu-dan.png)

## Xem và thử

Mở **Các điểm → Xem nhân vật 3D** trong cảnh cảng hoặc thêm `?nhanvat=vangia` vào địa chỉ ứng dụng. Trang mở ở vai bác ngư dân. Kéo để xoay, cuộn hoặc chụm hai ngón để đổi khoảng cách. Chọn **Toàn cảnh** rồi **Giật cần** để thấy phao nhấp chìm, ngọn cần cong và dây căng. Sàn và mặt nước thu nhỏ ở góc này giúp quan sát riêng chuyển động.

**Ra cầu cá** đưa người chơi tới cạnh ghế, ở góc nhìn thứ nhất. Bác quay đầu khi khách tới gần, tiếp tục câu sau vài giây và thỉnh thoảng giật cần. Nhấn **E** hoặc chạm **Trò chuyện với ngư dân** trong bán kính 5 m. Hệ thống ghi nhận đã đến khu neo đậu khi khách ở cạnh bác, dù tâm chặng cách đó 44 m. Chỉ khi mở hội thoại mới ghi nhận đã xem.

**Vào cảng** đưa khách xuống phao ca nô như trước. Tại bến ca nô và bến phà, nhân viên quay về phía khách và chào một lần. Ra xa hơn 7,5 m rồi quay lại trong vòng 6 m để thấy động tác lần nữa. Nhấn **E** hoặc chạm nút tương tác trong phạm vi 4,5 m để trò chuyện. Ba cuộc trò chuyện còn lại có thể mở ngay khi gặp nhân vật trên bến.

## Trò chuyện với người trên bến

Ở trang xem 3D, chọn **Bán nước**, **Du khách** hoặc **Cầu cá** rồi bấm **Gặp tại cảng**. Cũng có thể tự đi đến gần dấu hình thoi xanh ngọc. Bấm **E** hoặc chạm nút **Trò chuyện**. Chọn một trong hai lời đáp để xem hành động hoặc nghe chuyện qua lời thoại trên màn hình. Đóng bằng **Tạm biệt**, **E**, **Esc** hoặc chạm bên ngoài.

| Nhân vật | Nơi gặp | Lời đáp có động tác | Chủ đề còn lại |
|---|---|---|---|
| [Chị bán nước](tro-chuyen-ban-nuoc.png) | Ki-ốt cạnh quảng trường, trong 3 m | Chị đưa trái dừa ra khi khách hỏi xin một trái | Đường ra nhà ga |
| [Du khách](tro-chuyen-du-khach.png) | Dọc cầu dẫn đến quảng trường, trong 3,25 m | Du khách giơ máy lên mắt khi được nhờ chụp | Góc nhìn từ quảng trường ra bến phao |
| [Ngư dân mang phao](tro-chuyen-mang-phao.png) | Đi dọc cầu cá, trong 3,25 m | Chú nâng phao cho khách xem các dải trắng | Thuyền cập bến và nơi bán cá |

[Xem video ba cuộc trò chuyện](hoi-thoai.webm) · [Giao diện dọc](tro-chuyen-doc.png)

Hai nhân vật đi bộ dừng chờ khoảng 7 giây khi khách tới gần. Khi bắt đầu đối thoại, người nói quay về phía khách và đứng tại chỗ cho tới khi kết thúc. Góc nhìn chừa chỗ cho cả gương mặt lẫn đạo cụ. Lời chào và lựa chọn đầu dùng chuyển động của từng vai. Khi kể chuyện, nhân vật hạ tay và gật nhẹ. Sau khi đóng, người đi bộ tiếp tục lộ trình, chị bán nước ở lại quầy. Có thể hỏi lại mà không phải đi hết tuyến.

Ba cuộc trò chuyện là nội dung tự chọn, giữ nguyên đích đã chọn và số chặng đã xem. Đến đúng khu vực của một chặng vẫn ghi nhận **Đã đến** như trước. Lời thoại dùng chữ, chưa có thu âm hay khẩu hình. Các động tác chụp ảnh và mời dừa chỉ diễn ra trong mô phỏng.

[Lời thoại](../../../client/src/world/vangia/conversations.js) · [Bảng chọn lời đáp](../../../client/src/ui/PortConversation.jsx) · [Điều khiển nhân vật](../../../client/src/world/vangia/VanGiaLife.jsx)

Đã thử trong Chrome ở hai góc nhìn, trên máy tính và màn hình cảm ứng mô phỏng. Các tình huống gồm gặp nhân vật đang di chuyển giữa tuyến, đổi câu liên tục, chờ qua thời gian mời, mở lại sau khi tạm biệt, đi ra ngoài phạm vi và trở về góc nhìn ban đầu.

## Bốn vai mới

Dùng lại hình thể, khung xương và ảnh màu 1024 × 1024 từ các tác vụ [Meshy đã hoàn thành](../../../assets/characters/port_people/state.json). Hai ngư dân chung hình thể gốc, người đi trên bến mặc thêm áo vàng và mang phao. [Thúng cá](../../../assets/props/vg_basket.glb) là bản đã tối ưu của mẫu Meshy `thung_tre_ca` trong `co_skill_2`. Các động tác, trang bị và cách đặt nhân vật do dự án dựng để minh họa. Không phát sinh tác vụ Meshy mới.

| Vai và nguồn | Động tác trong cảng | Chiều cao chờ | Tam giác | Vật liệu | GLB web |
|---|---|---:|---:|---:|---:|
| Bác ngồi câu · `ngu_dan` | `Idle` 6 giây, `Listen` 4 giây, `Jig` 4 giây | 1,30 m | 12.982 | 3 | 555.860 byte |
| Người mang phao · `ngu_dan` | `Walk` dọc cầu cá, `Carry` nâng phao ở hai đầu rồi `Idle` | 1,65 m | 11.938 | 2 | 364.944 byte |
| Du khách · `khach_du_lich` | `Walk` qua cầu dẫn, `Photo` nâng máy lên mắt rồi `Idle` | 1,60 m | 10.812 | 2 | 413.036 byte |
| Chị bán nước · `ban_hang` | `Idle` trước quầy, `Offer` đưa dừa về phía khách | 1,56 m | 10.516 | 2 | 396.332 byte |

[Bộ dữ liệu dùng chung](../../../client/src/world/vangia/people.js) xác định tuyến đường và hành động cho cả [cảnh cảng](../../../client/src/world/vangia/VanGiaLife.jsx) và [trang xem](../../../client/src/ui/GuideViewer.jsx). Ở chất lượng Thấp, chỉ cập nhật khung xương người trong phạm vi 65 m quanh người chơi. Chân người đi bộ dò độ cao trên lưới bến.

Khung xương của bác ngồi câu có 28 khớp. Mặt ghế cao khoảng 35 cm. Cán cần dài tới ngọn 2,92 m tính từ điểm nắm. Các khớp `Rod`, `Tip` và `Float` điều khiển độ cong, hai đầu dây và độ chìm của phao. Cả ba vai còn lại có 25 khớp mỗi người. Đạo cụ dùng màu đỉnh. Bản web đã nén Meshopt và WebP.

| Vai | Tệp chỉnh sửa | GLB nguồn | GLB nén | Kiểm tra Blender |
|---|---|---|---|---|
| Ngồi câu | [Blender](../../../assets/characters/port_people/port_life_angler.blend) | [GLB](../../../assets/web-models/port_life_angler.glb) | [GLB web](../../../client/src/assets/models/port_life_angler.glb) | [Số liệu](angler.json) · [Các góc](angler_random.png) · [Lưới](angler_wire.png) |
| Mang phao | [Blender](../../../assets/characters/port_people/port_life_dock.blend) | [GLB](../../../assets/web-models/port_life_dock.glb) | [GLB web](../../../client/src/assets/models/port_life_dock.glb) | [Số liệu](dock.json) · [Các góc](dock_random.png) · [Lưới](dock_wire.png) |
| Du khách | [Blender](../../../assets/characters/port_people/port_life_guest.blend) | [GLB](../../../assets/web-models/port_life_guest.glb) | [GLB web](../../../client/src/assets/models/port_life_guest.glb) | [Số liệu](guest.json) · [Các góc](guest_random.png) · [Lưới](guest_wire.png) |
| Bán nước | [Blender](../../../assets/characters/port_people/port_life_vendor.blend) | [GLB](../../../assets/web-models/port_life_vendor.glb) | [GLB web](../../../client/src/assets/models/port_life_vendor.glb) | [Số liệu](vendor.json) · [Các góc](vendor_random.png) · [Lưới](vendor_wire.png) |

### Dựng lại bốn vai

Chạy từ thư mục gốc EDUVERSE_3D. [Script dựng](../../../assets/characters/build_vangia_life.py) dùng chung các hàm xử lý khung xương và lưới với hai hướng dẫn viên. Dùng `--roles angler` để chỉ dựng bác ngồi câu. Thêm `--inspect` để xem thử mà không ghi GLB và Blender. Các lệnh xuất lại vào đường dẫn ban đầu sẽ thay bản đã chỉnh tay, có thể đặt thư mục khác bằng `--output` và `--blend-dir`.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 \
  -P assets/characters/build_vangia_life.py -- --review \
  --qa assets/characters/reviews/van-gia-life --blend-dir assets/characters/port_people
cp assets/characters/reviews/van-gia-life/*_portrait.webp client/public/images/van-gia/
cd client
npm run models:compress -- port_life_
npm run check
```

Đã mở lại bốn tệp Blender và GLB nguồn, kiểm tra ảnh nhúng, khớp, clip và lưới. Các vòng chờ và đi bộ khép kín, không có bước nhảy hoặc thay đổi tốc độ đột ngột tại điểm nối. Kiểm tra lưới không có lỗi. Cảnh báo điểm thấp nhất ở −3,577 m là phần chìm của phao dưới cao độ nước −3,5 m. Ghế, dép và thúng tiếp đất trên mặt bến. Bộ nén trên macOS báo nạp hai bản libvips, các mô hình đã xuất và hiển thị thành công.

Bản đóng gói đạt **54/54** [kiểm thử](../../../client/scripts/van-gia.test.mjs), gồm chuyển động sau nén, điểm nắm, hai đầu dây và mặt đường. Đã thử các nút xem, thao tác chạm, hai cách vào cảng và lưu tiến độ trên Chrome từ 320 × 568 tới 1280 × 800 ở chất lượng Cao và Thấp. Chưa thử trên điện thoại thật.

## Hai nhân vật hướng dẫn

![Hai mô hình sau khi xuất GLB và nhập lại vào Blender](hai-nhan-vat.png)

[Xem tại bến phà](ben-pha.png) · [Xem hộp thoại trên màn hình dọc](hoi-thoai.png)

### Tạo hình

Hai vai trước đây cùng dùng một mô hình. Bản mới sử dụng hai nguồn hình thể và khung xương đã có từ [quy trình Meshy của dự án](../../../client/scripts/generate-port-people-meshy.mjs). Tác vụ gốc đã hoàn thành trong [hồ sơ nhân vật](../../../assets/characters/port_people/state.json). Lần dựng này chạy trên máy, không tạo tác vụ Meshy mới.

| Vai | Nguồn Meshy | Tạo hình bổ sung | Thân + trang bị | GLB web |
|---|---|---|---:|---:|
| Nhân viên bến ca nô | `nhan_vien_ben` | Giữ áo phao cam, thêm bộ đàm, thẻ tên, huy hiệu cánh buồm trên mũ. Chào tay phải. | 10.240 + 744 tam giác | 351.392 byte |
| Chị điều hành bến phà | `ban_hang` | Dựng áo xanh, đai phản quang, túi, giày, viền mũ, huy hiệu, thẻ tên và bộ đàm. Chào tay trái. | 10.200 + 2.696 tam giác | 420.996 byte |

Mỗi nhân vật có hai lưới, hai vật liệu, 24 xương và tối đa bốn trọng số trên một đỉnh. Bản nguồn giữ ảnh màu 1024 × 1024 trên thân. Trang bị dùng màu đỉnh. Chiều cao ở tư thế chờ khoảng 1,70 m và 1,56 m. Hai chuyển động `Idle` và `Welcome` được dựng lại trên khung xương Meshy. Tệp Meshy ban đầu vẫn giữ các chuyển động đi bộ và chạy. Quần áo là thiết kế minh họa cho cảnh quy hoạch 2030.

| Vai | Tệp chỉnh sửa | GLB nguồn | GLB nén | Kết quả kiểm tra |
|---|---|---|---|---|
| Bến ca nô | [Blender](../../../assets/characters/port_people/port_guide_cano.blend) | [GLB](../../../assets/web-models/port_guide_cano.glb) | [GLB web](../../../client/src/assets/models/port_guide_cano.glb) | [Số liệu](Guide_cano.json) · [Các góc](Guide_cano_random.png) · [Lưới](Guide_cano_wire.png) |
| Bến phà | [Blender](../../../assets/characters/port_people/port_guide_pha.blend) | [GLB](../../../assets/web-models/port_guide_pha.glb) | [GLB web](../../../client/src/assets/models/port_guide_pha.glb) | [Số liệu](Guide_pha.json) · [Các góc](Guide_pha_random.png) · [Lưới](Guide_pha_wire.png) |

### Dựng lại hai vai

[Script Blender](../../../assets/characters/build_vangia_guides.py) dùng các skill Blender cục bộ trong `~/.agents/skills`. Có thể chỉ định đường dẫn khác bằng `--skills`. Dùng `--inspect` để chỉ xuất ảnh và báo cáo. Lệnh dưới đây dựng lại hai vai từ thư mục gốc EDUVERSE_3D. Nếu đã chỉnh tay bản Blender, hãy chọn thư mục đầu ra khác bằng `--blend-dir` để giữ các chỉnh sửa.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 \
  -P assets/characters/build_vangia_guides.py -- --review \
  --qa assets/characters/reviews/van-gia --blend-dir assets/characters/port_people
cp assets/characters/reviews/van-gia/*_portrait.webp client/public/images/van-gia/
cd client
npm run models:compress -- port_guide_
npm run check
```

Blender đã kiểm tra lưới, trọng số, UV của thân, khớp nối trang bị và vòng lặp chờ. Hai báo cáo cuối không có lỗi hoặc cảnh báo. Đã mở lại cả hai tệp Blender với ảnh màu nhúng và thử lại GLB bằng Three.js.
