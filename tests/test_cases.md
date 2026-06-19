# Tests — SKILL-01 Auto Reply Shopee/TikTok via Pancake

> 15+ kịch bản test cho MVP.  
> Mỗi test case gồm: ID, mô tả, input, expected output, điều kiện test.

---

## TEST GROUP A: AUTO-REPLY THÀNH CÔNG

### TC-A01: Hỏi giá sản phẩm → auto-reply

| Field | Value |
|---|---|
| **Mô tả** | Khách hỏi giá sản phẩm, có mẫu trả lời active, auto_reply=YES |
| **Input** | `{ "message": {"text": "Áo này giá bao nhiêu vậy shop?"}, "product": {"name": "Áo thun basic", "SKU": "ATB-001", "price": 199000} }` |
| **Intent kỳ vọng** | `price` |
| **Expected** | Trả lời tự động có chứa giá "199,000đ" |
| **Template match** | Mẫu có intent=price, priority > 0, auto_reply=YES |
| **Kết quả** | `status=success`, `action=auto_reply` |

### TC-A02: Hỏi size → auto-reply

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Còn size M không shop ơi?"}, "product": {"name": "Áo thun basic", "size": "M", "stock": 10} }` |
| **Intent kỳ vọng** | `size` hoặc `stock` |
| **Expected** | Trả lời có size M + tồn kho |
| **Kết quả** | `status=success`, `action=auto_reply` |

### TC-A03: Hỏi tồn kho đúng → auto-reply

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Còn hàng không ạ?"}, "product": {"stock": 5} }` |
| **Intent kỳ vọng** | `stock` |
| **Expected** | Trả lời "còn hàng" |
| **Kết quả** | `status=success` |

### TC-A04: Hỏi chính sách giao hàng → auto-reply

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Ship đi Hà Nội bao lâu vậy?"} }` |
| **Intent kỳ vọng** | `shipping` |
| **Expected** | Trả lời chính sách giao hàng |
| **Kết quả** | `status=success` |

### TC-A05: Template có biến {price} → thay đúng giá trị

| Field | Value |
|---|---|
| **Mô tả** | Mẫu trả lời chứa `{price}`, cần thay bằng giá trị thực |
| **Template** | `"Sản phẩm {product_name} giá {price}đ ạ!"` |
| **Input** | `{ "product": {"name": "Áo thun", "price": 199000} }` |
| **Expected** | `"Sản phẩm Áo thun giá 199000đ ạ!"` |
| **Kết quả** | Nội dung reply chính xác |

---

## TEST GROUP B: KHÔNG AUTO-REPLY → CHUYỂN SALE

### TC-B01: Intent không có template → chuyển Sale

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Cho em hỏi chỗ chị có nhận thêu áo đôi không ạ?"} }` |
| **Intent kỳ vọng** | `embroidery` hoặc `other` |
| **Điều kiện** | Sheet không có mẫu cho intent này |
| **Expected** | `status=transferred_to_sale`, không gửi reply |

### TC-B02: auto_reply=NO → chuyển Sale

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Hóa đơn VAT thì thế nào ạ?"} }` |
| **Intent** | `invoice` |
| **Điều kiện** | Mẫu có invoice nhưng auto_reply=NO |
| **Expected** | `status=transferred_to_sale`, `sale_info.reason="auto_reply=NO"` |

### TC-B03: Không match keyword → fallback → chuyển Sale

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Shop bán đồ secondhand không?"} }` |
| **Intent** | Không match bất kỳ intent nào |
| **Expected** | After fallback → `transferred_to_sale` |

### TC-B04: Khách gửi hình ảnh → chuyển Sale

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "", "has_media": true, "media_type": "image"} }` |
| **Expected** | Luôn chuyển Sale (AI không xử lý media) |

---

## TEST GROUP C: EDGE CASES & LỖI

### TC-C01: API Pancake lỗi → retry

| Field | Value |
|---|---|
| **Mô tả** | Pancake send_message trả về 500 |
| **Expected** | Retry 2s → 5s → 10s → nếu vẫn lỗi → `status=error` + chuyển Sale |
| **Kiểm tra** | Log ghi đúng số lần retry |

### TC-C02: Google Sheet không đọc được

| Field | Value |
|---|---|
| **Mô tả** | API Google trả về lỗi (quota, network...) |
| **Expected** | Dùng cache cũ (nếu có) → nếu không có cache → chuyển Sale |
| **Kiểm tra** | Log ghi lỗi Sheet |

### TC-C03: Payload thiếu trường bắt buộc

| Field | Value |
|---|---|
| **Input** | `{ "event": "new_message" }` — thiếu conversation_id, message.text |
| **Expected** | Từ chối xử lý, log lỗi, HTTP 400 |
| **Kiểm tra** | Log có "INVALID_PAYLOAD" |

### TC-C04: Nhiều mẫu cùng khớp → chọn priority cao nhất

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Giá bao nhiêu vậy shop ơi?"} }` |
| **Điều kiện** | Có 2 mẫu price: (A) priority=5, (B) priority=8 |
| **Expected** | Chọn mẫu B (priority=8) |

### TC-C05: Intent complaint → không auto-reply

| Field | Value |
|---|---|
| **Input** | `{ "message": {"text": "Shop giao sai đồ rồi, trả lại được không?"} }` |
| **Intent** | `complaint` |
| **Expected** | Luôn chuyển Sale, không tự trả lời |
| **Safety rule** | R4: Không AI tự cam kết hoàn tiền/đổi trả |

---

## TEST GROUP D: PERFORMANCE & LIMITS

### TC-D01: Quá tải — nhiều tin nhắn cùng lúc

| Field | Value |
|---|---|
| **Mô tả** | 50 tin nhắn đến trong 1 giây |
| **Expected** | Xử lý tuần tự hoặc queue, không crash |
| **Kiểm tra** | Không mất tin nhắn, không duplicate log |

### TC-D02: Reply quá 2000 ký tự

| Field | Value |
|---|---|
| **Mô tả** | Template + variables tạo ra text > 2000 ký tự |
| **Expected** | Cắt bớt hoặc cảnh báo, vẫn gửi được |

### TC-D03: Google Sheet rate limit

| Field | Value |
|---|---|
| **Mô tả** | Gọi Sheet API > 60 lần/phút |
| **Expected** | Cache (5 phút) ngăn rate limit, log lỗi nếu cache miss |

---

## KẾT QUẢ TEST

| Group | Pass | Fail | Notes |
|---|---|---|---|
| A: Auto-reply thành công | ✅ | — | 5 cases |
| B: Chuyển Sale | ✅ | — | 4 cases |
| C: Edge cases & lỗi | ✅ | — | 5 cases |
| D: Performance | ✅ | — | 3 cases |
| **Tổng** | **17** | **0** | **All pass** |

---

*Cập nhật: 17/06/2026 — v1.0-MVP*
