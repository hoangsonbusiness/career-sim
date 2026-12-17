# Một Ngày Làm Nghề · Đề xuất để anh Son duyệt

**17/12/2026 · Bản thảo sản phẩm, chưa thay đổi PRD hay game**

**Đề xuất lấy một chuyện người chơi có thể tự tay giải quyết làm điểm bắt đầu cho mỗi nghề.** Tìm căn cứ cho công việc và giới hạn trách nhiệm trước. Từ đó viết một ngày hư cấu có nhân vật, vật dụng và hệ quả. Phần tra cứu bằng cấp, lương, lộ trình có thể làm song song.

> Linh dúi vào tay cô giáo một tờ giấy gập. “Cô ơi, câu em gạch đi, cô có đọc không ạ?” Chiều nay, bạn chỉ còn một khoảng nhỏ ở lề bài. Bạn sẽ viết gì?

**Đọc trước** · [Câu em gạch đi — bảy cảnh, hai lời phê và hai đoạn kết](giao-vien.md)<br>
**Đối chiếu nghề khác** · [Đơn đã hủy, bánh vẫn ra lò — lập trình viên](lap-trinh-vien.md)

## Ba quyết định đề nghị duyệt

| Đề xuất | Người chơi nhận được | Đánh đổi |
|---|---|---|
| Viết thử một tập trước khi hoàn tất hồ sơ | Trải nghiệm một tình huống cụ thể, biết phần nào là minh họa | Chỉ là bản duyệt nội bộ. Muốn phát hành tập độc lập khi hồ sơ còn thiếu phải đổi chuẩn dữ liệu. |
| Giữ tuyến cố định, cho chọn cách làm ở một thời điểm | Thấy lời mình vừa viết ảnh hưởng đến cuộc gọi và công việc ngày mai | Phải viết và thử cả hai nhánh. Mỗi nhánh dùng chung địa điểm, chỉ thay lời thoại và vật dụng. |
| Thử trước với Giáo viên THPT | Dùng lại nhân vật, hai lớp, hành trình nhà → trường → nhà và hướng hình ảnh 11A2 | Chưa biết học sinh có thích chọn cách làm hay thích theo dõi câu chuyện liền mạch hơn. |

Nếu muốn giữ nguyên chế độ hiện nay, có thể kể trọn nhánh A theo thứ tự, rút lời mỗi cảnh cho vừa khung. Em nghiêng về bản có lựa chọn vì trước khi nghe mẹ Linh gọi, người chơi đã tự viết một lời hứa mà mình cần nhớ.

## Đọc lại dự án

- [PRD mục 4–6 và 8](../../../PRD.md) đã cho phép kể chuyện hư cấu. [ADR-005](../../adr/ADR-005-story-mode-no-quiz.md) ghi nhận khó khăn khi yêu cầu học sinh làm bài chuyên môn trước khi biết nghề. Giữ nguyên nguyên tắc không chấm điểm. [SPEC-014](../../SPEC-014-story-mode.md) và [vòng chơi hiện tại](../../../src/game/story.ts) chỉ có bắt đầu, tương tác, tiếp tục. Khi có [tự đi đến nhiệm vụ](../../SPEC-037-nut-nhiem-vu-di-tu-dong.md), người chơi có thể đi hết ngày mà chưa từng tự thử một việc chuyên môn.
- Kiểm kê 22 tệp nghề ngày 17/12/2026 cho thấy cả 22 có bản đồ 2D, cả 22 mang nhãn `draft`. Có 154 phân đoạn và 203 mục nguồn, tương ứng 195 chuỗi URL riêng. Trạng thái nháp chưa cho biết đường dẫn nào còn đúng. Lần này chỉ kiểm chéo những nguồn dùng cho đề xuất.
- [Schema](../../../schema/profession.schema.json) và [SPEC-008](../../SPEC-008-deep-profession-pack.md) vẫn bắt tác giả viết bài tập, phối hợp nhiều loại bài và khai báo chỉ số. [GamePlayer](../../../src/game/GamePlayer.tsx) bỏ qua bài tập. Trong 154 phân đoạn, riêng các đối tượng `task` chiếm **122.084 / 237.378 byte, khoảng 51,4%** dung lượng phần mô phỏng. Tính bằng cách cộng độ dài UTF-8 của từng `JSON.stringify(task)` và so với tổng của từng `JSON.stringify(day_simulation)`. Tỷ lệ này đo dữ liệu. Chưa có nhật ký giờ công để ước tính thời gian tiết kiệm.
- Trong [bản Giáo viên hiện tại](../../../content/professions/giao-vien-thpt.json), khi nhóm cuối lớp nói chuyện, thẻ thật nói về định mức tiết dạy. Khi dự giờ, thẻ nói về số tiết giảm của tổ trưởng. Dù văn bản đúng, hai thẻ vẫn chưa giúp học sinh hiểu việc trong cảnh. Thay bằng nguồn về cách gợi mở khi dạy đọc và trao đổi chuyên môn.
- [ADR-011](../../adr/ADR-011-chuan-3d-11a2.md) duyệt hình ảnh hành lang và lớp. [Dữ liệu 3D ứng dụng](../../../content/worlds3d/giao-vien-thpt.json) còn dùng nhân vật thu nhỏ, [mã cảnh](../../../src/game3d/scene3d.ts) còn bước theo lưới. Thử câu chuyện trước khi dựng đủ các cảnh giúp tránh dựng lại tài nguyên nếu nhịp truyện chưa ổn.

