# Làm Chơi Studio

Nền tảng độc lập cho phim hoạt hình và game 3D. Giai đoạn foundation: dùng nguyên bộ máy đồ họa Papercraft, bộ giọng VieNeu trong CIT Voice Studio và lớp dựng phim Remotion Cường IT. Không thay bằng Canvas giả 3D hay giọng đọc trình duyệt.

## Chạy trên Windows / Linux

Cần Git, Python 3.12, Node.js 22, FFmpeg. Lần đầu cần Internet để lấy mã nguồn, thư viện và trọng số AI. Không có API dịch vụ giọng nói, không có khóa API.

```sh
git clone --recurse-submodules https://github.com/kenhgt247/lamchoi-studio.git
cd lamchoi-studio
git submodule update --init --recursive
python -m pip install -r requirements-render.txt
python -m playwright install chromium
python studio.py prepare
python studio.py serve
```

Mở http://127.0.0.1:8765. Dự án Đường về làng có chế độ game và phim 20 giây cùng một thế giới, bên cạnh hai mẫu gốc. Game dùng WASD và E để chào bà. Mở World Editor để kéo thả vị trí trên bản đồ, thêm nhà/ruộng/người, chỉnh màu sắc, camera, đường đi và lời thoại. Nút Cập nhật 3D dựng lại bản nháp bằng Papercraft thật; Phim + Xem khung hình dùng timeline cố định. Lưu trên máy dùng bộ nhớ trình duyệt, xuất/nhập JSON để sao lưu. Mẫu gốc không đổi. Đóng cửa sổ terminal để dừng server. Windows có thể chạy START-GRAPHICS.cmd sau khi cài công cụ.

```sh
python studio.py smoke
python studio.py still
python studio.py village-still
python studio.py render
```

Ảnh và phim được ghi vào output/. Render dùng capture.py gốc, không ghi hình màn hình ngẫu nhiên. GitHub Actions đóng gói bản xem thử graphics-preview trước khi chạy các kiểm tra đồ họa. Tải artifact, giải nén, chạy python -m http.server 8765 --bind 127.0.0.1 trong thư mục đã giải nén, mở http://127.0.0.1:8765/. Ảnh kiểm thử ở graphics-reference. Smoke test 960x540 không thay thế kiểm chứng full-size.

## Giọng nói và dựng phim

Cài môi trường Python riêng cho CIT (ví dụ .venv) rồi chạy:

```sh
python -m pip install ./vendor/cit-voice-studio
python studio.py voice --allow-model-download
python studio.py voice
python studio.py compose
```

Lệnh đầu cho phép VieNeu tải trọng số nếu thiếu; lệnh voice mặc định yêu cầu cache offline (HF_HUB_OFFLINE=1). Lệnh compose cần phim đã render, giọng đã tạo, Node và npm; lần đầu npm ci tải thư viện. Nếu lời đọc quá dài hoặc chồng cảnh, lệnh voice dừng và yêu cầu sửa kịch bản thay vì bỏ qua. Chỉnh studio/worlds/village/project.json hoặc truyền --narration cho voice; giữ ID an toàn, thời gian và lời đọc riêng. Phim Đường về làng 20s dọc 1080x1920. Không có chức năng sinh phim/game từ prompt trong foundation.

## Nguồn và giấy phép

Xem THIRD_PARTY.md và upstream-lock.json. Ba repo được ghim commit, lưu bằng Git submodule, giữ LICENSE/NOTICE gốc. Không tuyên bố sở hữu mã nguồn upstream. Remotion và trọng số mô hình có điều khoản riêng; kiểm tra trước khi phân phối thương mại. Không bao gồm trọng số AI trong Git. Tôn trọng quyền sử dụng mẫu giọng.

## Nghiệm thu

- CI: ảnh 1600x900 và 1080x1920 phải render qua hook gốc, không có lỗi tải script.
- Đánh giá trực quan từng ảnh trước khi xây giao diện biên tập.
- Kiểm tra giọng tiếng Việt thật và phim cuối có audio, phụ đề, đúng thời gian. Chưa xác nhận các bước này chạy thành công.
- Giữ repo lamchoi hiện hành độc lập.

