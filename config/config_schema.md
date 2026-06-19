# Config Schema — SKILL-01 Auto Reply via Pancake

> Schema cấu hình cho OpenClaw Agent.  
> Format: YAML (dùng trong OpenClaw config)

---

## 1. MAIN CONFIG

```yaml
# config.yaml — OpenClaw skill configuration
skill:
  id: SKILL-01
  name: auto_reply_pancake
  version: 1.0.0
  enabled: true

api:
  pancake:
    base_url: "https://api.pancake.vn"      # Thay bằng URL thật
    api_key: "${PANCAKE_API_KEY}"            # Từ env
    webhook_secret: "${PANCAKE_WEBHOOK_SECRET}"  # Từ env
    webhook_path: "/webhook/pancake"         # Endpoint nhận webhook
    timeout_seconds: 10
    retry:
      max_attempts: 3
      backoff_seconds: [2, 5, 10]
  
  google_sheets:
    sheet_id: "your-google-sheet-id"         # Google Sheet ID
    service_account_path: "${GOOGLE_SA_PATH}"  # Path tới file JSON
    sheets:
      reply_templates:
        name: "Reply Templates"
        range: "A:H"                         # Cột cần đọc
        cache_minutes: 5
      minimal_log:
        name: "Minimal Log"
        range: "A:H"
      recipient_config:
        name: "Recipient Config"
        range: "A:E"
      error_log:
        name: "System Error Log"
        range: "A:E"
  
  zalo:
    base_url: "https://openapi.zalo.me/v2.0"
    access_token: "${ZALO_ACCESS_TOKEN}"
    default_recipients:
      - type: "individual"
        id: "0908908840"                     # Số Sếp
      - type: "group"
        id: "group_operation"                # Nhóm vận hành (nếu có)

intent:
  threshold: 0.7                             # Confidence threshold
  priority_keywords: true                     # Keyword-based trước
  ai_fallback: false                          # MVP: false (dùng keyword)
  custom_intents:                             # Có thể mở rộng
    - price
    - size
    - stock
    - shipping
    - return
    - embroidery
    - invoice
    - promotion
    - complaint
    - other

template:
  max_reply_length: 2000                     # Giới hạn ký tự
  default_channel: "all"                     # Channel mặc định khi không match
  variable_prefix: "{"                       # Biến trong template
  variable_suffix: "}"
  supported_variables:                       # Biến được hỗ trợ
    - "customer_name"
    - "product_name"
    - "SKU"
    - "size"
    - "price"
    - "stock"

logging:
  minimal_log_enabled: true
  error_log_enabled: true
  log_sensitive_data: false                  # Không log nội dung nhạy cảm
```

---

## 2. FIELD REFERENCE

### 2.1 `api.pancake`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `base_url` | string | ✅ | — | Pancake API base URL |
| `api_key` | string | ✅ | — | API key (từ env) |
| `webhook_secret` | string | ✅ | — | Secret để verify webhook signature |
| `webhook_path` | string | ✅ | `/webhook/pancake` | Path nhận webhook trên OpenClaw |
| `timeout_seconds` | number | ❌ | 10 | Timeout mỗi request |
| `retry.max_attempts` | number | ❌ | 3 | Số lần retry tối đa |
| `retry.backoff_seconds` | array | ❌ | [2,5,10] | Backoff intervals |

### 2.2 `api.google_sheets`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `sheet_id` | string | ✅ | — | Google Sheet ID (lấy từ URL) |
| `service_account_path` | string | ✅ | — | Path tới file JSON service account |
| `sheets.*.name` | string | ✅ | — | Tên sheet trong workbook |
| `sheets.*.range` | string | ❌ | `A:Z` | Range cột cần đọc |
| `sheets.*.cache_minutes` | number | ❌ | 5 | Thời gian cache (phút) |

### 2.3 `api.zalo`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `base_url` | string | ✅ | `https://openapi.zalo.me/v2.0` | Zalo API base |
| `access_token` | string | ✅ | — | Zalo OA token (từ env) |
| `default_recipients` | array | ✅ | — | Danh sách người nhận cảnh báo |

