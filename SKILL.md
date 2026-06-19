# SKILL-01: Auto Reply Shopee/TikTok via Pancake

> **Phiên bản:** v1.0 — MVP  
> **Trạng thái:** 📝 MVP sẵn sàng  
> **Tác giả:** Ailaikit x OpenClaw  
> **Khách hàng mục tiêu:** Shop bán hàng đa kênh (Shopee, TikTok, Zalo, Facebook) sử dụng Pancake

---

## 1. TỔNG QUAN

### Purpose (Mục đích)
Tự động tiếp nhận tin nhắn khách hàng từ các kênh Shopee, TikTok, Zalo, Facebook thông qua **Pancake API**, phân loại nội dung (intent), đối chiếu với kho mẫu trả lời trên Google Sheet, và tự động gửi phản hồi thích hợp. Trường hợp không đủ dữ liệu hoặc câu hỏi nhạy cảm, chuyển cho Sale xử lý.

### When to Use (Khi nào dùng)
- Có tin nhắn mới từ khách hàng trên Shopee/TikTok/Zalo/Facebook
- Pancake đã cấu hình webhook gửi payload về OpenClaw
- Khách hàng đã cung cấp bộ mẫu trả lời trên Google Sheet
- Muốn giảm tải cho Sale, tăng tốc phản hồi khách hàng

### Core Value (Giá trị cốt lõi)
- ⚡ **Phản hồi tức thì** 24/7 — không bỏ lỡ khách hàng
- 💰 **Tiết kiệm nhân lực** — bot xử lý câu hỏi phổ biến, Sale tập trung câu khó
- 📊 **Dữ liệu vận hành** — log câu hỏi thường gặp để tối ưu kịch bản
- 🔄 **Dễ tùy chỉnh** — khách tự sửa mẫu trả lời trên Sheet, không cần code

---

## 2. INPUT / OUTPUT CONTRACTS

### 2.1 Input Contract — Pancake Webhook Payload

```json
{
  "event": "new_message",
  "conversation_id": "conv_abc123",
  "channel": "shopee | tiktok | zalo | facebook",
  "customer": {
    "id": "cust_001",
    "name": "Nguyễn Văn A",
    "phone": "090xxxxxxx"
  },
  "message": {
    "text": "Cho em hỏi cái áo size M còn không ạ?",
    "timestamp": "2026-06-17T05:00:00Z",
    "message_id": "msg_001"
  },
  "product": {
    "name": "Áo thun cotton basic",
    "SKU": "ATCB-001",
    "price": 199000,
    "size": "M",
    "stock": 15
  }
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `event` | string | ✅ | `"new_message"` — loại sự kiện |
| `conversation_id` | string | ✅ | ID hội thoại duy nhất từ Pancake |
| `channel` | enum | ✅ | `shopee`, `tiktok`, `zalo`, `facebook` |
| `customer.id` | string | ✅ | ID khách hàng trên kênh |
| `customer.name` | string | ❌ | Tên khách hàng |
| `customer.phone` | string | ❌ | Số điện thoại (nếu có) |
| `message.text` | string | ✅ | Nội dung tin nhắn |
| `message.timestamp` | ISO8601 | ✅ | Thời gian gửi tin |
| `message.message_id` | string | ✅ | ID tin nhắn |
| `product.name` | string | ❌ | Tên sản phẩm được hỏi |
| `product.SKU` | string | ❌ | Mã SKU |
| `product.price` | number | ❌ | Giá sản phẩm |
| `product.size` | string | ❌ | Size sản phẩm |
| `product.stock` | number | ❌ | Tồn kho hiện tại |

### 2.2 Output Contract — Reply Message

```json
{
  "status": "success | transferred_to_sale | error",
  "conversation_id": "conv_abc123",
  "action": "auto_reply | sale_required",
  "reply": {
    "text": "Dạ chào anh/chị! Áo thun cotton basic size M hiện còn hàng ạ. Giá chỉ 199,000đ. Anh/chị để lại địa chỉ em gửi thêm thông tin ship ạ!",
    "message_id": "reply_001",
    "timestamp": "2026-06-17T05:00:05Z"
  },
  "sale_info": null,
  "log_id": "log_001"
}
```

| Field | Type | Description |
|---|---|---|
| `status` | enum | `success` — đã gửi OK; `transferred_to_sale` — chuyển Sale; `error` — lỗi |
| `conversation_id` | string | ID hội thoại gốc |
| `action` | enum | `auto_reply` — bot tự trả lời; `sale_required` — cần Sale xử lý |
| `reply.text` | string | Nội dung đã gửi (nếu auto_reply) |
| `reply.message_id` | string | ID tin nhắn đã gửi |
| `sale_info` | object/null | Thông tin chuyển Sale: `{ "reason": "...", "alert_to": "Zalo/email", "assigned_sale": "..." }` |
| `log_id` | string | ID log trên Google Sheet |

### 2.3 Config Schema — Google Sheet Reply Templates

| Cột | Type | Required | Description |
|---|---|---|---|
| `intent` | string | ✅ | Loại câu hỏi: `price`, `size`, `stock`, `shipping`, `return`, `embroidery`, `invoice`, `promotion`, `other` |
| `keywords` | string | ✅ | Từ khóa kích hoạt mẫu, cách nhau bởi dấu phẩy |
| `reply_template` | string | ✅ | Mẫu trả lời, hỗ trợ biến: `{customer_name}`, `{product_name}`, `{SKU}`, `{size}`, `{price}`, `{stock}` |
| `channel` | enum | ✅ | `all`, `shopee`, `tiktok`, `zalo`, `facebook` |
| `auto_reply` | string(YES/NO) | ✅ | YES = tự gửi; NO = chỉ tham khảo, cần Sale duyệt |
| `priority` | number(1-10) | ✅ | Độ ưu tiên khi nhiều mẫu cùng khớp (10 = cao nhất) |
| `status` | string | ✅ | `active`, `inactive` |
| `note` | string | ❌ | Ghi chú nội bộ |

---

## 3. WORKFLOW

### 3.1 Main Workflow

```mermaid
flowchart TD
    A[Pancake Webhook: new_message] --> B{Channel valid?}
    B -->|Yes| C[Classify Intent]
    B -->|No| Z[Log & Ignore]
    
    C --> D{Has intent?}
    D -->|No| E[Fallback: Keyword Matching]
    E --> F{Matched?}
    F -->|No| S[Transfer to Sale]
    F -->|Yes| G[Read Reply Templates]
    D -->|Yes| G
    
    G --> H{Found matching template?}
    H -->|No| S
    H -->|Yes| I[Select best match by priority]
    
    I --> J{Customize variables?}
    J -->|Yes| K[Replace {variables} with data]
    J -->|No| L[Use template as-is]
    
    K --> L
    L --> M{auto_reply == YES?}
    M -->|Yes| N[Send via Pancake API]
    M -->|No| S
    
    N --> O{API success?}
    O -->|Yes| P[Write success log]
    O -->|No| Q[Retry up to 3 times]
    Q --> R{Retry success?}
    R -->|Yes| P
    R -->|No| S
    
    S --> T[Write transfer-to-sale log]
    P --> U[Done]
    T --> U