## Dữ liệu dự án
`studio/worlds/village/project.json` chứa bố cục, nhân vật, đường đi, camera và lời thoại. `pieces.js` định nghĩa mẫu lúa, sen, tre; `character.js` là nhân vật phái sinh từ Papercraft (MIT). CI kiểm tra ảnh thật của game và phim mới. Chưa xác nhận chất lượng hình ảnh mới hoặc chạy TTS/compose end-to-end.

## Game Maker v0.1 (bản nháp)
Mở `maker/index.html` sau khi chạy `python studio.py prepare` và mở trang Studio. Chọn bối cảnh, nhân vật, nhiệm vụ, kéo đồ vật trên bản đồ, chơi thử, rồi bấm **Tải game về** để lấy file ZIP đăng lên Làm Chơi ("Tải file lên"). Game chơi được trên điện thoại bằng nút trên màn hình. Kế hoạch: [docs/game-maker.md](docs/game-maker.md).

## World Editor v0.1
Giới hạn: mẫu làng quê, tối đa 6 nhà, 5 ruộng, 4 người, 20 giây. Hai nhân vật chính không xóa được. Biên tập trên bản đồ X/Z, không phải gizmo kéo trong viewport 3D. Bản nháp JSON chỉ dùng để xem thử game/phim, chưa nối với lệnh render/voice/compose. Các màu nền/đường/ao và màu áo/mái có tác dụng trên mô hình hiện tại; các tài nguyên cố định vẫn thuộc mẫu làng. Không có AI sinh nội dung. Chạy `node --test tests/editor.test.mjs` và `python tests/editor_browser.py` sau prepare để kiểm tra.

## Kiểm chứng Voice Engine độc lập
Dùng đúng VieNeu v3 Turbo từ CIT đã ghim, ONNX CPU 48 kHz, không dùng API inference. Preset đọc từ JSON gốc. Model phải tải lần đầu; không gửi câu thoại đến dịch vụ TTS. INT8 giảm bộ nhớ, có thể cần FP32 nếu CPU không hỗ trợ tốt. Hai preset thử là giọng nam/nữ có sẵn, không giả giọng trẻ em hay người cao tuổi.

```sh
python -m pip install ./vendor/cit-voice-studio
python voice_engine.py voices
python voice_engine.py render --allow-model-download --precision int8
python voice_engine.py render --precision int8
```

WAV và report.json ở output/voice/. Báo cáo đo thời lượng, mức tín hiệu, clipping và tốc độ. Workflow Local VieNeu voice verification tải cache rồi khởi động lại trong chế độ offline. Đây là kiểm tra kỹ thuật, cần nghe thật trước khi công nhận chất lượng. Chưa ghép audio vào bản MP4 của World Editor. Giữ watermark mặc định của upstream.

## Film Studio v0.1
World Editor hỗ trợ chọn preset giọng ở thuộc tính nhân vật và chọn nhân vật nói ở từng lời thoại. JSON cũ tự gán An/Hải Đăng và Bà/Ngọc Linh. Xuất JSON, sau đó từ repo chạy `python film_pipeline.py --project đường-dẫn.json --allow-model-download` lần đầu, các lần sau bỏ cờ tải. `--quality review` dựng nguồn 540x960 15fps và xuất 540x960 30fps; `--quality full` dựng và xuất 1080x1920 30fps. Chuẩn bị bằng `python studio.py prepare` sau khi cập nhật repo. Cần ffmpeg/ffprobe, Node, Python, dependencies đồ họa và VieNeu. Remotion cài lần đầu qua npm; không có API inference. Mỗi lần xuất lưu riêng ở output/film-...; gồm snapshot JSON, WAV, MP4 nền, MP4 cuối, SRT và kiểm tra ffprobe. Không sửa mẫu gốc. Lời quá dài dừng trước render; chưa lip-sync theo âm vị; phụ đề từng từ ước tính từ thời lượng. UI chưa có nút dựng MP4 trực tiếp, CLI mới là đường xuất. Kiểm tra quyền sử dụng Remotion và preset trước phân phối thương mại.