### 2.4 `intent`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `threshold` | number(0-1) | ❌ | 0.7 | Confidence threshold cho intent |
| `priority_keywords` | bool | ❌ | true | Keyword-based classification first |
| `ai_fallback` | bool | ❌ | false | AI fallback (Phase 2) |
| `custom_intents` | array | ❌ | [10 intents] | Danh sách intent hỗ trợ |

### 2.5 `template`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `max_reply_length` | number | ❌ | 2000 | Giới hạn ký tự trả lời |
| `supported_variables` | array | ❌ | [6 variables] | Biến hỗ trợ trong template |

### 2.6 `logging`

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `minimal_log_enabled` | bool | ❌ | true | Ghi log tối thiểu |
| `log_sensitive_data` | bool | ❌ | false | Có log nội dung nhạy cảm không |

---

## 3. JSON SCHEMA (CHO VALIDATION)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SKILL-01 Auto Reply Config",
  "type": "object",
  "required": ["api", "intent", "template"],
  "properties": {
    "skill": {
      "type": "object",
      "properties": {
        "id": { "type": "string", "pattern": "^SKILL-\\d{2}$" },
        "name": { "type": "string" },
        "version": { "type": "string", "pattern": "^\\d+\\.\\d+\\.\\d+$" },
        "enabled": { "type": "boolean" }
      }
    },
    "api": {
      "type": "object",
      "required": ["pancake", "google_sheets", "zalo"],
      "properties": {
        "pancake": {
          "type": "object",
          "required": ["base_url", "api_key"],
          "properties": {
            "base_url": { "type": "string", "format": "uri" },
            "api_key": { "type": "string" },
            "timeout_seconds": { "type": "integer", "minimum": 1, "maximum": 60 },
            "retry": { "$ref": "#/definitions/retry_config" }
          }
        },
        "google_sheets": {
          "type": "object",
          "required": ["sheet_id"],
          "properties": {
            "sheet_id": { "type": "string" },
            "sheets": {
              "type": "object",
              "patternProperties": {
                "^[a-z_]+$": {
                  "type": "object",
                  "properties": {
                    "name": { "type": "string" },
                    "range": { "type": "string" },
                    "cache_minutes": { "type": "integer", "minimum": 1 }
                  }
                }
              }
            }
          }
        },
        "zalo": {
          "type": "object",
          "properties": {
            "base_url": { "type": "string" },
            "default_recipients": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "type": { "enum": ["individual", "group"] },
                  "id": { "type": "string" }
                }
              }
            }
          }
        }
      }
    },
    "intent": {
      "type": "object",
      "properties": {
        "threshold": { "type": "number", "minimum": 0, "maximum": 1 },
        "ai_fallback": { "type": "boolean" },
        "custom_intents": { "type": "array", "items": { "type": "string" } }
      }
    },
    "template": {
      "type": "object",
      "properties": {
        "max_reply_length": { "type": "integer", "minimum": 100 },
        "supported_variables": { "type": "array", "items": { "type": "string" } }
      }
    },
    "logging": {
      "type": "object",
      "properties": {
        "minimal_log_enabled": { "type": "boolean" },
        "error_log_enabled": { "type": "boolean" },
        "log_sensitive_data": { "type": "boolean" }
      }
    }
  },
  "definitions": {
    "retry_config": {
      "type": "object",
      "properties": {
        "max_attempts": { "type": "integer", "minimum": 1, "maximum": 10 },
        "backoff_seconds": {
          "type": "array",
          "items": { "type": "integer", "minimum": 1 }
        }
      }
    }
  }
}
```

---

## 4. ENVIRONMENT VARIABLES (.env)

```bash
# === BẮT BUỘC ===
PANCAKE_API_KEY=sk_live_xxx
PANCAKE_WEBHOOK_SECRET=whsec_xxx
GOOGLE_SERVICE_ACCOUNT_PATH=/etc/secrets/ailaikit-sa.json
ZALO_ACCESS_TOKEN=zalo_access_token_xxx

# === TÙY CHỌN ===
GOOGLE_SHEET_ID=1ABCdef123...          # Nếu muốn override config
LOG_LEVEL=info                          # debug | info | warn | error
INTENT_THRESHOLD=0.7                    # Confidence threshold
TEMPLATE_CACHE_MINUTES=5                # Cache time
```

---

*Schema version: 1.0 — 17/06/2026*
