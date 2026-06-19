import { NextResponse } from "next/server";
import type { Template, Recipient, PancakePayload } from "@/lib/types";
import { decideAction } from "@/lib/simulator";
import { readReplyTemplates, readRecipientConfig, appendMinimalLog, appendErrorLog } from "@/lib/sheets";
import { verifyWebhookSignature, sendPancakeMessage } from "@/lib/pancake";
import { sendZaloSaleAlert } from "@/lib/zalo";

// Fallback presets if sheet is not connected or fails
const FALLBACK_TEMPLATES: Template[] = [
  {
    id: 1,
    intent: "price",
    keywords: "giá, bao nhiêu, tiền, price",
    reply_template: "Dạ {customer_name} ơi, sản phẩm {product_name} hiện có giá là {price}đ ạ. Anh/chị cho em xin địa chỉ nhận hàng để em check phí ship cho mình nhé!",
    channel: "all",
    auto_reply: "YES",
    priority: 8,
    status: "active",
  },
  {
    id: 2,
    intent: "size",
    keywords: "size, M, L, XL, XXL, số đo",
    reply_template: "Dạ mẫu {product_name} bên em đang sẵn size {size} ạ. {customer_name} có thể cho em xin số đo chiều cao và cân nặng để em tư vấn size vừa vặn nhất cho mình nha.",
    channel: "all",
    auto_reply: "YES",
    priority: 7,
    status: "active",
  },
  {
    id: 3,
    intent: "stock",
    keywords: "còn, còn hàng, hết hàng, tồn",
    reply_template: "Dạ sản phẩm {product_name} size {size} hiện tại trong kho còn {stock} cái ạ. Mình tranh thủ đặt hàng sớm kẻo hết hàng nha {customer_name}!",
    channel: "all",
    auto_reply: "YES",
    priority: 8,
    status: "active",
  },
];

const FALLBACK_RECIPIENTS: Recipient[] = [
  {
    id: 1,
    role: "sale",
    name: "Sale Trực Ca",
    zalo_id: "0912345678",
    alert_type: "transfer",
    status: "active",
  },
];

