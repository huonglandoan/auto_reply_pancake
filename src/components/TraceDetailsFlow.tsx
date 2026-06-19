"use client";

import React from "react";
import { DecisionResult, PancakePayload, INTENT_KEYWORDS } from "@/lib/simulator";

interface TraceDetailsFlowProps {
  trace: DecisionResult | null;
  payload: PancakePayload | null;
}

export default function TraceDetailsFlow({ trace, payload }: TraceDetailsFlowProps) {
  if (!trace || !payload) {
    return (
      <div className="sim-right card" id="sim-right-panel">
        <div className="card-header space-between">
          <h3>Chi tiết Xử lý Tự động</h3>
          <span className="status-badge">Đang chờ tin nhắn...</span>
        </div>
        <div className="card-body trace-container">
          <div className="empty-trace" id="empty-trace-msg">
            <i className="ri-terminal-box-line"></i>
            <p>Nhập tin nhắn hoặc chọn webhook bên trái để kiểm tra luồng logic của hệ thống.</p>
          </div>
        </div>
      </div>
    );
  }

  const {
    status,
    intent,
    confidence,
    matchedKeywords,
    templateUsed,
    score = 0,
    replyText,
    reason,
    sale_info,
  } = trace;

  const text = payload.message.text;
  const channel = payload.channel;
  const convId = payload.conversation_id;
  const hasMedia = payload.message.has_media;
  const customerName = payload.customer.name;
  const product = payload.product || { name: "", SKU: "", price: 0, size: "", stock: 0 };

  // Determine intent badge styles
  let step2Class = "success";
  let step2StatusText = intent;
  if (intent === "complaint") {
    step2Class = "warning";
    step2StatusText = "Khiếu nại";
  } else if (intent === "other") {
    step2Class = "danger";
    step2StatusText = "Không xác định";
  }

  // Outcome badge
  const outcomeBadgeClass = status === "auto_reply" ? "status-badge success" : "status-badge warning";
  const outcomeBadgeText = status === "auto_reply" ? "Tự động phản hồi (200 OK)" : "Đã chuyển Sale (Transferred)";

  // Format the output JSON
  const outputJson =
    status === "auto_reply"
      ? {
          status: "success",
          conversation_id: convId,
          action: "auto_reply",
          reply: {
            text: replyText,
            message_id: "reply_" + Math.random().toString(36).substring(2, 11),
            timestamp: new Date().toISOString(),
          },
          sale_info: null,
          log_id: "log_" + Math.random().toString(36).substring(2, 11),
        }
      : {
          status: "transferred_to_sale",
          conversation_id: convId,
          action: "sale_required",
          reply: null,
          sale_info: sale_info
            ? {
                reason: sale_info.reason,
                alert_to: sale_info.alert_to,
                assigned_sale: sale_info.assigned_sale,
                zalo_payload: sale_info.zalo_payload,
              }
            : {
                reason,
                alert_to: "Zalo",
                assigned_sale: "Sale trực ca",
                zalo_payload: {
                  recipient: "090xxxxxxx",
                  message: `⚠️ CẦN XỬ LÝ TIN NHẮN\nKhách: ${customerName}\nKênh: ${channel}\nÝ định: ${intent}\nLý do: ${reason}`,
                },
              },
          log_id: "log_" + Math.random().toString(36).substring(2, 11),
        };

  // Channel icon mapping
  const channelIconMap: Record<string, string> = {
    facebook: "facebook-circle",
    tiktok: "video",
    shopee: "shopping-bag-3",
    zalo: "chat-3",
  };
  const channelIcon = channelIconMap[channel] || "chat-3";

  // Channel color mapping
  const channelColorMap: Record<string, string> = {
    facebook: "#1877f2",
    tiktok: "#ff0050",
    shopee: "#ee4d2d",
    zalo: "#0068ff",
  };
  const channelColor = channelColorMap[channel] || "var(--color-purple)";

  const msgTime = new Date(payload.message.timestamp).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="sim-right card" id="sim-right-panel" style={{ height: "100%" }}>
      <div className="card-header space-between" style={{ flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h3 style={{ margin: 0 }}>Chi tiết Xử lý Tự động</h3>
          {/* Customer + Channel identity bar */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontWeight: 700, fontSize: "13px", color: "var(--text-main)" }}>
              <i className="ri-user-line" style={{ color: "var(--color-purple)" }}></i>
              {customerName}
            </span>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: "4px",
              background: channelColor + "22", color: channelColor,
              border: `1px solid ${channelColor}55`,
              borderRadius: "6px", padding: "2px 8px", fontSize: "11px", fontWeight: 700,
              textTransform: "uppercase"
            }}>
              <i className={`ri-${channelIcon}-line`}></i>
              {channel}
            </span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              <i className="ri-time-line" style={{ marginRight: "3px" }}></i>{msgTime}
            </span>
          </div>
        </div>
        <span className={outcomeBadgeClass} id="sim-outcome-badge">
          {outcomeBadgeText}
        </span>
      </div>
      <div className="card-body trace-container" style={{ overflowY: "auto", maxHeight: "calc(100vh - 220px)" }}>
        {/* Trace Flow Timeline */}
        <div className="trace-flow" id="trace-flow" style={{ display: "flex", flexDirection: "column" }}>
          
          {/* STEP 1 */}
          <div className="trace-step success" id="trace-step-1">
            <div className="step-marker">
              <div className="step-num-icon">
                <i className="ri-file-list-2-line"></i>
              </div>
              <div className="step-line"></div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4>Bước 1: Validate Payload Webhook Pancake</h4>
                <span className="step-status success">Khớp</span>
              </div>
              <div className="step-details" id="trace-step-1-details" style={{ wordBreak: "break-all" }}>
                Payload JSON hợp lệ.
                <br />
                Kênh: <code className="trace-var">{channel}</code> | Conversation: <code className="trace-var">{convId}</code>
                <br />
                Tin nhắn: <code>&quot;{text || "[Không có nội dung]"}&quot;</code>
                {hasMedia && <span className="badge badge-sm status-badge danger" style={{ marginLeft: "6px" }}>Có Media</span>}
              </div>
            </div>
          </div>

          {/* STEP 2 */}
          <div className={`trace-step ${step2Class}`} id="trace-step-2">
            <div className="step-marker">
              <div className="step-num-icon">
                <i className="ri-cpu-line"></i>
              </div>
              <div className="step-line"></div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4>Bước 2: Phân loại ý định (Classify Intent)</h4>
                <span className={`step-status ${step2Class}`} id="trace-step-2-status">
                  {step2StatusText}
                </span>
              </div>
              <div className="step-details" id="trace-step-2-details">
                Nội dung chuẩn hóa: <code>&quot;{text.trim().toLowerCase()}&quot;</code>
                <br />
                Ý định khớp cao nhất: <code className="trace-var">{intent}</code> (Độ tin cậy:{" "}
                <code className="trace-val">{confidence.toFixed(2)}</code>)
                <br />
                {matchedKeywords.length > 0 && (
                  <>
                    Từ khóa khớp: <code>{matchedKeywords.join(", ")}</code>
                    <br />
                  </>
                )}
                
                {/* Intent Bars */}
                <div className="intent-bars-container mt-2">
                  {Object.keys(INTENT_KEYWORDS).map((k) => {
                    const normText = text.trim().toLowerCase();
                    const list = INTENT_KEYWORDS[k].keywords;
                    const matches = list.filter((kw) => normText.includes(kw));
                    const scoreVal = matches.length * INTENT_KEYWORDS[k].weight;
                    const percent = scoreVal > 0 ? Math.min(100, Math.max(10, scoreVal * 10)) : 0;
                    const isWinner = k === intent;

                    return (
                      <div key={k} className="intent-bar-row">
                        <span className="intent-bar-lbl">{k}</span>
                        <div className="intent-bar-bg">
                          <div
                            className={`intent-bar-fill ${isWinner ? "active" : ""}`}
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                        <span className="intent-bar-score">{scoreVal.toFixed(1)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3 */}
          <div className={`trace-step ${hasMedia || intent === "complaint" ? "warning" : templateUsed ? "success" : "danger"}`} id="trace-step-3">
            <div className="step-marker">
              <div className="step-num-icon">
                <i className="ri-git-merge-line"></i>
              </div>
              <div className="step-line"></div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4>Bước 3: Đối chiếu mẫu kịch bản trả lời</h4>
                <span
                  className={`step-status ${
                    hasMedia || intent === "complaint"
                      ? "warning"
                      : templateUsed
                      ? "success"
                      : "danger"
                  }`}
                  id="trace-step-3-status"
                >
                  {hasMedia
                    ? "Bỏ qua"
                    : intent === "complaint"
                    ? "Bỏ qua kịch bản"
                    : templateUsed
                    ? "Khớp kịch bản"
                    : "Không tìm thấy"}
                </span>
              </div>
              <div className="step-details" id="trace-step-3-details">
                {hasMedia ? (
                  "Hội thoại chứa file đính kèm hình ảnh/video. Theo quy tắc R9, bỏ qua bước tìm mẫu kịch bản và chuyển tiếp trực tiếp cho Sale trực ca."
                ) : intent === "complaint" ? (
                  "Ý định là khiếu nại (complaint). Theo quy tắc R3, không đối chiếu mẫu tự động để tránh phản hồi sai lệch pháp lý. Chuyển tiếp Sale."
                ) : templateUsed ? (
                  <>
                    Tìm thấy mẫu kịch bản thích hợp:
                    <br />
                    Mẫu ID: <code className="trace-var">#{templateUsed.id}</code> (Kênh:{" "}
                    <code className="trace-var">{templateUsed.channel}</code>)
                    <br />
                    Ưu tiên: <code className="trace-val">{templateUsed.priority}</code> | Điểm tính toán:{" "}
                    <code className="trace-val">{score.toFixed(1)}</code>
                    <br />
                    Nội dung mẫu: <code className="font-muted">&quot;{templateUsed.reply_template}&quot;</code>
                  </>
                ) : (
                  `Không tìm thấy kịch bản nào có trạng thái 'active' phù hợp cho ý định ${intent} trên kênh ${channel}. Chuyển Sale.`
                )}
              </div>
            </div>
          </div>

          {/* STEP 4 */}
          <div className={`trace-step ${hasMedia || intent === "complaint" || !templateUsed ? "warning" : "success"}`} id="trace-step-4">
            <div className="step-marker">
              <div className="step-num-icon">
                <i className="ri-font-size-2"></i>
              </div>
              <div className="step-line"></div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4>Bước 4: Thay thế biến (Variable Substitution)</h4>
                <span
                  className={`step-status ${
                    hasMedia || intent === "complaint" || !templateUsed ? "warning" : "success"
                  }`}
                  id="trace-step-4-status"
                >
                  {hasMedia || intent === "complaint" || !templateUsed ? "Bỏ qua" : "Thành công"}
                </span>
              </div>
              <div className="step-details" id="trace-step-4-details">
                {hasMedia || intent === "complaint" || !templateUsed ? (
                  "Bỏ qua thay thế biến do cuộc hội thoại đã được xác định chuyển cho Sale."
                ) : (
                  <>
                    Tiến hành thay thế các biến:
                    <br />
                    <code>{"{customer_name}"}</code> &rarr; <code className="trace-val">&quot;{customerName}&quot;</code>
                    <br />
                    {product.name && (
                      <>
                        <code>{"{product_name}"}</code> &rarr;{" "}
                        <code className="trace-val">&quot;{product.name}&quot;</code>
                        <br />
                      </>
                    )}
                    {product.price > 0 && (
                      <>
                        <code>{"{price}"}</code> &rarr;{" "}
                        <code className="trace-val">&quot;{product.price}&quot;</code>
                        <br />
                      </>
                    )}
                    Nội dung hoàn chỉnh:
                    <br />
                    <strong style={{ color: "#fff", display: "block", marginTop: "4px" }}>
                      &quot;{replyText}&quot;
                    </strong>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* STEP 5 */}
          <div className={`trace-step ${status === "auto_reply" ? "success" : "warning"}`} id="trace-step-5">
            <div className="step-marker">
              <div className="step-num-icon">
                <i className="ri-question-answer-line"></i>
              </div>
              <div className="step-line"></div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4>Bước 5: Quyết định gửi và Ghi Log</h4>
                <span className={`step-status ${status === "auto_reply" ? "success" : "warning"}`} id="trace-step-5-status">
                  {status === "auto_reply" ? "Gửi tự động" : "Chuyển tiếp Sale"}
                </span>
              </div>
              <div className="step-details" id="trace-step-5-details">
                {status === "auto_reply" ? (
                  <>
                    Kịch bản cho phép tự động gửi (<code>auto_reply = YES</code>).
                    <br />
                    Gửi API Pancake thành công. Đã ghi log tối thiểu (<strong>Minimal Log</strong>).
                  </>
                ) : (
                  <>
                    Lý do: <strong>{reason}</strong>.
                    <br />
                    Kích hoạt luồng chuyển tiếp Sale.
                    <br />
                    Đã gửi tin cảnh báo Zalo đến:{" "}
                    <strong>
                      {sale_info?.assigned_sale || "Sale trực ca"} (
                      {sale_info?.zalo_payload?.recipient || "090xxxxxxx"})
                    </strong>
                    .
                  </>
                )}
              </div>
            </div>
          </div>

          {/* STEP 6 */}
          <div className="trace-step" id="trace-step-6">
            <div className="step-marker">
              <div className="step-num-icon" id="trace-step-6-icon">
                <i className="ri-check-line"></i>
              </div>
            </div>
            <div className="step-body">
              <div className="step-header">
                <h4 id="trace-step-6-title">
                  {status === "auto_reply"
                    ? "Tin nhắn phản hồi qua Pancake API"
                    : "Nội dung cảnh báo gửi đến Zalo của Sale"}
                </h4>
              </div>
              <div className="step-details">
                <div className="code-block-wrapper">
                  <pre className="json-code" id="trace-sim-output-json">
                    {JSON.stringify(outputJson, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
