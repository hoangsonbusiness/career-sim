# Đơn đã hủy, bánh vẫn ra lò

**Một ngày làm lập trình viên · Đề cương đối chiếu 02 · 17/12/2026**

> “Anh ơi, em vừa làm xong cái bánh. Chị khách bảo chị hủy từ sáng rồi. Trên máy em vẫn còn tên chị.”

Bạn là **Nam**, lập trình viên phụ trách phần xử lý đơn hàng của một chuỗi tiệm bánh hư cấu. Đồng nghiệp định trình diễn tính năng hẹn giờ lấy bánh vào cuối ngày. Bạn vừa nhận tin nhắn thoại của Huy bên cửa hàng. **Việc hôm nay là tìm được cách làm cho lỗi xuất hiện lại và giúp đội quyết định có thể bàn giao phần nào.**

Đề cương này thử khả năng áp dụng cho một nghề khác. Các cảnh mô tả tình huống trên dữ liệu giả lập. Người chơi có thể hiểu qua phiếu bếp, tin nhắn và giờ in trên phiếu. Không yêu cầu biết viết mã.

| Cảnh | Người chơi làm gì | Điều thay đổi | Việc có căn cứ |
|---|---|---|---|
| 1 · Họp đầu ngày | Nghe lời nhắn và ghim phiếu bánh của Huy cạnh công việc dự định trình diễn. | Quản lý hỏi “Hay là cửa hàng nhìn nhầm đơn?”. Bạn hẹn sẽ thử lại rồi mới trả lời. | Làm rõ nhu cầu, giới hạn với nhóm [L1, L2]. |
| 2 · Tại bàn | Kéo ảnh màn hình của bếp sát phiếu hủy trên điện thoại. Cùng mã BƠ-17. | Trên điện thoại, đơn đã hủy. Lần gần nhất bếp nhận danh sách mới là **trước** lúc khách hủy. Có manh mối, chưa rõ nguyên nhân. | Phân tích sai khác, phối hợp kiểm thử [L1, L2]. |
| 3 · Cùng người kiểm thử | Trên bản thử, tạo đơn, mở màn hình bếp, hủy từ điện thoại. Vừa mở lại màn hình bếp thì đơn đã biến mất. | Huy nhắn “Bọn em mở máy từ đầu ca, có tắt đi mở lại đâu anh”. Thử lần nữa, lần này giữ nguyên màn hình. Phiếu vẫn nằm đó. | Kiểm thử, trao đổi để hiểu bối cảnh sử dụng [L1, L2]. |
| 4 · Đọc phần mềm | Lần theo đường đi của tờ phiếu. Bản thử chỉ lấy danh sách lúc mở màn hình. Xem đề xuất do trợ lý lập trình viết và chạy thử. | Danh sách mới về, phiếu hủy biến mất. Nhưng mỗi lần danh sách đổi, máy lại nhảy về đầu. Huy phải tìm lại chiếc bánh đang làm. | Đọc lại và thử phần mã được gợi ý, tìm lỗi ngoài dự kiến [L1, L3]. |
| 5 · Trước giờ trình diễn | **Chọn việc thử trước** cùng đồng nghiệp. A · Giữ nguyên chỗ đang xem khi danh sách đổi. B · Báo rõ khi máy chưa nhận được danh sách mới. | **A** giữ được vị trí, chưa biết bếp nhận ra thế nào khi dữ liệu cũ. **B** hiện cảnh báo, thao tác tìm lại chiếc bánh vẫn bất tiện. | Sửa lỗi, xác định phạm vi kiểm thử [L1, L2]. |
| 6 · Gọi lại cửa hàng | Cho Huy xem bản thử và hỏi “Ca tới em còn lo nhất chuyện gì?”. | **A** · “Lúc mạng chập chờn, em nhìn đâu để biết danh sách này còn mới?” **B** · “Em biết máy chậm rồi, nhưng nó cứ nhảy về đầu, em nhầm khay mất.” | Trao đổi với người dùng và nhóm phát triển [L1, L2]. |
| 7 · Bàn giao | Điền vào phiếu “Đã thử / Còn thiếu”. Gửi hướng dẫn tái hiện cho người kiểm thử. | Cả hai nhánh chỉ trình diễn nội bộ trên bản thử. Nhóm hẹn kiểm tra phần còn lại trước khi đề nghị đưa xuống cửa hàng. Trên lịch, buổi diễn thử tính năng hẹn giờ được dời lại. | Ghi chép, đánh giá thay đổi và phối hợp kiểm thử [L1, L2]. |

**Lời cuối của Huy** — “Mai anh thử lúc bọn em đang làm dở một khay nhé.”

**Câu hỏi sau khi chơi** — “Bạn thấy thích nhất lúc ghép được hai tờ phiếu, lúc làm cho lỗi xuất hiện lại hay lúc nghe Huy giải thích? Việc nào làm bạn mất kiên nhẫn?”

**Điều cần thử với học sinh** — Sau khi chơi, người học có giải thích được vì sao chính thao tác mở lại màn hình đã che mất lỗi? Nếu chỉ nhớ có sự cố mạng thì phải sửa cảnh 3. Mạng chập chờn chỉ là tình huống mới để thử ở cảnh 5.

### Căn cứ đã đọc ngày 17/12/2026

- **L1** · [O*NET, Software Developers, mục Tasks](https://www.onetonline.org/link/summary/15-1252.00) phân rã việc phân tích yêu cầu, thảo luận với nhóm, sửa phần mềm, thử và ghi tài liệu. Chỉ dùng làm khung nhiệm vụ.
- **L2** · [ITviec phỏng vấn Hoàng Liên Sơn, QA Tech Lead tại Ansarada](https://itviec.com/blog/nghe-tester/). Người kiểm thử tham gia đặt câu hỏi về yêu cầu và phối hợp với lập trình viên để kiểm tra tác động của thay đổi. Đây là góc nhìn của người kiểm thử.
- **L3** · [VnExpress ghi nhận trải nghiệm của kỹ sư phần mềm Đức Hòa ở Hà Nội](https://vnexpress.net/lap-trinh-vien-viet-giua-dong-xoay-tac-nhan-ai-5048774.html). Có trường hợp mã do công cụ gợi ý trông hợp lý nhưng chạy sai và cần đọc lại.

**Phần sáng tác** gồm chuỗi tiệm bánh, vai trò của từng người trong nhóm, lỗi màn hình, mã đơn, lời thoại, cách thử và lịch bàn giao. Chưa kiểm chứng quy trình ở một chuỗi bánh cụ thể. Đề cương không khẳng định đây là cách mọi công ty triển khai phần mềm.

[Trở lại đề xuất sản phẩm](README.md)