export async function POST(req: Request) {
  const timestamp = new Date().toISOString();
  let bodyText = "";
  
  try {
    bodyText = await req.text();
    const payload = JSON.parse(bodyText) as PancakePayload;

    // 1. Validate Payload Structure
    if (
      !payload.event ||
      !payload.conversation_id ||
      !payload.channel ||
      !payload.message ||
      payload.message.text === undefined ||
      !payload.message.timestamp
    ) {
      console.warn("Webhook payload không hợp lệ:", payload);
      return NextResponse.json(
        { error: "INVALID_PAYLOAD", message: "Missing required fields" },
        { status: 400 }
      );
    }

    // 2. Validate HMAC signature (Optional, enabled via env)
    const signatureSecret = process.env.PANCAKE_SIGNATURE_SECRET;
    if (signatureSecret) {
      const sigHeader = req.headers.get("X-Pancake-Signature");
      const isValid = verifyWebhookSignature(sigHeader, bodyText, signatureSecret);
      if (!isValid) {
        return NextResponse.json({ error: "UNAUTHORIZED", message: "Invalid signature" }, { status: 401 });
      }
    }

    // 3. Extract environment config
    const sheetId = process.env.GOOGLE_SHEET_ID || "";
    const pancakeUrl = process.env.PANCAKE_API_URL || "https://api.pancake.vn";
    const pancakeKey = process.env.PANCAKE_API_KEY || "";
    const zaloToken = process.env.ZALO_ACCESS_TOKEN || "";
    const threshold = parseFloat(process.env.INTENT_THRESHOLD || "0.70");
    const maxRetry = parseInt(process.env.MAX_RETRY_COUNT || "3");

    // 4. Retrieve Templates & Recipients from Sheet or fallback
    let templates = FALLBACK_TEMPLATES;
    let recipients = FALLBACK_RECIPIENTS;

    if (sheetId) {
      try {
        const sheetTemplates = await readReplyTemplates(sheetId);
        if (sheetTemplates && sheetTemplates.length > 0) {
          templates = sheetTemplates;
        }
      } catch (err) {
        console.warn("Không đọc được templates từ Google Sheet. Sử dụng cấu hình mặc định.");
        await appendErrorLog(sheetId, {
          timestamp,
          component: "Google Sheets - Templates Reader",
          error_message: String(err),
          payload_snippet: bodyText.slice(0, 200),
        });
      }

      try {
        const sheetRecipients = await readRecipientConfig(sheetId);
        if (sheetRecipients && sheetRecipients.length > 0) {
          recipients = sheetRecipients;
        }
      } catch (err) {
        console.warn("Không đọc được recipients từ Google Sheet. Sử dụng cấu hình mặc định.");
      }
    }

    // 5. Run Decision Core Engine
    const decision = decideAction(payload, templates, recipients, threshold);

    // 6. Action Execution (Pancake message send or Zalo Alert)
    let executionStatus = "success";
    let finalAction = decision.status;

    if (decision.status === "auto_reply" && decision.replyText) {
      // TC-D02: Cut reply if it exceeds 2000 chars
      let finalReplyText = decision.replyText;
      if (finalReplyText.length > 2000) {
        console.warn(`Tin nhắn tự động vượt quá 2000 ký tự (Dài: ${finalReplyText.length}). Tiến hành cắt bớt cho cuộc hội thoại: ${payload.conversation_id}`);
        finalReplyText = finalReplyText.substring(0, 1997) + "...";
        decision.replyText = finalReplyText; // update it so the log records the truncated version
      }

      // Auto Reply Route
      const sendOk = await sendPancakeMessage(
        pancakeUrl,
        pancakeKey,
        payload.conversation_id,
        payload.channel,
        finalReplyText,
        maxRetry
      );

      if (!sendOk) {
        // Fallback: If auto-reply fails after retries, escalate to transfer sale alert!
        console.warn(`Gửi tin nhắn Pancake thất bại. Chuyển tiếp Sale cho Conv: ${payload.conversation_id}`);
        finalAction = "transferred_to_sale";
        executionStatus = "pancake_send_failed";

        // Write system error log
        if (sheetId) {
          await appendErrorLog(sheetId, {
            timestamp,
            component: "Pancake Message Sender",
            error_message: `Gửi tin nhắn tự động thất bại sau ${maxRetry} lần thử.`,
            payload_snippet: bodyText.slice(0, 200),
          });
        }

        // Trigger Zalo Alert
        const activeSale = recipients.find((r) => r.status === "active" && r.role === "sale");
        const alertTarget = activeSale?.zalo_id || "090xxxxxxx";
        const alertName = activeSale?.name || "Sale trực ca";
        const escalateMsg = `⚠️ LỖI GỬI TIN TỰ ĐỘNG & CẦN SALE CAN THIỆP\nKhách: ${payload.customer.name}\nKênh: ${payload.channel}\nNội dung: ${payload.message.text}\nÝ định: ${decision.intent}\nLỗi: Không gửi được tin tự động lên Pancake sau ${maxRetry} lần thử.\nLink: https://pancake.vn/chat/${payload.conversation_id}`;
        
        const zaloOk = await sendZaloSaleAlert(zaloToken, alertTarget, escalateMsg);
        if (!zaloOk && sheetId) {
          await appendErrorLog(sheetId, {
            timestamp,
            component: "Zalo Escalate Alert",
            error_message: `Gửi tin cảnh báo lỗi leo thang tới Zalo ID ${alertTarget} thất bại.`,
            payload_snippet: escalateMsg,
          });
        }

        // Override decision outcome details
        decision.status = "transferred_to_sale";
        decision.reason = "Không gửi được tin tự động lên Pancake (Retry Exhausted)";
        decision.sale_info = {
          reason: decision.reason,
          alert_to: "Zalo",
          assigned_sale: alertName,
          zalo_payload: {
            recipient: alertTarget,
            message: escalateMsg,
          },
        };
      }
    } else {
      // Transfer to Sale Route
      if (decision.sale_info) {
        const alertRecipient = decision.sale_info.zalo_payload.recipient;
        const alertMsg = decision.sale_info.zalo_payload.message;
        
        const alertOk = await sendZaloSaleAlert(zaloToken, alertRecipient, alertMsg);
        if (!alertOk) {
          executionStatus = "zalo_alert_failed";
          if (sheetId) {
            await appendErrorLog(sheetId, {
              timestamp,
              component: "Zalo Alert Sender",
              error_message: `Gửi tin cảnh báo Zalo tới ${alertRecipient} thất bại.`,
              payload_snippet: alertMsg,
            });
          }
        }
      }
    }

    // 7. Write Logs to Sheet
    if (sheetId) {
      await appendMinimalLog(sheetId, {
        timestamp,
        channel: payload.channel,
        conversation_id: payload.conversation_id,
        customer_message: payload.message.text,
        intent: decision.intent,
        template_used: decision.templateUsed
          ? `#${decision.templateUsed.id} (${decision.templateUsed.intent})`
          : "N/A",
        action: finalAction,
        status: executionStatus === "success" ? "success" : executionStatus,
      });
    }

    // 8. Respond JSON Output
    const responsePayload =
      finalAction === "auto_reply"
        ? {
            status: "success",
            conversation_id: payload.conversation_id,
            action: "auto_reply",
            reply: {
              text: decision.replyText,
              message_id: "reply_" + Math.random().toString(36).substring(2, 11),
              timestamp,
            },
            sale_info: null,
          }
        : {
            status: "transferred_to_sale",
            conversation_id: payload.conversation_id,
            action: "sale_required",
            reply: null,
            sale_info: decision.sale_info
              ? {
                  reason: decision.sale_info.reason,
                  alert_to: decision.sale_info.alert_to,
                  assigned_sale: decision.sale_info.assigned_sale,
                  zalo_payload: decision.sale_info.zalo_payload,
                }
              : null,
          };

    return NextResponse.json(responsePayload, { status: 200 });

  } catch (error) {
    console.error("Lỗi xử lý webhook Pancake backend:", error);
    
    // Fallback: system error response
    return NextResponse.json(
      {
        status: "error",
        conversation_id: "N/A",
        action: "sale_required",
        reply: null,
        error: "INTERNAL_SERVER_ERROR",
        message: String(error),
      },
      { status: 500 }
    );
  }
}
