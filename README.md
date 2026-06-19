# SKILL-01: Auto Reply Shopee/TikTok via Pancake — README

> **Skill Package:** Tự động trả lời tin nhắn khách hàng đa kênh qua Pancake + OpenClaw  
> **Phiên bản:** v1.0-MVP  
> **Công ty:** Ailaikit

---

## 📦 TỔNG QUAN PACKAGE

### Cấu trúc thư mục

```
SKILL-01_auto_reply_pancake/
│
├── SKILL.md                        # Mô tả skill đầy đủ (OpenClaw-compatible)
├── README.md                       # File này — hướng dẫn sử dụng & triển khai
├── agent_instructions.md           # Hướng dẫn cho AI coding agent triển khai MVP
├── implementation_plan.md          # Kế hoạch code theo phase
├── acceptance_criteria.md          # Tiêu chí nghiệm thu/bàn giao
├── product_packaging.md            # Gợi ý đóng gói để bán
├── .env.example                    # Biến môi trường mẫu
│
├── config/
│   ├── required_tools.md           # Danh sách API/tool cần cài đặt
│   └── config_schema.md            # Schema cấu hình cho OpenClaw
│
├── examples/
│   └── sample_input.json           # Mẫu input từ Pancake webhook
│
├── schemas/
│   ├── pancake_webhook.schema.json # Validate payload webhook
│   ├── reply_template.schema.json  # Validate dòng Reply Templates
│   └── minimal_log.schema.json     # Validate dòng log tối thiểu
│
├── templates/
│   ├── reply_templates.csv         # CSV import vào Sheet Reply Templates
│   ├── minimal_log.csv             # CSV import vào Sheet Minimal Log
│   └── recipient_config.csv        # CSV import vào Sheet Recipient Config
│
├── tests/
│   ├── test_cases.md               # Kịch bản test đầy đủ
│   └── acceptance_cases.json       # Test cases machine-readable cho coding agent
│
└── workflow/
    ├── auto_reply_main.yaml        # Workflow chính (trigger → reply)
    ├── sub_intent_classify.yaml    # Sub-workflow: phân loại intent
    └── sub_reply_template.yaml     # Sub-workflow: xử lý template
```

---

## 🚀 HƯỚNG DẪN TRIỂN KHAI NHANH (5 bước)

> Nếu đưa package này cho AI coding agent để sinh code, bắt đầu từ `agent_instructions.md`.

### Bước 1: Chuẩn bị API Keys

| API | Cần để làm gì | Lấy ở đâu |
|---|---|---|
| **Pancake API Token** | Gọi webhook + send_message | Dashboard Pancake → Cài đặt → API |
| **Google Service Account JSON** | Đọc/ghi Google Sheet | Google Cloud Console → Service Accounts |
| **Zalo OA Access Token** | Gửi cảnh báo cho Sale | Zalo Official Account → Developers |

### Bước 2: Tạo Google Sheet cấu hình

Copy các Sheet sau vào Google Drive của bạn:

1. **Sheet: Reply Templates**
   - Cột: `intent | keywords | reply_template | channel | auto_reply | priority | status | note`
   - Điền ít nhất 5-10 mẫu trả lời cho các intent phổ biến

2. **Sheet: Minimal Log**
   - Cột: `timestamp | channel | conversation_id | customer_message | intent | template_used | action | status`

3. **Sheet: Recipient Config**
   - Cột: `role | name | zalo_id | email | alert_type | status`

### Bước 3: Cấu hình Pancake Webhook

Trong Pancake dashboard:
1. Vào **Cài đặt → Tích hợp → Webhook**
2. Thêm endpoint: `https://{openclaw-host}/webhook/pancake`
3. Chọn sự kiện: `message.new`
4. Copy secret key để xác thực

### Bước 4: Cấu hình OpenClaw

```yaml
# config.yaml (trong OpenClaw)
skills:
  - name: SKILL-01_auto_reply_pancake
    path: /path/to/SKILL-01_auto_reply_pancake
    config:
      api:
        pancake:
          base_url: "https://api.pancake.vn"
          api_key: "${PANCAKE_API_KEY}"
          webhook_secret: "${PANCAKE_WEBHOOK_SECRET}"
          retry:
            max_attempts: 3
            backoff_seconds: [2, 5, 10]
        google_sheets:
          sheet_id: "your-google-sheet-id"
          sheets:
            reply_templates:
              cache_minutes: 5
        zalo:
          access_token: "${ZALO_ACCESS_TOKEN}"
          default_recipients:
            - type: "individual"
              id: "0908908840"
      intent:
        threshold: 0.7
```

### Bước 5: Chạy & Kiểm tra