## Film Studio v0.2 — xuất trực tiếp trên giao diện
Chạy `START-STUDIO.cmd` (Windows, cần Git/Python/Node/FFmpeg/FFprobe) hoặc cài dependencies như trên, chạy `python studio.py prepare` rồi `python studio.py serve`. Mở http://127.0.0.1:8765/editor/. Chọn lời thoại trên timeline, nhấn Xuất MP4, nghe thử lời hoặc xuất phim hiện tại. Chọn Review/Full HD và chỉ bật tải mô hình nếu chưa có trọng số. Tiến trình và log thực tế, xem/tải kết quả tại giao diện. File lưu riêng trong output/studio-jobs/<id>/result. Chỉ một tác vụ mỗi lần; giữ terminal mở; chưa có hủy tác vụ hoặc lịch sử sau khi khởi động lại. Bản ZIP graphics-preview chạy bằng http.server vẫn chỉ xem đồ họa, không tạo audio/MP4. Máy chủ chỉ bind loopback, kiểm tra Host/Origin/token cho POST, giới hạn kích thước JSON, whitelist file tải. Không dùng inference API bên ngoài. CI kiểm tra browser thật và HTTP Range. Chưa thêm lip-sync hay multi-scene.

## Character Animation v0.3
Lời thoại có cử chỉ talk/wave/calm/none (chỉnh trong timeline). Khi xuất, speech_animation.py đọc WAV 48 kHz thật để tạo biên độ miệng 30Hz, đóng miệng khi im lặng, chỉ nhân vật đang nói cử động miệng, chớp mắt và cử chỉ tay. Dữ liệu speech-animation.json nằm trong thư mục kết quả. Xem trước im lặng chỉ mô phỏng thời điểm; MP4 dùng WAV thật. Đây là đồng bộ độ mở miệng theo biên độ, không nhận dạng âm vị/viseme và chưa có rig mặt đầy đủ. Game giữ mặt in gốc. CI kiểm tra envelope, thời điểm/nhân vật và trạng thái mesh trong Chromium từ WAV thật; vẫn cần kiểm tra bằng mắt trên phim. Không thay đổi công nghệ render và phối âm Remotion.

## Multi-Scene Studio v0.4
Mở `/editor/movie.html` từ `python studio.py serve` hoặc trang chủ. Quản lý 1–6 cảnh (20 giây/cảnh), thêm/nhân đôi/xóa/đổi thứ tự, nhập/thay cảnh JSON từ World Editor, sửa lời thoại, lưu/xuất dự án và xem trước 3D. Nhân vật cùng ID bắt buộc cùng tên, giọng, trang phục và tỷ lệ. Xuất MP4 dùng cùng pipeline v0.3 từng cảnh rồi FFmpeg ghép đúng thời lượng, cắt thẳng hoặc fade qua đen 0,25 giây mỗi phía, nhạc từng cảnh (chưa có nhạc xuyên suốt), loudnorm mục tiêu -16 LUFS, kiểm tra tín hiệu, phụ đề SRT cộng offset. CLI: `python multiscene_pipeline.py --quality review --allow-model-download` (bỏ cờ download sau khi có trọng số). Sample 3 cảnh 60s cùng mẫu làng quê với bố cục/camera khác nhau; chưa có engine thành phố/nội thất hay thời lượng cảnh tùy ý, chưa có cross-dissolve chồng hình. Kiểm thử thực tế browser 60s; kết quả ghi riêng output/studio-jobs. Không dùng API inference ngoài máy.

## Asset Studio v0.5
Thêm 5 mẫu nhân vật dùng cùng rig: làm vườn (mặc định cũ), nông dân nón lá, học sinh có cặp, cao tuổi tóc bạc kính, công nhân mũ bảo hộ. Không phải rig độc lập hay mô hình giải phẫu khác nhau. 8 đạo cụ giấy gồm ghế, hàng rào, đèn, giếng, chuối, hoa, xe kéo, quầy hàng. World Editor chọn mẫu, thêm đạo cụ, kéo vị trí, chỉnh màu/tỷ lệ/góc; tối đa 24 đạo cụ/cảnh, 4 nhân vật/cảnh. JSON cũ tự mặc định model gardener, props rỗng; kiểm tra cast continuity cả model. Dùng chung game/film, cache vật liệu in theo loại+màu, đạo cụ chưa có cơ chế tương tác game riêng hoặc nhập model tùy ý. CI kiểm tra mesh thực tế trong Chromium. Đồ họa mới cần nghiệm thu bằng mắt.

