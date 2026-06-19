# Implementation Plan — SKILL-01 Auto Reply Pancake

## Phase 0 — Chốt nền tảng

Chọn một stack phổ biến, dễ deploy:

- Node.js/TypeScript + Express/Fastify, hoặc
- Python + FastAPI.

Ưu tiên TypeScript nếu team cần code production dễ validate schema; ưu tiên Python nếu team quen automation.

## Phase 1 — Core không phụ thuộc API ngoài

1. Tạo config loader theo `config/config_schema.md`.
2. Tạo validator cho Pancake webhook theo `schemas/pancake_webhook.schema.json`.
3. Implement `classify_intent(message_text)`.
4. Implement `match_template(intent, channel, message_text, templates)`.
5. Implement `render_reply(template, variables)`.
6. Implement `decide_action(payload, templates, config)`.

Kết quả Phase 1 phải test được hoàn toàn bằng mock data, chưa cần gọi Pancake/Google/Zalo thật.

## Phase 2 — Adapter API

1. `PancakeClient`
   - Verify webhook signature.
   - Send message.
   - Retry theo config: 2s, 5s, 10s.

2. `GoogleSheetsClient`
   - Read `Reply Templates`.
   - Append `Minimal Log`.
   - Append `System Error Log`.
   - Cache template 5 phút.

3. `ZaloClient`
   - Send alert cho Sale.
   - Log lỗi nếu gửi cảnh báo thất bại.

## Phase 3 — Webhook service

1. `POST /webhook/pancake`
2. Validate payload.
3. Chạy core decision.
4. Gửi Pancake hoặc chuyển Sale.
5. Trả JSON output theo `SKILL.md`.

## Phase 4 — Tests

Tạo test tự động cho các nhóm:

- Auto-reply thành công: price, size, stock, shipping.
- Transfer Sale: complaint, media, no template, `auto_reply=NO`, low confidence.
- Error path: Pancake lỗi retry, Google Sheet lỗi dùng cache, invalid payload HTTP 400.
- Template: variable replacement, priority tie-break, channel-specific template.

## Phase 5 — Bàn giao bán hàng

Chuẩn bị:

- `.env.example`
- Google Sheet CSV templates trong `templates/`
- Script/README setup webhook
- Demo payload trong `examples/`
- Checklist go-live trong `acceptance_criteria.md`

## Definition of Done

- Chạy local service và test webhook bằng sample payload.
- Không có secret trong code.
- Tất cả acceptance cases pass.
- Log ghi đúng format.
- Complaint/media không bao giờ auto-reply.
