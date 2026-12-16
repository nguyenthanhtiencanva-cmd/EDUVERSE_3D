# Chuyến biển Bình Minh

[Bản cập nhật có lái tay, lồng tiếng, chợ đêm và ba đàn cá](../cho-dem/README.md)

[Hai video và hướng dẫn](index.html) · [Ra khơi](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=nghe-ca) · [Tàu lúc hoàng hôn](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=nghe-ca&buoi=hoanghon) · [Chợ cá](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=cho-ca) · [Bếp Sóng](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=quan-an)

## Mở bản thử trên máy

Trong `EDUVERSE_3D/client`, khởi động web bằng `npm run dev -- --host 127.0.0.1 --port 4173` nếu chưa chạy. Mở trang bằng Chrome. Để bật AI tạo sinh trên Mac Apple Silicon có uv, chạy `npm run ai:local` trong cửa sổ Terminal riêng và chờ `NPC ready`. Nếu cần kiểm tra trước khi mở dịch vụ, chạy `npm run ai:local -- --check`. Tắt dịch vụ bằng Ctrl+C tại cửa sổ đó.

Lệnh AI dùng Python 3.12, mlx-lm 0.32.2 và [Qwen3-4B-Instruct-2507-4bit](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) phiên bản `50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b`. Lần đầu trên máy mới cần mạng để tải thư viện và trọng số khoảng 2,1 GiB. Mô hình lưu trong `EDUVERSE_3D/.island-ai/qwen` và được Git bỏ qua. Máy chủ chỉ lắng nghe tại `127.0.0.1:18472`, cho phép trang HTTP cùng máy trên cổng 4173 hoặc 3000.

## Cách chơi

- Ở điểm câu Bến Hèn nhấn **N** để lên tàu. **J** có dòng nhiệm vụ nghề ngư dân riêng, không thay đổi sáu dấu trước đây. Liên kết ra khơi mở thẳng chuyến đi. Với liên kết `nghe-ca`, tàu tự chạy trên đoạn đường biển 122 m theo tỷ lệ trong game. Khi nhấn N ở bãi, người chơi cầm lái.
- **K** thả lưới, đợi “Kéo ngay” rồi **K** bốn nhịp. Kéo sai thời điểm bị trừ một nhịp. **K** trả cá nhỏ về biển, **N** về bãi. Esc trước khi phân loại sẽ kết thúc sớm và không có mẻ cá.
- Chọn dòng giao cá trong sổ rồi đi theo hướng dẫn. Nhấn **R** tại quầy xanh và chọn **Giao mẻ cá +24**. Trạng thái chờ giao và số chuyến hoàn thành lưu theo trình duyệt ở `vinh-thuc-fishery-v1`. Vỏ sò và dấu cũ vẫn ở `vinh-thuc-logbook-v1`. Mẻ cá từ tàu được tính riêng với cá câu trên bờ.
- Chọn cháo hoặc mang tôm đi nướng ở quán. Khi thanh toán thành công, máy quay chuyển tới bàn, nhân vật ngồi xuống, ăn rồi đứng dậy. **Esc** rời bàn sớm. Món ăn tính tiền hoặc trừ tôm một lần khi chọn.
- Thử gõ “Chị kể cho em nghe một chuyện vui ở chợ được không?” rồi “Lúc đó chị thấy thế nào?”. Lời mới có nhãn **AI trên máy**, hiển thị bằng chữ và có lồng tiếng nếu bật âm thanh và dịch vụ AI. Người chơi có thể dùng nút gợi ý và các câu hỏi về giá cả, tiến độ, đường đi để nhận hướng dẫn theo dữ liệu trò chơi.

## Triển khai và giới hạn

- `localTalk.js`, `IslandJournal.jsx` và `scripts/island-dialogue.py` dùng câu hỏi, tên và vai của nhân vật, giờ, triều, giỏ, tiến độ và tối đa hai lượt trước trong cùng cuộc trò chuyện. Dịch vụ không lưu hội thoại. Rời nhân vật sẽ bỏ ngữ cảnh. Kết quả không thể tự trao thưởng hay thanh toán. Nội dung tạo sinh có thể sai, bộ lọc chỉ giảm rủi ro. Khi dịch vụ không khả dụng hoặc câu trả lời bị loại, game dùng bộ thoại soạn sẵn. Các câu có giọng thu trước dùng [V-TTS ONNX cho bản thử phi thương mại](../hanh-trinh/README.md).
- `portrait.js` và `expressions.js` tạo 84 bộ thông số cho 82 hộ và hai chủ quầy từ hai lưới Meshy. Mỗi bộ điều chỉnh cằm, mũi, má, chân mày, tuổi và màu da. Lọn tóc dạng dải gắn vào xương đầu, hiện ở cự ly gần. Người cùng mẫu vẫn có thể trông giống nhau. Các nhân vật ở cảng dùng biến thể theo vai và chỉ số.
- `build_island_rider.py` thêm chuyển động Eat. Kiểm tra Blender ở tư thế nghỉ đạt 22.466 tam giác, không có lỗi hoặc cảnh báo hình học. Trình xuất glTF cảnh báo nhiều nút ảnh dùng chung một texture, dùng bộ lấy mẫu của nút đầu. Đã kiểm tra hình chiếu tư thế, lưới và hình ảnh trong Chrome. `retarget.js` chuyển động tác sang bộ xương nữ, `armReach.js` hiệu chỉnh hai khớp. Các ngón tay chưa có khớp điều khiển riêng nên tiếp xúc với thìa còn xấp xỉ.
- `SeaShift.jsx`, `fishery.js` và `cinema.js` dựng mô hình tàu, lưới, phao, chuyển động theo sóng và thao tác kéo. Cảnh chuyển thẳng từ bãi lên boong và từ quầy đến bàn. Tàu, địa điểm đánh bắt, thao tác và hoạt động mua bán đều là mô phỏng phục vụ trò chơi.

## Kiểm tra

`npm run check` đạt 113 bài, kiểm tra 37 mô hình GLB và dựng Vite. `node --test scripts/van-gia-fishery.test.mjs` chạy riêng sáu bài kiểm tra. Chrome đã thử hội thoại hai lượt, hành trình đầy đủ đến khi nhận tiền công, lên tàu lúc hoàng hôn và quay về sớm, hoạt cảnh ăn với nhân vật nam và nữ, màn hình cảm ứng mô phỏng 390 × 844. Xem [ảnh tàu lúc hoàng hôn](isle-sunboat.png).