## Action Studio v0.6
World Editor: chọn nhân vật, thời điểm trên thanh seek, + Hành động; chọn một clip để sửa actor, loại, bắt đầu, thời lượng, hướng và đích X/Z. Có walk/run/wave/bow/jump/sit/work, clip độc lập theo nhân vật; cùng nhân vật không được chồng thời gian. Nếu actor có clip, clip thay toàn bộ đường đi cũ của actor đó (An không có clip vẫn dùng walk cũ). Giữ vị trí sau move, tư thế trả về idle sau clip; phim dùng cùng khẩu hình WAV. Tối đa 32 clip/cảnh 20s; không pathfinding, không gắn đạo cụ vào tay/ghế, ngồi dưới đất kiểu giấy, game vẫn WASD. Mẫu `studio/editor/action-showcase.json` (nhập JSON hoặc CLI). Kiểm thử mesh và lưu/đọc UI; workflow Action Studio MP4 render phim 20s, 7 loại hành động.

## World Studio v0.7
World Editor → loại thế giới: làng quê, khu phố, sân trường, rừng núi. Đổi theme/palette giữ nguyên dữ liệu bố trí, nhân vật, clip và đạo cụ. Nhà đã có biến thành nhà nhiều tầng/dãy lớp ở city/school; rừng có thông, đá, hồ và lều nhà; các bối cảnh có mặt đất in riêng, vật thể giấy/mesh thực. Thành phố và trường ẩn ao nhưng lưu tọa độ để đổi lại. Cỏ/nhà/đạo cụ sửa như cũ; trang trí nền tự sinh chưa chỉnh từng món. JSON cũ mặc định làng quê. Phim mẫu `studio/editor/world-showcase.json` gồm 3 cảnh 60s, giữ nguyên cast, giọng offline và hành động. Chưa có nội thất, địa hình cao độ thực, giao thông động hoặc pathfinding. CI World Studio MP4 kiểm tra mesh và render phim.

## Game Studio v0.8
World Editor → Thiết lập nhiệm vụ game → bật nhiệm vụ. Đặt tên, lời giao/hoàn thành, NPC, điểm thưởng, giới hạn thời gian hoặc không giới hạn, 1–12 vật phẩm (sao/sách/hoa) với X/Z và điểm. Chế độ Game: Bắt đầu, WASD/mũi tên, E hoặc nút tương tác khi gần; nhặt đủ rồi gặp NPC để thắng; hết giờ thì thua. Dự án cũ không bật quest vẫn giữ gameplay cũ; phim không hiện HUD/vật phẩm quest. Mẫu `studio/editor/game-showcase.json`, nhập trong editor. Chưa có xuất game độc lập, nhánh hội thoại, nhiều nhiệm vụ nối tiếp, điều khiển cảm ứng hay lưu tiến độ. CI kiểm thử trạng thái và cố gắng ghi gameplay thật qua bàn phím; MP4 quay màn hình không có audio.

## Script Studio v0.9
Mở `/editor/script.html`, chọn mẫu phim/game hoặc nhập kịch bản cấu trúc (xem cú pháp trong trang). Biên dịch hoàn toàn cục bộ, không gọi LLM/API; tự dựng template thế giới, hai nhân vật nhất quán, camera, hành động đi vào cảnh, mốc thoại ước tính, đạo cụ theo mã, hoặc quest thu thập có điểm. Xem trước 3D, mở trong editor không ghi đè bản lưu, xuất JSON và MP4 phim. CLI `node studio/editor/script-cli.mjs studio/editor/script-film.txt > build/script-film.json` rồi `python multiscene_pipeline.py --project build/script-film.json --quality review`. Hỗ trợ 1–6 cảnh 20s, hai vai an/ba đổi tên/mẫu/giọng, 8 đạo cụ/cảnh, game 1 quest tối đa 12 vật phẩm. Chưa hiểu văn bản tự do, chưa tạo tài nguyên mới từ prompt, chưa né vật cản hay auto retime sau TTS; pipeline kiểm tra audio thật và yêu cầu sửa nếu tràn. CI biên dịch mẫu thật, kiểm tra browser handoff, xuất MP4 40s.

