/* ==========================================================================
   PANCAKE AUTO-REPLY SYSTEM — DEFAULT DATA & PRESETS
   Dữ liệu mặc định dùng chung ở backend (fallback) và frontend (seed mock)
   ========================================================================== */

import type { Template, Recipient, AppConfig } from "./types";

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 1,
    intent: "price",
    keywords: "giá, bao nhiêu, tiền, price",
    reply_template:
      "Dạ {customer_name} ơi, sản phẩm {product_name} hiện có giá là {price}đ ạ. Anh/chị cho em xin địa chỉ nhận hàng để em check phí ship cho mình nhé!",
    channel: "all",
    auto_reply: "YES",
    priority: 8,
    status: "active",
    note: "Hỏi giá chung",
  },
  {
    id: 2,
    intent: "size",
    keywords: "size, M, L, XL, XXL, số đo",
    reply_template:
      "Dạ mẫu {product_name} bên em đang sẵn size {size} ạ. {customer_name} có thể cho em xin số đo chiều cao và cân nặng để em tư vấn size vừa vặn nhất cho mình nha.",
    channel: "all",
    auto_reply: "YES",
    priority: 7,
    status: "active",
    note: "Tư vấn size",
  },
  {
    id: 3,
    intent: "stock",
    keywords: "còn, còn hàng, hết hàng, tồn",
    reply_template:
      "Dạ sản phẩm {product_name} size {size} hiện tại trong kho còn {stock} cái ạ. Mình tranh thủ đặt hàng sớm kẻo hết hàng nha {customer_name}!",
    channel: "all",
    auto_reply: "YES",
    priority: 8,
    status: "active",
    note: "Hỏi tồn kho",
  },
  {
    id: 4,
    intent: "shipping",
    keywords: "ship, giao hàng, vận chuyển, cod",
    reply_template:
      "Dạ {customer_name} ơi, shop em có hỗ trợ ship COD toàn quốc ạ. Tùy khu vực phí ship sẽ từ 20k-30k hoặc được freeship với đơn hàng trên 300k. Anh/chị cho em xin địa chỉ cụ thể nha.",
    channel: "all",
    auto_reply: "YES",
    priority: 6,
    status: "active",
    note: "Hỏi giao hàng",
  },
  {
    id: 5,
    intent: "return",
    keywords: "đổi trả, đổi size, trả hàng",
    reply_template:
      "Dạ chính sách đổi trả cần kiểm tra theo tình trạng đơn hàng. Em xin phép chuyển câu hỏi này qua Sale trực ca để hướng dẫn và giải quyết nhanh nhất cho mình ạ.",
    channel: "all",
    auto_reply: "NO",
    priority: 9,
    status: "active",
    note: "Không tự động cam kết đổi trả",
  },
  {
    id: 6,
    intent: "invoice",
    keywords: "hóa đơn, VAT, xuất hóa đơn",
    reply_template:
      "Dạ vấn đề xuất hóa đơn đỏ/VAT, em xin phép chuyển thông tin này cho phòng Kế toán để liên hệ trực tiếp hỗ trợ xuất hóa đơn cho mình nhé.",
    channel: "all",
    auto_reply: "NO",
    priority: 8,
    status: "active",
    note: "Không tự động cam kết VAT",
  },
  {
    id: 7,
    intent: "complaint",
    keywords: "sai hàng, thiếu hàng, giao nhầm, khiếu nại, hoàn tiền",
    reply_template: "Cần Sale xử lý trực tiếp gấp",
    channel: "all",
    auto_reply: "NO",
    priority: 10,
    status: "active",
    note: "Không gửi khách",
  },
];

export const DEFAULT_RECIPIENTS: Recipient[] = [
  {
    id: 1,
    role: "owner",
    name: "Sếp Tổng",
    zalo_id: "0908908840",
    email: "ceo@shoponline.com",
    alert_type: "complaint",
    status: "active",
  },
  {
    id: 2,
    role: "sale",
    name: "Sale Trực Ca Sáng",
    zalo_id: "0912345678",
    email: "sales1@shoponline.com",
    alert_type: "transfer",
    status: "active",
  },
];

export const DEFAULT_CONFIG: AppConfig = {
  pancakeUrl: "https://api.pancake.vn",
  pancakeKey: "sk_live_pancake_key_abc123",
  zaloToken: "zalo_oa_token_xyz987",
  googleSheetId: "1ABCdef123xyz987654321",
  intentThreshold: 0.7,
  cacheMinutes: 5,
  maxRetry: 3,
  isMock: true,
};

// Mock stream preset payloads for demo/seeding frontend
export const MOCK_STREAM_PRESETS = [
  {
    channel: "shopee",
    customer_name: "Hoàng Văn Nam",
    text: "Shop ơi đôi giày này size 41 còn hàng không vậy shop?",
    product: { name: "Giày Sneaker Nam", SKU: "GSN-41", price: 550000, size: "41", stock: 8 },
    has_media: false,
  },
  {
    channel: "tiktok",
    customer_name: "Lê Thu Thảo",
    text: "Phí ship về Đà Nẵng bao nhiêu thế shop? Có được freeship không?",
    product: { name: "Chân váy chữ A", SKU: "CVCA-S", price: 150000, size: "S", stock: 15 },
    has_media: false,
  },
  {
    channel: "zalo",
    customer_name: "Phạm Hải Đăng",
    text: "Tôi muốn đổi trả cái quần thun này vì chật quá, đổi sang XL được không?",
    product: { name: "Quần thun thể thao", SKU: "QTST-L", price: 210000, size: "L", stock: 5 },
    has_media: false,
  },
  {
    channel: "facebook",
    customer_name: "Nguyễn Thị Mai",
    text: "Xuất hóa đơn công ty VAT hộ mình đơn hàng này nhé.",
    product: { name: "Bàn phím cơ Bluetooth", SKU: "BPKB-01", price: 890000, size: "Tiêu chuẩn", stock: 3 },
    has_media: false,
  },
  {
    channel: "shopee",
    customer_name: "Vũ Minh Quân",
    text: "Sản phẩm này bị lỗi rách chỉ rồi shop ơi, hàng giao thiếu cúc nữa!",
    product: { name: "Áo sơ mi lụa tơ tằm", SKU: "ASML-02", price: 420000, size: "M", stock: 2 },
    has_media: false,
  },
  {
    channel: "tiktok",
    customer_name: "Đỗ Gia Bảo",
    text: "Cái áo này bao nhiêu tiền thế shop?",
    product: { name: "Áo khoác gió bomber", SKU: "AKGB-L", price: 350000, size: "L", stock: 12 },
    has_media: false,
  },
  {
    channel: "facebook",
    customer_name: "Trần Anh Khoa",
    text: "Shop check hộ mình hình này nhé xem có đúng hàng chính hãng không.",
    product: { name: "Mũ bảo hiểm 3/4", SKU: "MBH34-01", price: 280000, size: "XL", stock: 6 },
    has_media: true,
  },
  {
    channel: "zalo",
    customer_name: "Bùi Tuyết Trinh",
    text: "Dạ cho mình hỏi áo thun trơn này có những màu gì ạ?",
    product: { name: "Áo thun trơn basic", SKU: "ATTB-S", price: 99000, size: "S", stock: 30 },
    has_media: false,
  },
];
