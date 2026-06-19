# Required Tools & APIs — SKILL-01

> Danh sách API/tool cần có để chạy MVP.  
> Phân loại: ✅ Bắt buộc MVP | ❌ Optional / Phase 2

---

## 1. 🧠 ORCHESTRATION ENGINE

| Tool | Bắt buộc | Mô tả | Cấu hình |
|---|---|---|---|
| **OpenClaw Agent** | ✅ | Chạy workflow, gọi API, quản lý state | `docker compose up` hoặc binary |
| OpenClaw HTTP Tool | ✅ | Gọi REST API (Pancake, Google Sheets, Zalo) | Built-in |
| OpenClaw Cron Tool | ❌ | Polling (chỉ dùng nếu webhook không available) | Optional |
| OpenClaw AI Classifier | ❌ | AI fallback cho intent (MVP dùng keyword) | Chỉ Phase 2 |

---

## 2. 📨 PANCAKE API

| API Endpoint | Method | Bắt buộc | Mô tả |
|---|---|---|---|
| `POST /webhook` (hoặc do Pancake cấu hình) | — | ✅ | Pancake gửi sự kiện tin nhắn mới về OpenClaw |
| `{pancake_base_url}/api/send_message` | POST | ✅ | Gửi trả lời vào conversation |
| `{pancake_base_url}/api/get_conversation` | GET | ❌ | Lấy lịch sử hội thoại (chưa dùng MVP) |
| `{pancake_base_url}/api/get_products` | GET | ❌ | Lấy danh sách sản phẩm (có thể cần cho variable) |

### Cấu hình Pancake

```json
{
  "api": {
    "pancake": {
      "base_url": "https://api.pancake.vn",
      "api_key": "sk_xxx...",
      "webhook_secret": "whsec_xxx...",
      "webhook_path": "/webhook/pancake"
    }
  }
}
```

### Kiểm tra kết nối

```bash
# Test API key
curl -X GET "https://api.pancake.vn/api/me" \
  -H "Authorization: Bearer {pancake_api_key}"

# Expected: 200 + {"id": "...", "name": "..."}
```

---

## 3. 📊 GOOGLE SHEETS API

| Scope | Bắt buộc | Mô tả |
|---|---|---|
| `https://www.googleapis.com/auth/spreadsheets.readonly` | ✅ | Đọc Reply Templates |
| `https://www.googleapis.com/auth/spreadsheets` | ✅ | Ghi Minimal Log |

### Sheets cần tạo

| Sheet Name | Mục đích | Quyền |
|---|---|---|
| **Reply Templates** | Kho mẫu trả lời | Read |
| **Minimal Log** | Ghi log vận hành | Write |
| **Recipient Config** | Danh sách nhận cảnh báo | Read |
| **System Error Log** | Log lỗi kỹ thuật | Write |

### Cấu hình Google

```json
{
  "google_sheet_id": "1ABC...xyz",
  "google_service_account_json": "/path/to/service-account.json",
  "sheet_names": {
    "reply_templates": "Reply Templates",
    "minimal_log": "Minimal Log",
    "recipient_config": "Recipient Config",
    "error_log": "System Error Log"
  },
  "template_cache_minutes": 5
}
```

### Kiểm tra kết nối

```bash
# Dùng service account để test read sheet
curl -X GET "https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/Reply%20Templates!A1:H2" \
  -H "Authorization: Bearer {access_token}"
```

---

## 4. 📱 ZALO API

| API Endpoint | Method | Bắt buộc | Mô tả |
|---|---|---|---|
| `{zalo_base_url}/api/message` | POST | ✅ | Gửi cảnh báo cho Sale |
| `{zalo_base_url}/api/group/send` | POST | ❌ | Gửi cảnh báo nhóm (nếu cần) |

### Cấu hình Zalo

```json
{
  "zalo_api_base": "https://openapi.zalo.me/v2.0",
  "zalo_access_token": "zalo_xxx...",
  "zalo_default_recipient": "0908908840",
  "zalo_alert_group_id": "group_xxx..."
}
```

### Kiểm tra kết nối

```bash
# Test Zalo API
curl -X GET "https://openapi.zalo.me/v2.0/oa/getprofile" \
  -H "access_token: {zalo_access_token}"
```

---

## 5. 🛠 OPENCLAW BUILT-IN TOOLS

| Tool | Bắt buộc | Dùng để |
|---|---|---|
| `http.request` | ✅ | Gọi mọi REST API |
| `json.parse` / `json.stringify` | ✅ | Xử lý JSON payload |
| `text.split` / `text.contains` / `text.match` | ✅ | Keyword matching |
| `template.render` | ✅ | Thay biến `{ }` trong mẫu |
| `cache.get` / `cache.set` | ✅ | Cache Google Sheet data |
| `log.write` | ✅ | Ghi log |
| `schedule.cron` | ❌ | Polling (nếu không có webhook) |

---

## 6. 📦 DEPENDENCIES (cho vibe coding)

Nếu coding agent cần cài package:

```json
{
  "python": {
    "required": ["requests", "google-api-python-client", "google-auth-httplib2", "google-auth-oauthlib"],
    "optional": ["openai", "anthropic"]
  },
  "node": {
    "required": ["axios", "googleapis"],
    "optional": ["express", "cors"]
  }
}
```

---

## 7. 🔐 SECURITY: LƯU TRỮ SECRET

**Không hardcode secret trong code!**

| Secret | Environment Variable | Lưu ở đâu |
|---|---|---|
| Pancake API Key | `PANCAKE_API_KEY` | `.env` / Docker secrets / HashiCorp Vault |
| Pancake Webhook Secret | `PANCAKE_WEBHOOK_SECRET` | `.env` |
| Google Service Account | `GOOGLE_SERVICE_ACCOUNT_JSON` | File JSON (path trong env) |
| Zalo Access Token | `ZALO_ACCESS_TOKEN` | `.env` |

```bash
# .env.example
PANCAKE_API_KEY=sk_...
PANCAKE_WEBHOOK_SECRET=whsec_...
GOOGLE_SERVICE_ACCOUNT_PATH=/path/to/sa.json
ZALO_ACCESS_TOKEN=zalo_...
```

---

*Cập nhật: 17/06/2026 — v1.0-MVP*