## Studio 1.0 Preview — Windows
Yêu cầu Git, Python 3.12 64-bit, Node.js 22 LTS, FFmpeg/ffprobe trong PATH. Clone repo kèm submodule hoặc dùng bộ bootstrap có revision đã khóa. Chạy `SETUP-STUDIO.cmd` lần đầu khi có mạng (thêm `--warm-voice` để tải model trước); tạo `.venv`, chuẩn bị Three/Papercraft, cài Playwright Chromium và Remotion/browser. Sau đó `START-STUDIO.cmd` chỉ kiểm tra marker và mở trình duyệt tới localhost; không tự cài lại. Khi cập nhật nguồn chạy setup lại. Cache model ở `.model-cache`; phụ thuộc Remotion dùng hash package lock, không npm ci mỗi lần render; launcher từ chối tải lại dependency trong render nếu cache thiếu. Model tải lần đầu khi được cho phép. Đây chưa phải EXE/MSI tự chứa; bộ bootstrap tải source, thư viện, không cài hệ thống tự động. Trang chủ thống nhất World/Film/Script, mở mẫu không ghi đè lưu cũ. Kiểm thử đóng gói Windows qua workflow Release Preview; chỉ coi đạt khi chạy xong. Xem hướng dẫn trong `INSTALL-WINDOWS.txt`.

## Cinema Quality Pack 1.1 (đợt 1)
20 đạo cụ giấy (12 mới: cầu, bàn, thùng trái cây, xe đạp, xe buýt, tủ sách, bảng, bàn học, nấm, thông, cổng, cối xay), tìm theo tên/nhóm. Cinema settings trong bảng màu: 4 ánh sáng, 3 lens, chuyển động nguyên bản hoặc tự nhiên. Camera hỗ trợ cận cảnh từ 12 đơn vị, góc cao 15–65°. Chế độ natural phim thêm pivot đầu (giữ chi tiết mặt), nghiêng/ngẩng, nhịp thở nhẹ, làm mềm xoay theo clip; chưa có khớp gối/khuỷu, IK, lip-sync âm vị hoặc mocap. Mẫu `studio/editor/cinema-showcase.json`, kiểm thử ảnh cùng cảnh classic/golden, MP4 Full HD 20s, audio chuẩn hóa. Đây là đạo cụ giấy dạng card có độ dày, không phải mesh mô phỏng đầy đủ vật thể thật. Dự án cũ mặc định classic; chất lượng cần duyệt mắt sau render.

## Advanced Character Rig 1.2 (phase 1)
Opt-in Cinema → Khớp nâng cao. Separate paper segments and hierarchical hip/knee/ankle and shoulder/elbow/wrist pivots, grip anchors, existing head rig, deterministic gait and action flexion (walk/run/wave/bow/jump/sit/work) with approximate sole height correction. Gardener watering can follows wrist. Classic/natural unchanged; game keeps original rig. Not full IK, collision/contact, arbitrary prop pickup or chair attachment. Review sample `studio/editor/rig-showcase.json`, browser checks actual joint transforms and seeking, workflow Advanced Rig MP4 renders review 540x960 with voices. Human visual review required.

## Interaction Engine 1.3 preview
Film only, rigged motion. JSON interaction tracks via World Editor dialog, sample `studio/editor/interaction-showcase.json`. Handheld books/parcels/flowers use real meshes and deterministic ownership at clip midpoint, attach to actual grip transforms, two-link arm reach solve and seat alignment on bench. Hand contact checked by browser, not a general physics or collision solver. One object interaction event at a time; 4 objects/16 events/4 seats max, stationary actors and reachable authored points, no simultaneous action clips. Drop means place at authored coordinates (not gravity). Seat uses a shallow 3D seat supplement, no pathfinding; game unchanged. Edit tracks in dialog, validate before applying. Sample render review 540x960; inspect visually before release.