1. Bật OpenClaw agent với skill này
2. Gửi tin nhắn thử từ Shopee/TikTok/Zalo
3. Kiểm tra:
   - Tin nhắn có được phân loại đúng intent không
   - Mẫu trả lời có được chọn đúng không
   - Biến `{ }` có được thay thế đúng không
   - Tin nhắn đã gửi về Pancake chưa
   - Log đã ghi chưa

---

## 🔧 CẤU HÌNH CHI TIẾT

Xem file:
- `config/required_tools.md` — Danh sách API/tool cần cài
- `config/config_schema.md` — Schema cấu hình full
- `SKILL.md` — Business rules, constraints, error handling

---

## 🧪 TEST

Xem file `tests/test_cases.md` cho 15+ kịch bản test:
- Auto-reply thành công ✅
- Không tìm thấy mẫu → chuyển Sale
- API Pancake lỗi → retry
- Variable substitution
- Thiếu dữ liệu bắt buộc
- Quá tải (rate limit)

---

## 📋 CHECKLIST TRIỂN KHAI

### Trước khi go-live
- [ ] Pancake API key hoạt động
- [ ] Google Sheet có dữ liệu mẫu
- [ ] Webhook endpoint đã đăng ký
- [ ] Zalo alert đã test thử
- [ ] Tối thiểu 5 intent phổ biến có mẫu trả lời
- [ ] Tất cả mẫu có `auto_reply = YES/NO` hợp lý
- [ ] Log sheet có thể ghi được

### Safety
- [ ] Intent complaint luôn chuyển Sale (không auto-reply)
- [ ] Threshold confidence đã cấu hình
- [ ] API retry giới hạn 3 lần
- [ ] Không lưu nội dung hội thoại đầy đủ
- [ ] Webhook có xác thực signature

### Performance
- [ ] Google Sheet cache 5 phút
- [ ] Retry backoff phù hợp
- [ ] Log không spam (tối thiểu)

---

## 🏗 KIẾN TRÚC HỆ THỐNG

```
┌──────────────┐     Webhook      ┌──────────────────┐
│  Shopee/TikTok│ ──────────────→ │                  │
│  Zalo/Facebook│                 │    Pancake API    │
└──────────────┘                  │   (Message Hub)   │
       ↑                          └────────┬─────────┘
       │   reply via API                    │ Payload
       │                                    ▼
       │                          ┌──────────────────┐
       │                          │   OpenClaw Agent  │
       │                          │  ┌──────────────┐ │
       │                          │  │ Classify     │ │
       │                          │  │ Intent       │ │
       │                          │  └──────┬───────┘ │
       │                          │         ▼         │
       │                          │  ┌──────────────┐ │
       │                          │  │ Match        │ │
       │                          │  │ Template     │ │
       │                          │  └──────┬───────┘ │
       │                          │         ▼         │
       │                          │  ┌──────────────┐ │
       │                          │  │ Customize    │ │
       │                          │  │ Variables    │ │
       │                          │  └──────┬───────┘ │
       │                          │         ▼         │
       │                          │  ┌──────────────┐ │
       │                          │  │ Send or      │ │
       │                          │  │ Transfer     │ │
       │                          │  └──────────────┘ │
       │                          └────────┬─────────┘
       │                                   │
       │                          ┌────────▼─────────┐
       │                          │   Google Sheet    │
       │                          │  (Templates + Log)│
       │                          └──────────────────┘
       │
       └────────────────────────── Zalo Alert
                                  (Warning to Sale)
```

---

## 🔄 QUY TRÌNH VẬN HÀNH

### Hàng ngày
1. Kiểm tra log trên Google Sheet — có lỗi gì không
2. Cập nhật mẫu trả lời nếu có câu hỏi mới
3. Xem báo cáo câu hỏi thường gặp (Phase 2)

### Hàng tuần
1. Review các case chuyển Sale — có thể thêm mẫu tự động không
2. Cập nhật danh sách SKU, size, giá mới
3. Kiểm tra rate limit API

### Khi có lỗi
1. Xem log lỗi trên Google Sheet
2. Kiểm tra Pancake API status
3. Kiểm tra Google Sheet có bị thay đổi cấu trúc không
4. Retry manual nếu cần

---

## 📎 LIÊN KẾT

- **Skill Index tổng thể:** Xem ở slide trên
- **SKILL.md chi tiết:** `SKILL.md`
- **File test:** `tests/test_cases.md`
- **Cấu hình:** `config/`
- **Workflows:** `workflow/`
- **Ví dụ input:** `examples/sample_input.json`

---

*© 2026 Ailaikit — Skill Package for OpenClaw AI Agent*
