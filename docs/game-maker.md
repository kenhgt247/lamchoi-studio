# Game Maker trên Làm Chơi — kế hoạch ngắn

## Mục tiêu
Ai cũng làm được một game 3D nhỏ trong vài phút, không cần biết lập trình, rồi đăng lên Làm Chơi để bạn bè chơi bằng điện thoại.

## Người dùng làm gì
1. Chọn bối cảnh: làng quê, thành phố, trường học, khu rừng.
2. Đặt tên và chọn hình cho nhân vật chính và người giao nhiệm vụ.
3. Viết nhiệm vụ: tên, lời mở đầu, lời chúc khi thắng, số đồ vật (1–12), thời gian, phần thưởng.
4. Kéo thả đồ vật trên bản đồ nhìn từ trên xuống (chỗ không đặt được sẽ báo đỏ).
5. Bấm "Chơi thử".
6. Bấm "Tải game về" → được một file ZIP → vào Làm Chơi, chọn "Tải file lên".

## Cách làm (v0.1)
- Trang mới `studio/maker/`, chạy hoàn toàn trên trình duyệt, không cần máy chủ.
- Dùng lại bộ chạy game có sẵn (`worlds/village/scene.js`, `quest.js`, `editor/game.mjs`) và kiểm tra dữ liệu của `editor/project.mjs`.
- `maker_runtime.py` tìm đúng các file game cần (khoảng 38 file, 2,7 MB) để file ZIP nhỏ, dưới giới hạn 20 MB của Làm Chơi.
- `maker/touch.js` thêm nút bấm trên màn hình cảm ứng (4 hướng + nút E) để chơi được trên điện thoại.
- Bài nháp lưu trong trình duyệt; có thể lưu ra file và mở lại.

## Kiểm tra
- `node --test tests/maker.test.mjs`: dữ liệu game luôn hợp lệ, đồ vật không rơi xuống ao hay vào nhà, file ZIP đọc được.
- `tests/maker_browser.py` (chạy trên GitHub): làm một game, chơi thử, tải ZIP, mở ZIP như Làm Chơi sẽ mở, giả lập điện thoại và đi bằng nút trên màn hình. Kết quả và ảnh chụp ở mục "game-maker" của lần chạy.

## Chưa làm (để sau, khi v0.1 ổn)
- Nút "Đăng thẳng lên Làm Chơi" (cần đăng nhập Làm Chơi, phải làm phía Làm Chơi).
- Thêm loại game: né vật cản, trả lời câu hỏi.
- Thêm bối cảnh, nhân vật, âm thanh.
- Làm Chơi có thể có thư mục "Game 3D" và nút "Làm game giống thế này".
