# Phiên chợ bên sóng ở Vĩnh Thực

[Xem ảnh và hai video có tiếng](index.html) · [Chợ Bến Hèn](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=cho-ca) · [Bãi câu](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=cau-ca) · [Bếp Sóng](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=quan-an) · [Sân nhà bác Bình](http://127.0.0.1:4173/?cang=vangia&den=dao&diem=xom-bien)

Album mở trực tiếp trong Chrome. Khi cần khởi động lại trò chơi, vào `EDUVERSE_3D/client` rồi chạy `npm run dev -- --host 127.0.0.1 --port 4173` khi cổng trống.

## Một chuyến đi sáu dấu

1. **Gặp chị Mận.** Đứng trước quầy xanh, nhấn R và bật loa. Thử “Chị ơi, chỉ giúp em đường lên hải đăng”, “Triều lên hay xuống?” và “Làm gì tiếp?”. Nhấn Esc để tạm biệt.
2. **Câu một con cá.** Mở J rồi chọn dòng câu cá để hướng về biển. Giữ W tới chỗ có nút thả câu. Nhấn K rồi chờ “Cá cắn câu!”. Trong 1,85 giây, nhấn K để giật cần. Nhấn K thêm ba lần cách nhau khoảng nửa giây trong 5 giây kế tiếp. Giật sớm hoặc quá chậm sẽ mất cá. Esc thu cần. Bến Hèn và Đầu Đông đều có điểm câu trên bờ.
3. **Bán cá.** Mở J, chọn bán cá rồi đi đến trước quầy. Mỗi con đổi được 12 vỏ sò. Có thể mua một phần tôm với 6 vỏ sò.
4. **Ăn tại quán.** Đến mái đỏ, nhấn R. Chú Hòa nướng một phần tôm từ giỏ hoặc bán một bát cháo 8 vỏ sò. Bữa ăn được ghi nhận trong hội thoại. Chưa có hoạt cảnh ngồi ăn.
5. **Đi bộ trên bãi Đầu Đông.** Chọn “Ra lối bên chợ”, đi tới góc quầy rồi chọn “Nhìn về xe”. Lại gần xe và nhấn F. Mở J, chọn bãi Đầu Đông. Khi xe dừng, xuống đi bộ tới bãi.
6. **Đến hải đăng.** Lên lại xe, chọn hải đăng trong sổ. Xuống xe ở điểm dừng để nhận dấu.

Các dấu có thể nhận theo thứ tự khác. Sổ bắt đầu với 8 vỏ sò, thưởng 30 vỏ sò một lần khi đủ 6 dấu. Giỏ, vỏ sò và dấu lưu dưới khóa `vinh-thuc-logbook-v1` của trình duyệt tại từng địa chỉ máy chủ. Không ghi nội dung câu hỏi. Vỏ sò là đơn vị trò chơi riêng, tách khỏi tiền vé. Khi trình duyệt chặn ghi, sổ chỉ giữ trong phiên hiện tại.

## Thăm xóm biển

Ở 82 nhà có nội thất, nhấn H hướng về cửa và O khi còn cách ngưỡng một bước để đóng hoặc mở. Đứng trên ngưỡng sẽ không đóng được cửa. Cửa có va chạm, tự nhường đường khi chủ nhà đi qua và trở lại trạng thái người chơi chọn. Trạng thái cửa đặt lại khi vào lại đảo. R chỉ khả dụng khi đủ gần, cùng phía cửa, không vướng đồ đạc và chủ nhà còn thức.

## Cấu trúc và giới hạn

- `client/src/world/roam/islandLife.js` quản lý điểm đến, giao dịch, hai điểm câu, cửa, phần thưởng và lưu sổ. `IslandJournal.jsx` và `OpenIsland.jsx` nối thao tác bàn phím, cảm ứng, chỉ đường và sổ. Chỉ dẫn khi đi bộ giúp xoay hướng, không tự điều khiển bước chân.
- `Boardwalk.jsx` dựng quầy, khay đá, bếp, bàn ghế, biển hiệu và cửa trượt. `Angling.jsx` mô phỏng cần, dây, phao, cá và gợn nước. Cá bạc má, cá đục, cá tráp dùng chung một mẫu đơn giản. Thời gian cắn câu ngẫu nhiên. Chợ, quán, nhân vật và giá cả đều hư cấu trong môi trường thu nhỏ.
- `Residents.jsx` dùng lại hai nhân vật Meshy đã xử lý bằng Blender. `vangia/expressions.js` thay đổi cơ mặt bằng shader dựa trên mốc mắt, miệng và hàm. Khi bật loa, `vangia/voice.js` phân tích âm thanh đang phát để ước tính độ mở và tròn môi. Khi tắt tiếng, dùng nhịp nói mô phỏng. Một số cư dân có diện mạo tương tự nhau.
- `conversation.js` phân loại câu hỏi ngay trên trình duyệt bằng TF-IDF và bốn mẫu gần nhất. Có hỗ trợ gõ không dấu, hỏi tiếp ngắn, hướng thủy triều và việc tiếp theo. Phạm vi gồm 24 câu trả lời soạn sẵn. Câu hỏi ngoài chủ đề có thể bị hiểu nhầm. Không gửi câu hỏi đến dịch vụ AI, không thu âm người chơi.
- 48 tệp WAV trong `client/public/audio/island` được tạo ngoại tuyến từ [V-TTS ONNX của letrggghieu](https://huggingface.co/letrggghieu/v-tts-onnx), giọng NF và NM2, theo [ghi chú nguồn giọng](../hanh-trinh/README.md). Bản thử dùng phi thương mại theo [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Khi thay lời thoại, kiểm tra `node scripts/island-voice.mjs --list`, bổ sung từ điển IPA, cấu hình `V_TTS_DIR` và môi trường Python của `scripts/van-gia-voice.py`, rồi chạy `node scripts/island-voice.mjs`.

## Kiểm tra

Trong `client`, chạy `node --test scripts/van-gia-market.test.mjs` để kiểm tra riêng và `npm run check` để kiểm tra toàn dự án. Bản này vượt qua 107 bài, kiểm tra 37 GLB và dựng Vite thành công. Đã chạy Chrome máy tính và chế độ mô phỏng cảm ứng, gồm thao tác mua bán, câu cá, hội thoại, sổ, cửa và đường từ quầy về xe. Hai điểm cuối hành trình được kiểm tra bằng mô phỏng di chuyển trên dữ liệu địa hình của trò chơi.
