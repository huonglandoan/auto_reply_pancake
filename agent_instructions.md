# Agent Instructions — SKILL-01 Auto Reply Pancake

Bạn là AI coding agent được giao triển khai skill này thành một MVP chạy được. Hãy đọc các file theo thứ tự:

1. `SKILL.md` — hiểu nghiệp vụ, rule an toàn, input/output.
2. `implementation_plan.md` — code theo module và thứ tự ưu tiên.
3. `config/config_schema.md` — bám schema cấu hình.
4. `schemas/*.json` — validate payload, template, log.
5. `templates/*.csv` — tạo Google Sheet mẫu.
6. `tests/acceptance_cases.json` và `acceptance_criteria.md` — kiểm tra trước khi bàn giao.

## Mục tiêu triển khai

Tạo một service nhận webhook Pancake tại `/webhook/pancake`, phân loại tin nhắn, chọn template từ Google Sheet, render câu trả lời, gửi lại Pancake nếu an toàn, hoặc chuyển Sale nếu không đủ chắc chắn.

## Nguyên tắc bắt buộc

- Không hardcode secret. Dùng `.env` hoặc secret manager.
- Không tự trả lời `complaint`, media, hoàn tiền/khiếu nại nếu không có rule rõ.
- Không gửi tin nhắn khi `auto_reply != YES`.
- Không im lặng khi không tìm thấy template: phải log và chuyển Sale.
- Không lưu full conversation database; chỉ log tối thiểu theo schema.
- Dùng keyword/rule trước. AI fallback là Phase 2, không bắt buộc MVP.

## Kiến trúc gợi ý

```text
src/
  app.(js|ts|py)
  config/
  adapters/
    pancake_client
    google_sheets_client
    zalo_client
  core/
    validate_payload
    classify_intent
    template_repository
    template_matcher
    render_reply
    auto_reply_service
    logging_service
  tests/
```

## API/Adapter cần implement

### Pancake

- `verify_webhook_signature(headers, body, secret)`
- `send_message(conversation_id, channel, text)`

### Google Sheets

- `read_reply_templates()`
- `append_minimal_log(row)`
- `append_error_log(row)`
- Cache `read_reply_templates()` trong 5 phút.

### Zalo/Sale Alert

- `send_sale_alert(recipient, alert_message)`
- Nếu Zalo lỗi, vẫn phải ghi error log.

## Logic chính

```text
validate payload
if has_media -> transfer_to_sale
classify intent
if intent == complaint or confidence < threshold -> transfer_to_sale
load active templates
match by intent + channel + keyword score + priority
if no template -> transfer_to_sale
render variables
if auto_reply != YES -> transfer_to_sale
send Pancake
write minimal log
```

## Bàn giao tối thiểu

- Service chạy local.
- Có `.env.example`.
- Có README hướng dẫn setup.
- Có mock test cho webhook payload, template matching, transfer Sale, Pancake retry.
- Có sample Google Sheet CSV import được.
