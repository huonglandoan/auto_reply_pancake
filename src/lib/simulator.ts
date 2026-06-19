/* ==========================================================================
   PANCAKE AUTO-REPLY SYSTEM — CORE DECISION ENGINE
   Types are defined in @/lib/types and re-exported here for backward compat.
   ========================================================================== */

// Import types for use within this file
import type {
  Template,
  Recipient,
  PancakePayload,
  DecisionResult,
} from "./types";

// Re-export all shared types from the single source of truth
export type {
  Template,
  Recipient,
  LogEntry,
  Product,
  PancakePayload,
  DecisionResult,
} from "./types";

// Intent Keywords Config mapping to sub_intent_classify.yaml
export const INTENT_KEYWORDS: Record<string, { keywords: string[]; weight: number }> = {
  price: { keywords: ["giá", "bao nhiêu", "tiền", "cost", "price", "đắt", "rẻ", "bảng giá", "niêm yết"], weight: 1.0 },
  size: { keywords: ["size", "L", "M", "XL", "XXL", "to", "nhỏ", "vừa", "centimet", "cm", "inch", "số đo"], weight: 1.0 },
  stock: { keywords: ["còn", "hết", "tồn", "stock", "available", "còn hàng", "hết hàng", "còn không"], weight: 1.0 },
  shipping: { keywords: ["ship", "giao", "vận chuyển", "shipcod", "free", "phí", "giao hàng", "nhận hàng", "cod"], weight: 1.0 },
  return: { keywords: ["đổi", "trả", "hoàn", "đổi trả", "đổi size", "trả hàng", "hoàn tiền", "bảo hành"], weight: 1.0 },
  invoice: { keywords: ["hóa đơn", "vat", "xuất hóa đơn", "hóa đơn đỏ", "invoice", "tax"], weight: 1.0 },
  embroidery: { keywords: ["thêu", "custom thêu", "thêu tên", "thêu logo", "embroidery"], weight: 1.0 },
  promotion: { keywords: ["khuyến mãi", "khuyến mại", "giảm giá", "voucher", "coupon", "tặng", "sale", "ưu đãi"], weight: 1.0 },
  complaint: { 
    keywords: [
      "sai", "thiếu", "lỗi", "khiếu nại", "hoàn tiền", "giao sai", "sai hàng", "sai đồ", 
      "thiếu đồ", "thiếu hàng", "giao thiếu", "làm ăn", "tại sao", "shop làm sai",
      "giao nhầm", "không đúng", "thiếu 1", "sai size", "thêu sai", "bảng tên sai",
      "đợi lâu", "chưa nhận", "bức xúc", "đánh giá xấu", "report", "báo shopee"
    ], 
    weight: 10.0 // Heavy weighting triggers classification instantly
  }
};

/**
 * Classify customer message intent
 */
export function classifyIntent(text: string, threshold: number): { intent: string; confidence: number; matched_keywords: string[] } {
  const normText = text.trim().toLowerCase();
  let bestIntent = "other";
  let bestScore = 0;
  let matchedKeywords: string[] = [];

  Object.keys(INTENT_KEYWORDS).forEach((intent) => {
    const list = INTENT_KEYWORDS[intent].keywords;
    const weight = INTENT_KEYWORDS[intent].weight;

    const matches: string[] = [];
    list.forEach((kw) => {
      if (normText.includes(kw)) {
        matches.push(kw);
      }
    });

    const score = matches.length * weight;
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
      matchedKeywords = matches;
    }
  });

  const confidence = bestScore > 0 ? Math.min(1.0, bestScore) : 0.0;

  if (bestScore > 0 && confidence >= threshold) {
    return {
      intent: bestIntent,
      confidence: confidence,
      matched_keywords: matchedKeywords,
    };
  }

  return {
    intent: "other",
    confidence: 0.0,
    matched_keywords: [],
  };
}

/**
 * Keyword match score mapping helper function
 */
export function calculateKeywordScore(templateKeywords: string, messageText: string): number {
  const keywordsList = templateKeywords.split(",").map((k) => k.trim().toLowerCase());
  const messageLower = messageText.toLowerCase();

  const matched = keywordsList.filter((k) => messageLower.includes(k));
  if (keywordsList.length === 0) return 0;

  return (matched.length / keywordsList.length) * 10; // Normalize 0 - 10
}

/**
 * Find the best active matching template
 */