```

### 3.2 Workflow Steps (Chi tiết cho AI Agent)

#### Step 1: Receive Message (Trigger)
- **Trigger:** Pancake webhook gửi POST về endpoint `/webhook/pancake`
- **Input:** Raw JSON payload (xem Input Contract 2.1)
- **Validation:**
  - `event` phải là `"new_message"`
  - `conversation_id` không rỗng
  - `message.text` không rỗng
- **Output:** Sanitized message object → Step 2

#### Step 2: Classify Intent
- **Phương pháp:** Rule-based (keyword matching) trước, AI fallback khi cần
- **Intent list mặc định:**
  | Intent | Keywords mẫu | Mô tả |
  |---|---|---|
  | `price` | giá, bao nhiêu, tiền, cost, price | Hỏi giá sản phẩm |
  | `size` | size, L, M, XL, XXL, to, nhỏ, vừa | Hỏi về size |
  | `stock` | còn không, hết, tồn, stock, available | Hỏi tồn kho |
  | `shipping` | ship, giao hàng, vận chuyển, shipcod, free | Hỏi giao hàng |
  | `return` | đổi trả, trả hàng, hoàn, đổi size | Hỏi chính sách đổi trả |
  | `embroidery` | thêu, in, bảng tên, logo | Hỏi thêu/in |
  | `invoice` | hóa đơn, VAT, xuất hóa đơn | Hỏi hóa đơn |
  | `promotion` | giảm giá, khuyến mãi, sale, coupon | Hỏi khuyến mãi |
  | `complaint` | sai, thiếu, lỗi, khiếu nại, hoàn tiền | Khiếu nại → chuyển Sale |
  | `other` | — | Câu hỏi khác, không xác định |
- **Output:** `{ "intent": "price", "confidence": 0.95, "matched_keywords": ["giá", "bao nhiêu"] }`

#### Step 3: Read Reply Templates from Google Sheet
- **Tool:** `read_google_sheet_templates()`
- **Cache:** Sheet data cached 5 phút, tránh gọi API liên tục
- **Filter:** Chỉ lấy mẫu có `status = active` và `channel = all | phù hợp`
- **Output:** Danh sách template objects

#### Step 4: Match & Select Best Template
- **Logic:**
  1. Filter mẫu theo intent
  2. Filter mẫu theo channel
  3. Score: match keyword count × priority
  4. Chọn mẫu có score cao nhất
  5. Nếu score bằng nhau, chọn priority cao hơn
- **Output:** `{ "template": { ... }, "score": 8.5 }` hoặc `null`

#### Step 5: Customize Variables
- **Biến hỗ trợ:** `{customer_name}`, `{product_name}`, `{SKU}`, `{size}`, `{price}`, `{stock}`
- **Nếu thiếu dữ liệu:** giữ nguyên biến (hoặc thay bằng ""), không block
- **Output:** Reply text hoàn chỉnh

#### Step 6: Check auto_reply Flag
- **YES:** Tiếp tục gửi
- **NO:** Chuyển Sale

#### Step 7: Send via Pancake API
- **Endpoint:** `POST {pancake_base_url}/api/send_message`
- **Payload:** `{ conversation_id, text, channel }`
- **Auth:** Bearer token từ config
- **Retry:** Tối đa 3 lần, backoff 2s-5s-10s

#### Step 8: Write Log
- **Tool:** `write_minimal_log()`
- **Target:** Google Sheet "Minimal Log"
- **Fields:** `timestamp | channel | conversation_id | customer_message | intent | template_used | action_taken | status`

---

## 4. BUSINESS RULES

| # | Rule | Loại |
|---|---|---|
| R1 | Ưu tiên **keyword/rule** trước, AI chỉ dùng khi keyword không rõ ràng | Cost optimization |
| R2 | Nhiều mẫu cùng khớp → chọn **priority cao nhất** | Tie-breaking |
| R3 | Không tự trả lời khi **confidence < threshold** (default: 0.7) | Safety |
| R4 | Không AI tự **cam kết giá, hoàn tiền, đổi trả** nếu Sheet không có mẫu | Legal safety |
| R5 | Cache Google Sheet **5 phút** để tránh rate limit | Performance |
| R6 | Nếu **không tìm thấy mẫu** → chuyển Sale (không im lặng) | Customer experience |
| R7 | Retry API tối đa **3 lần**, backoff 2s → 5s → 10s | Resilience |
| R8 | **Giới hạn ký tự** reply: tối đa 2000 ký tự (Pancake constraint) | Platform limit |
| R9 | Khách gửi **ảnh/video** → luôn chuyển Sale (AI không xử lý media) | Scope limit |
| R10 | **Không lưu** nội dung hội thoại đầy đủ vào database — chỉ log tối thiểu | Privacy |

---

## 5. CONSTRAINTS & MVP SCOPE

### MVP Scope ✅
- Webhook nhận tin nhắn từ Pancake
- Keyword-based intent classification (không AI nếu không cần)
- Đọc Google Sheet Reply Templates
- Match template + variable substitution
- auto_reply = YES → gửi qua Pancake
- auto_reply = NO / không tìm thấy → chuyển Sale + cảnh báo Zalo
- Log tối thiểu trên Google Sheet
- Retry API: 3 lần

### Phase 2 / Out of Scope 🔮
- AI-powered intent classification (chỉ dùng khi keyword không clear)
- Dashboard báo cáo câu hỏi thường gặp
- Học mẫu trả lời tự động từ lịch sử
- A/B test templates
- Multi-language (tiếng Anh, Trung)
- Sentiment analysis nâng cao
- Database thay vì Google Sheet

---

## 6. REQUIRED TOOLS / APIS

| Tool/API | Mục đích | Bắt buộc MVP? |
|---|---|---|
| **OpenClaw Agent** | Orchestration engine | ✅ |
| **Pancake API - Webhook** | Nhận tin nhắn mới | ✅ |
| **Pancake API - Send Message** | Gửi trả lời | ✅ |
| **Google Sheets API** | Đọc/ghi template & log | ✅ |
| **Zalo API** | Gửi cảnh báo cho Sale | ✅ |
| OpenClaw HTTP Tool | Gọi API HTTP | ✅ |
| OpenClaw Cron Tool | Scheduling (polling) | ❌ (webhook là đủ) |
| OpenClaw AI Classifier | Intent classification (fallback) | ❌ (chỉ khi keyword không rõ) |

---

## 7. DATA SOURCES

| Source | Format | Mục đích |
|---|---|---|
| Google Sheet: Reply Templates | Sheet (cột: intent, keywords, reply_template, channel, auto_reply, priority, status) | Kho mẫu trả lời |
| Google Sheet: Minimal Log | Sheet (cột: timestamp, channel, conversation_id, customer_message, intent, template_used, action, status) | Log vận hành |
| Google Sheet: Recipient Config | Sheet (cột: role, name, zalo_id, email, alert_type, status) | Danh sách nhận cảnh báo |
| Pancake Product API | JSON | Thông tin sản phẩm (tên, SKU, giá, tồn kho) |

---

## 8. ERROR HANDLING

| Error | Xử lý | Retry? |
|---|---|---|
| Pancake webhook timeout | Ghi log, bỏ qua | ❌ |
| Google Sheet không đọc được | Dùng cache cũ (nếu có) | ✅ (3 lần) |
| Pancake send_message thất bại | Chuyển Sale + cảnh báo kỹ thuật | ✅ (3 lần) |
| Zalo API lỗi | Ghi log, thử lại sau | ✅ (3 lần) |
| Template không tìm thấy | Chuyển Sale (không im lặng) | ❌ |
| Invalid payload (thiếu field) | Từ chối, log lỗi | ❌ |

---

## 9. SECURITY & PRIVACY

- Không lưu nội dung hội thoại đầy đủ (chỉ log tối thiểu)
- API key Pancake, Zalo, Google lưu trong biến môi trường/secret vault
- Xác thực webhook bằng signature/secret key
- Giới hạn kênh: chỉ xử lý tin nhắn từ webhook đã đăng ký
