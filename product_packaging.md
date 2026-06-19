# Product Packaging — SKILL-01 Auto Reply Pancake

## Tên gói bán

**Auto Reply & Sale Escalation Skill cho shop đa kênh qua Pancake**

## Khách hàng phù hợp

- Shop bán hàng trên Shopee, TikTok Shop, Zalo, Facebook.
- Đang dùng Pancake để gom hội thoại.
- Có nhiều câu hỏi lặp lại về giá, size, tồn kho, ship, đổi trả.
- Sale bị quá tải hoặc phản hồi chậm ngoài giờ.

## Cam kết giá trị

- Trả lời tự động câu hỏi phổ biến 24/7.
- Chuyển Sale các case nhạy cảm thay vì để bot tự xử lý.
- Khách tự sửa mẫu trả lời trên Google Sheet.
- Có log tối thiểu để kiểm tra bot đã làm gì.
- MVP nhẹ, không cần xây dashboard/database phức tạp.

## Gói MVP đề xuất

### Gói 1 — Skill Spec

Bàn giao:

- `SKILL.md`
- Workflow YAML
- Config schema
- Google Sheet templates
- Test cases
- Agent instructions

Phù hợp khi khách/team kỹ thuật tự triển khai.

### Gói 2 — Skill + Setup

Bàn giao thêm:

- Setup Google Sheet.
- Cấu hình webhook Pancake.
- Cấu hình env/API key.
- Test 5-10 template thực tế.
- Demo end-to-end với payload thật.

Phù hợp để bán triển khai nhanh.

### Gói 3 — Skill + Vận hành tháng

Bàn giao thêm:

- Theo dõi log.
- Tối ưu intent/template.
- Thêm mẫu trả lời mới.
- Báo cáo câu hỏi thường gặp.
- Mở rộng workflow thiếu note/khiếu nại nếu khách cần.

## Phạm vi MVP

Có:

- Webhook Pancake.
- Keyword intent classification.
- Google Sheet Reply Templates.
- Auto-reply qua Pancake.
- Chuyển Sale qua Zalo.
- Minimal Log.
- Retry API.

Không có trong MVP:

- AI tự học từ lịch sử chat.
- Dashboard.
- Database khách hàng.
- A/B test template.
- Cam kết xử lý hoàn tiền/khiếu nại tự động.

## Demo sales script ngắn

“Bên em làm một skill tự động trả lời khách trên Shopee/TikTok/Zalo thông qua Pancake. Những câu như hỏi giá, size, còn hàng, phí ship thì bot trả lời ngay theo mẫu anh/chị tự quản lý trên Google Sheet. Còn khiếu nại, hoàn tiền, ảnh/video hoặc câu không chắc thì bot không tự trả lời mà chuyển Sale, tránh rủi ro. Mình có log để kiểm tra toàn bộ.”

## Điều kiện cần trước khi triển khai

- Pancake account có API/webhook gửi tin nhắn.
- API key Pancake có quyền send message.
- Google Sheet đã chia quyền cho service account.
- Zalo OA/API hoặc kênh cảnh báo thay thế.
- Danh sách mẫu trả lời ban đầu từ shop.

## Rủi ro cần nói rõ với khách

- Nếu Pancake không cấp webhook/API theo gói tài khoản, cần đổi sang polling hoặc nâng gói.
- Nếu dữ liệu sản phẩm không có trong payload, template chỉ trả lời được phần cố định.
- Bot không thay Sale xử lý khiếu nại/hoàn tiền.
- Chất lượng auto-reply phụ thuộc vào template khách cung cấp.