export function matchTemplate(intent: string, channel: string, messageText: string, templates: Template[]): { found: boolean; template: Template | null; score: number } {
  const activeTpls = templates.filter((t) => 
    t.status === "active" && 
    (t.channel === channel || t.channel === "all")
  );

  const intentMatched = activeTpls.filter((t) => t.intent === intent);

  if (intentMatched.length === 0) {
    return { found: false, template: null, score: 0 };
  }

  const scored = intentMatched.map((tpl) => {
    const keywordScore = calculateKeywordScore(tpl.keywords, messageText);
    const score = keywordScore * tpl.priority;
    return { template: tpl, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.template.priority - a.template.priority;
  });

  return {
    found: true,
    template: scored[0].template,
    score: scored[0].score,
  };
}

/**
 * Substitute variables in the template text
 */
export function renderReply(templateText: string, variables: Record<string, string | number>): string {
  let output = templateText;
  Object.keys(variables).forEach((key) => {
    const placeholder = `{${key}}`;
    const val = variables[key] !== undefined && variables[key] !== null ? String(variables[key]) : "";
    output = output.replaceAll(placeholder, val);
  });
  return output;
}

/**
 * Run decision logic and return detailed result flow
 */
export function decideAction(
  payload: PancakePayload,
  templates: Template[],
  recipients: Recipient[],
  intentThreshold: number
): DecisionResult {
  const text = payload.message.text;
  const channel = payload.channel;
  const hasMedia = payload.message.has_media;
  const customerName = payload.customer.name;

  const product = payload.product || { name: "", SKU: "", price: 0, size: "", stock: 0 };

  // 1. Classify Intent
  const intentResult = classifyIntent(text, intentThreshold);

  // 2. Decision Logic
  let decision: "auto_reply" | "transferred_to_sale" = "transferred_to_sale";
  let reason = "";
  let matched: { found: boolean; template: Template | null; score: number } | null = null;
  let replyText: string | null = null;

  if (hasMedia) {
    reason = "Tin nhắn chứa hình ảnh/video (Quy tắc R9)";
  } else if (intentResult.intent === "complaint") {
    reason = "Ý định khiếu nại của khách hàng (Quy tắc R3)";
  } else {
    matched = matchTemplate(intentResult.intent, channel, text, templates);
    if (!matched.found) {
      reason = "Không tìm thấy kịch bản phù hợp (Quy tắc R6)";
    } else if (matched.template!.auto_reply !== "YES") {
      reason = "Mẫu kịch bản yêu cầu duyệt thủ công (auto_reply = NO)";
    } else {
      decision = "auto_reply";
      replyText = renderReply(matched.template!.reply_template, {
        customer_name: customerName,
        product_name: product.name,
        SKU: product.SKU,
        size: product.size,
        price: product.price,
        stock: product.stock
      });
    }
  }

  if (decision === "auto_reply") {
    return {
      status: "auto_reply",
      action: "auto_reply",
      intent: intentResult.intent,
      confidence: intentResult.confidence,
      matchedKeywords: intentResult.matched_keywords,
      templateUsed: matched?.template,
      score: matched?.score,
      replyText,
      reason: "Gửi tự động thành công qua Pancake API"
    };
  }

  // Handle transfer to sale alert routing
  const activeSale = recipients.find((r) => r.status === "active" && r.role === "sale");
  const saleName = activeSale ? activeSale.name : "Sale trực ca";
  const saleZalo = activeSale ? activeSale.zalo_id : "090xxxxxxx";

  const zaloAlertMsg = `⚠️ CẦN XỬ LÝ TIN NHẮN\nKhách: ${customerName}\nKênh: ${channel}\nNội dung: ${text || "[Không có văn bản]"}\nÝ định: ${intentResult.intent}\nLý do: ${reason}\nLink: https://pancake.vn/chat/${payload.conversation_id}`;

  return {
    status: "transferred_to_sale",
    action: "sale_required",
    intent: intentResult.intent,
    confidence: intentResult.confidence,
    matchedKeywords: intentResult.matched_keywords,
    templateUsed: matched?.template || null,
    score: matched?.score || 0,
    replyText: null,
    reason,
    sale_info: {
      reason,
      alert_to: "Zalo",
      assigned_sale: saleName,
      zalo_payload: {
        recipient: saleZalo,
        message: zaloAlertMsg
      }
    }
  };
}