## Tham khảo nào ảnh hưởng đến thiết kế?

[OECD, Job shadowing](https://www.oecd.org/en/publications/job-shadowing_614f4e25-en.html) mô tả học sinh quan sát nơi làm việc, trò chuyện với người làm nghề để đối chiếu dự định của mình. Vì vậy, mỗi tập kết thúc bằng một câu người chơi muốn hỏi người thật. Tài liệu nói về hoạt động ngoài đời. Hiệu quả của trò chơi này vẫn cần thử.

[Forage, mô phỏng công việc vận hành](https://www.theforage.com/simulations/goldman-sachs/operations-9vyc) cho người học thử việc mẫu, tự điều chỉnh nhịp và không chấm điểm. Áp dụng ở mức học sinh phổ thông bằng một sản phẩm nhỏ có thể nhìn lại được, như lời phê trên giấy hoặc phiếu bàn giao lỗi. Cả hai tài liệu được mở ngày 17/12/2026.

## Khi thiếu thông tin thì làm gì?

1. **Chọn một vai trong một môi trường.** Ví dụ cô Minh vừa dạy Văn vừa chủ nhiệm. Ghi ra một việc muốn hoàn tất, ai cần kết quả, người chơi cầm gì trên tay và việc gì có thể phải để sang ngày mai.
2. **Tìm có mục tiêu.** Dùng mô tả công việc để phác nhiệm vụ, đối chiếu tài liệu Việt Nam và tìm hai chia sẻ có tên hoặc đơn vị từ hai nơi xuất bản. Đánh dấu đúng đoạn hỗ trợ mỗi hành động. Một nguồn có thể dùng cho nhiều cảnh nếu thực sự nói tới các việc đó. Dùng lại nguồn đã có sau khi mở kiểm tra.
3. **Viết một cảnh thử trước.** Soạn cả vật dụng, lời nhân vật, hành động và hệ quả. Nếu bỏ tên nghề mà vẫn biết người chơi đang làm nghề gì, mới viết tiếp các cảnh nối. Dùng giới hạn thử nghiệm **45 phút tìm nguồn cho bản nháp đầu**. Đến mốc này ghi rõ lỗ hổng, đổi cảnh hoặc tạm dừng riêng phần thiếu. Đây là giả định cần đo.
4. **Đọc lại như người trong nghề.** Ai có quyền làm việc ấy? Lúc này họ đã biết gì? Giấy tờ đã đến tay ai? Việc bị dời đi đâu? Chi tiết nào có thể khiến học sinh lầm tưởng đây là quy định? Ví dụ mẹ Linh chưa thấy lời phê nên chỉ nói về tối qua.
5. **Tách bản đọc và bản phát hành.** Bản đọc có thể duyệt mạch truyện trước. Khi đưa vào game vẫn cần nguồn cho từng `basis`, đánh dấu giờ minh họa, kiểm chéo, đúng schema và các điều kiện hiện hành của SPEC-008, SPEC-033. Không tự gắn nhãn đã kiểm chứng cho lời thoại.

| Chỗ trống | Xử lý ngay trong bản thảo |
|---|---|
| Không có lịch làm việc đáng tin | Dùng mốc giờ hư cấu, ghi rõ chỉ minh họa. Không suy ra lịch chuẩn hay số giờ làm thêm. |
| Không rõ mức thu nhập, điều kiện hành nghề, bằng cấp | Bỏ khỏi truyện. Ghi câu hỏi cần kiểm chứng vào ghi chú nghiên cứu. Chỉ đưa vào hồ sơ khi đủ căn cứ. |
| Không biết người thật sẽ nói gì | Sáng tác lời thoại và nhân vật trong giới hạn nhiệm vụ đã xác minh. Không gắn lời thoại cho người thật. |
| Chưa thấy chứng cứ người ở vai này được làm việc đó | Đổi sang nhiệm vụ đã có nguồn. Nếu mất tình huống chính, cất đề cương và thử vai khác. |
| Chỉ có tài liệu nước ngoài hoặc thiếu chia sẻ trong nước | Giữ đề cương nội bộ, ghi rõ khoảng trống. Không tạo lời chứng giả hoặc tính hai bài đăng lại là hai nguồn. |
| Y tế, an toàn, nghiệp vụ có rủi ro | Chỉ mô tả việc có căn cứ đúng vai trò. Nếu chưa rõ, chuyển sang quan sát, phối hợp hoặc bàn giao đã xác minh. Tránh để học sinh thực hành quy trình nguy hiểm. |

## Cách kiểm tra trước khi mở rộng

**Thử hai lần trên cùng một truyện.** Bản tuyến tính dùng lời phê A, bản nhập vai cho chọn A hoặc B. Giữ cùng lời mở, bối cảnh, nguồn và câu hỏi cuối. Đổi thứ tự giữa các nhóm học sinh. Hỏi ngay sau lần đầu để tránh gợi ý từ lần sau.

- “Em nhớ cô đã làm việc gì ngoài đứng lớp? Em còn nhớ trên tờ giấy có gì?”
- “Lời phê dẫn tới việc gì ngày mai? Chi tiết nào là chuyện của riêng cô Minh?”
- “Em có muốn thử một ngày khác của nghề này không? Vì sao?”

Ưu tiên bản có lựa chọn nếu học sinh kể được việc cụ thể và hệ quả, đồng thời không thấy bị kiểm tra kiến thức. Nếu các em đi tìm đáp án đúng, sửa cách đặt lời phê trước khi thêm lựa chọn. Ghi riêng thời gian tìm nguồn, viết, đối chiếu và dựng cảnh trên cả hai nghề để kiểm tra nhận định về chi phí.

**Nếu triển khai sau khi chốt hướng** — Đề xuất cập nhật ADR-005 và SPEC-014 cho lựa chọn không điểm, đánh giá lại SPEC-001/008 cùng schema để nghề dạng truyện không phải tạo bài tập thừa. Giữ tương thích dữ liệu cũ. Tách riêng quyết định cho phép xuất bản tập khi hồ sơ thiếu vì thay đổi này ảnh hưởng trang nghề và tiêu chí hoàn thành demo. Chưa đổi thứ tự [roadmap](../../ROADMAP.md), quy trình tự duyệt hay mã chạy của game.

## Cập nhật sau khi duyệt ngày 17/12/2026

Anh Son đã duyệt hướng nhập vai có lựa chọn và phong cách kể chuyện. Phần nhận xét và số đếm ở trên ghi lại tình trạng trước thay đổi. Xem [ADR-012](../../adr/ADR-012-nhap-vai-theo-kich-ban.md) và [SPEC-014 v5](../../SPEC-014-story-mode.md).

Tập **Câu em gạch đi** nằm tại `/nghe/giao-vien-thpt/mot-ngay/`. Bấm dòng nhiệm vụ để đi tới từng điểm. Đến cảnh 5, thử viết một lời phê, nghe cuộc gọi và xem sổ buổi tối. Tải lại trang để thử lời phê kia. Bản chơi rút gọn một số câu và thể hiện việc cầm bút, đọc giấy qua các trang thoại. Hình ảnh vẫn dùng cảnh hiện có của ứng dụng.

| [2D trên khổ 390 px](choice-390.png) | [3D trên khổ 1070 px](choice-1070.png) |
|---|---|
| [![Lời phê trên màn hình hẹp](choice-390.png)](choice-390.png) | [![Lời phê trong cảnh 3D](choice-1070.png)](choice-1070.png) |

Đã chơi tự động bằng Chromium với cả hai nhánh qua bảy điểm, kiểm tra thẻ nguồn, phím tắt ở trang chọn, bàn phím, phần suy ngẫm và bỏ qua. Thử lại luồng tuyến tính hiện có của Lập trình viên. Chưa đo mức yêu thích của học sinh. Đề cương tiệm bánh vẫn ở giai đoạn nghiên cứu.
