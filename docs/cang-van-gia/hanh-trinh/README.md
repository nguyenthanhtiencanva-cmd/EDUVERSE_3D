# Vạn Gia · Từ quầy vé tới hải đăng

[Xem phim và ảnh tại từng chặng](index.html) hoặc chạy `npm run dev` trong thư mục `client` và mở `?cang=vangia&den=ve` trên địa chỉ Vite. Bấm loa ở thanh trên hoặc **Nghe thoại** khi mở quầy.

## Một vòng trải nghiệm

1. Chọn **Đến quầy vé** từ cảng hoặc đi bộ đến quầy 02 trong nhà ga. Nhấn **F** để mở quầy. Xác nhận mua vé ngắm vịnh với giá 20 xu. Mỗi phiên có 60 xu. Đóng hộp thoại trước khi mua sẽ giữ nguyên số dư.
2. Chọn **Ra bến tàu**, mở **Soát vé và lên tàu** rồi bấm **Lên tàu**. Mỗi vé dùng một lần. Tàu Vĩnh Thực 08 chở khách ngắm vịnh rồi tự quay lại Vạn Gia. Có thể chọn **Về bến** để kết thúc sớm.
3. Chọn **Đến xe điện**, **Lái xe điện** rồi **Bắt đầu lái**. Giữ **W** để tăng tốc, **S** để hãm rồi lùi, **A/D** để đổi hướng, phím cách để phanh. Có các nút tương ứng cho màn hình cảm ứng. Xe có trợ lái theo đường, giảm tốc khi chạm lề và khi trời mưa.
4. Tại **Bến Hèn** và **Đầu Đông**, nhấn **F** để xuống xe, dùng **WASD** để đi bộ, giữ **Shift** để chạy. Kéo để nhìn quanh. Nhấn **F** để trở lại xe. [Xem hai bãi biển ở phiên bản mới](../kham-pha-dao/index.html). Ở cuối tuyến, chọn **Vào tham quan hải đăng** để chuyển sang cảnh đi bộ.
5. Trên xe và tàu, **V** đổi góc nhìn, **Esc** tạm dừng hoặc tiếp tục phương tiện. Nút **Về bến** trả người chơi về cảng. Bảy điểm tham quan cũ vẫn dùng **M** và **E**.

Cảng Vạn Gia nằm trên đảo nên chuyến ngắm vịnh khởi hành và kết thúc tại cùng bến. Mã vé, lịch trình, giá và tuyến xe dài 680 m đều phục vụ trò chơi. Tải lại trang sẽ đặt lại vé và xu. Tuyến xe là cảnh riêng dựng rút gọn, không dùng làm bản đồ chỉ đường. Phim và ảnh trong thư mục này ghi lại tuyến cũ trước khi mở hai bãi đi bộ.

## Giọng nói

Bản thử giáo dục dùng [V-TTS ONNX của letrggghieu](https://huggingface.co/letrggghieu/v-tts-onnx) phiên bản `b315f0581e36fc0cc280415583bac900ff38528f`. Tác giả ghi [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Chỉ dùng bản thử này cho mục đích phi thương mại. Cần kiểm tra quyền sử dụng hoặc thay giọng trước khi khai thác thương mại.

| Mã | Vai |
| --- | --- |
| NF | Lan ở quầy vé, chị điều hành phà, nữ du khách |
| SF | Chị bán nước, Mai hướng dẫn xe điện |
| NM1 | Nhân viên bến ca nô, thuyền trưởng Hải |
| NM2 | Bác ngư dân câu cá |
| SM | Chú ngư dân cầm phao |

Kịch bản do dự án biên soạn. 15 câu đã được tổng hợp, ghép khoảng nghỉ và chuẩn hóa mức âm thành WAV mono 24 kHz. Trình duyệt chỉ tải tệp đang phát từ `public/audio/van-gia`. Giọng được chọn khi tạo tệp. Nhân vật ở quầy và các nhân vật đối thoại dùng biên độ và phổ âm thanh để chuyển động miệng. Lời của thuyền trưởng và hướng dẫn viên xe là lời dẫn ngoài hình.

Để tái tạo, cài `numpy`, `scipy`, `onnxruntime` trong môi trường Python riêng. Đặt `V_TTS_DIR` trỏ tới thư mục chứa `tts_config.json`, `text_encoder.onnx`, `duration_predictor.onnx`, `flow.onnx`, `decoder.onnx` của phiên bản trên. Từ `client`, chạy `node scripts/van-gia-voice.mjs --list` để kiểm tra danh sách, sau đó `node scripts/van-gia-voice.mjs` để ghi lại tệp. Bảng phiên âm hiện có được tạo với [viphoneme 3.0.0](https://pypi.org/project/viphoneme/3.0.0/). Từ mới cần bổ sung vào `scripts/van-gia-ipa.json` hoặc cài viphoneme.

## Kiểm tra

Chạy `npm run check` từ `client`. Bộ kiểm thử hành trình trong `scripts/van-gia-trip.test.mjs` kiểm tra điều kiện mua, dùng vé, đổi cảnh, đường tàu, điều khiển xe và các tệp thoại. Các ảnh chụp từ Chrome gồm khung hình máy tính và mô phỏng màn hình cảm ứng. Phim ghi trực tiếp hình 3D và âm thanh trong trò chơi, có dùng nút về bến sớm. Các nút điều khiển và chặng hải đăng xuất hiện trong phần ảnh.