## Expression Studio 1.4 preview
World Editor → Biên tập cảm xúc: thêm tối đa 32 mốc theo nhân vật, thời gian, 7 kiểu cảm xúc (bình thường, vui, buồn, ngạc nhiên, sợ, giận, suy tư), cường độ 0–1 và hướng nhìn ngang -1..1. Nội suy mềm, mốc cuối giữ đến hết cảnh. Bật natural nếu đang classic; rigged giữ nguyên. Mắt, tròng mắt, mày, miệng, độ nghiêng đầu và tư thế đứng; blend với WAV mouth, ưu tiên IK và action. Chỉ tạo lớp biểu cảm trên nhân vật có mốc; project cũ giữ đồ họa gốc. Mẫu `studio/editor/emotion-showcase.json`, 20s, review MP4, browser kiểm thử 6 biểu cảm và regression interaction. Không tự suy đoán cảm xúc từ lời thoại, không đổi sắc thái TTS, chưa có blendshape giải phẫu hoặc lip-sync âm vị.

## Sound Studio 1.5 preview
World Editor → Biên tập âm thanh phim. Per-line rate 0.8–1.25, pitch ±3 semitones, gain 0.5–1.5 via local FFmpeg after VieNeu synthesis. Raw WAV kept in audio-source, processed WAV checked and used for subtitles, mouth envelopes, and narration; timing overflow still rejected. Original soundtrack gain and seeded procedural breeze/rain/birds and up to 24 chime/step/knock/rustle clips mixed into scene audio before Remotion ducking. No external audio API. Legacy sound:null retains original mix. Preview scene in editor remains silent; sound is applied on export, not on original voice preview. No natural laughter/crying, emotion-conditioned voice model or phoneme recognition. Sample sound-showcase.json, actual MP4 workflow Sound Studio MP4.

## Director Studio 1.6 preview
World Editor → Đạo diễn tự động: 3 styles (dialogue/story/flow), 3 cut cadences, optional listener reaction. Deterministic priority-based cuts from authored dialogue, interaction, action and opening/closing beats. Camera follows estimated actor positions (including seated height) and authored interaction points; no manual shot overwrite. Storyboard preview in dialog; disabling restores manual keyframes. Sample director-showcase.json combines v1.3–1.5 with auto cuts. CI verifies shot selection and manual fallback, exports 540×960 review + smaller 360×640 H.264 baseline AAC faststart for mobile. Rule-based, approximate dialogue durations, no occlusion detection, scene layout generation, automatic emotion inference or physical camera collision. Visual review required.

## Style Engine / Character Creator 1.7 phase 1
World Editor → Phong cách: Original, Papercraft Cozy, Animated Cinematic. Cinematic builds an original volumetric sphere/box mesh skin on the existing articulated rig; face ink and speech marks share the head pivot, IK and ownership unchanged. Cozy uses original paper cards, customizable hairstyle, face, skin/hair color, eye/head size, glasses and clothing. New reading room with shelves, books, open window inset, rug, chair, lamp and plants; same layout across styles. Character appearance is validated and consistent between movie scenes. Original saves retain defaults. Sample style-showcase.json; CI renders both styles, tests real mesh counts and handoff, makes side-by-side mobile MP4. Initial stylized shapes, not photorealistic or studio-quality character modeling, no skeletal mesh skinning or automatic arbitrary room construction. No external image/voice generation API.

## Cinema Engine 1.8 (experimental Blender backend)
Independent CPU render prototype in `cinema/reading_room.py`. Original detailed reading room, two stylized characters, PBR procedural materials, AgX and Cycles, soft lights, depth of field. GitHub Actions `cinema-engine.yml` renders one portrait still first and then a silent 3-second camera/head-motion preview. Ten repo-local engineering skills and asset provenance manifest are under `cinema/`. Does not yet import existing project JSON, deforming rigs, or speech; previous Three.js engine remains intact. Review actual renders before integration.
