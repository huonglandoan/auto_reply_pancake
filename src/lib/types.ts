/* ==========================================================================
   PANCAKE AUTO-REPLY SYSTEM — SHARED TYPE DEFINITIONS
   Tất cả types dùng chung giữa frontend và backend đều định nghĩa ở đây.
   ========================================================================== */

export interface Template {
  id: number;
  intent: string;
  keywords: string;
  reply_template: string;
  channel: string;
  auto_reply: "YES" | "NO";
  priority: number;
  status: "active" | "inactive";
  note?: string;
}

export interface Recipient {
  id: number;
  role: "sale" | "owner" | "developer";
  name: string;
  zalo_id: string;
  email?: string;
  alert_type: "transfer" | "complaint" | "error" | "all";
  status: "active" | "inactive";
}

export interface LogEntry {
  timestamp: string;
  channel: string;
  conversation_id: string;
  customer_message: string;
  intent: string;
  template_used: string;
  action: "auto_reply" | "transferred_to_sale" | "system_error";
  status: string;
}

export interface Product {
  name: string;
  SKU: string;
  price: number;
  size: string;
  stock: number;
}

export interface PancakePayload {
  event: string;
  conversation_id: string;
  channel: string;
  customer: {
    id: string;
    name: string;
  };
  message: {
    text: string;
    timestamp: string;
    message_id: string;
    has_media: boolean;
  };
  product?: Product | null;
}

export interface DecisionResult {
  status: "auto_reply" | "transferred_to_sale";
  action: "auto_reply" | "sale_required";
  intent: string;
  confidence: number;
  matchedKeywords: string[];
  templateUsed?: Template | null;
  score?: number;
  replyText?: string | null;
  reason: string;
  sale_info?: {
    reason: string;
    alert_to: string;
    assigned_sale: string;
    zalo_payload: {
      recipient: string;
      message: string;
    };
  } | null;
}

export interface AppConfig {
  pancakeUrl: string;
  pancakeKey: string;
  zaloToken: string;
  googleSheetId: string;
  intentThreshold: number;
  cacheMinutes: number;
  maxRetry: number;
  isMock: boolean;
}

export interface SystemStats {
  totalProcessed: number;
  autoReplied: number;
  transferredToSale: number;
  errors: number;
  channels: {
    shopee: number;
    tiktok: number;
    zalo: number;
    facebook: number;
  };
}
