# Acceptance Criteria — SKILL-01 Auto Reply Pancake

## Functional

- Nhận `POST /webhook/pancake` với payload hợp lệ.
- Từ chối payload thiếu `event`, `conversation_id`, `channel`, `message.text`.
- Phân loại được các intent: `price`, `size`, `stock`, `shipping`, `return`, `embroidery`, `invoice`, `promotion`, `complaint`, `other`.
- Đọc template từ Google Sheet hoặc cache.
- Chỉ dùng template `status=active`.
- Chỉ chọn template có `channel=all` hoặc đúng channel hiện tại.
- Nếu nhiều template cùng match, chọn score cao nhất; nếu ngang score, ưu tiên `priority` cao hơn.
- Render các biến: `{customer_name}`, `{product_name}`, `{SKU}`, `{size}`, `{price}`, `{stock}`.
- Gửi Pancake khi `auto_reply=YES` và intent an toàn.
- Chuyển Sale khi không tìm thấy template, `auto_reply=NO`, `complaint`, media, hoặc confidence thấp.

## Safety

- Intent `complaint` không bao giờ auto-reply.
- Tin nhắn có ảnh/video không bao giờ auto-reply.
- Không tự cam kết hoàn tiền/đổi trả nếu không có template active rõ ràng.
- Không log secret/API key.
- Không lưu full conversation database.

## Reliability

- Pancake send_message retry tối đa 3 lần.
- Google Sheet read lỗi thì dùng cache cũ nếu có.
- Nếu không có cache, chuyển Sale và ghi log lỗi.
- Zalo alert lỗi thì ghi `System Error Log`.

## Observability

- Ghi `Minimal Log` cho mỗi case đã xử lý.
- Ghi `System Error Log` khi lỗi adapter/API.
- Log tối thiểu gồm: timestamp, channel, conversation_id, customer_message, intent, template_used, action, status.

## Demo Bàn Giao

- Có thể chạy local với `.env.example`.
- Có thể import 3 CSV trong `templates/` vào Google Sheet.
- Có thể dùng `examples/sample_input.json` để demo auto-reply.
- Có ít nhất 12 automated tests pass.
