"use client";

import React from "react";
import { PancakePayload, DecisionResult } from "@/lib/simulator";
import TraceDetailsFlow from "./TraceDetailsFlow";

interface PancakeDataTabProps {
  webhookStreamData: PancakePayload[];
  activeTrace: DecisionResult | null;
  activePayload: PancakePayload | null;
  onSelectWebhook: (item: PancakePayload) => void;
}

export default function PancakeDataTab({
  webhookStreamData,
  activeTrace,
  activePayload,
  onSelectWebhook,
}: PancakeDataTabProps) {
  return (
    <div className="simulator-layout">
      {/* Left side: Webhook receiver stream */}
      <div className="sim-left card">
        <div className="stream-header-info" style={{ marginTop: 0 }}>
          <span className="pulse-indicator"></span>
          <span className="stream-status-lbl">Hệ thống tiếp nhận Webhook (LIVE)</span>
          <span className="stream-action-lbl">
            Chọn một yêu cầu webhook dưới đây để xem phân tích chi tiết tự động bên phải
          </span>
        </div>
        <div className="webhook-stream-list" id="webhook-stream-list">
          {webhookStreamData.length === 0 ? (
            <div className="text-center font-muted py-4">Chưa nhận được webhook nào.</div>
          ) : (
            webhookStreamData.map((item, index) => {
              const time = new Date(item.message.timestamp).toLocaleTimeString();
              const isSelected = activePayload?.conversation_id === item.conversation_id;
              const isActiveClass = isSelected ? "active" : "";

              // Determine processed result styles
              let statusClass = "";
              let badgeText = "Chờ xử lý";
              let badgeClass = "";

              // We store the resolved actions in a map or trace state in page.tsx
              // Wait, let's see: we can look inside the item's processed_action if it exists
              const processedAction = (item as any).processed_action;
              if (processedAction === "auto_reply") {
                statusClass = "processed";
                badgeText = "Auto Reply";
                badgeClass = "reply";
              } else if (processedAction === "transferred_to_sale") {
                statusClass = "transferred";
                badgeText = "Chuyển Sale";
                badgeClass = "sale";
              }

              // Icon based on channel
              let iconClass = "chat-3";
              if (item.channel === "facebook") iconClass = "facebook-circle";
              else if (item.channel === "tiktok") iconClass = "video";
              else if (item.channel === "shopee") iconClass = "shopping-bag-3";

              return (
                <div
                  key={item.conversation_id || index}
                  className={`webhook-stream-item ${isActiveClass} ${statusClass}`}
                  onClick={() => onSelectWebhook(item)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="stream-item-top">
                    <span
                      className="stream-item-user"
                      style={{
                        fontWeight: 700,
                        color: "var(--text-main)",
                        fontSize: "13.5px",
                      }}
                    >
                      <i
                        className="ri-user-line"
                        style={{
                          color: "var(--color-purple)",
                          fontSize: "14px",
                          marginRight: "4px",
                        }}
                      ></i>{" "}
                      {item.customer.name}
                    </span>
                    <span className="stream-item-time">{time}</span>
                  </div>
                  <div
                    className="stream-item-body"
                    style={{
                      fontStyle: "italic",
                      margin: "6px 0 8px 0",
                      color: "var(--text-main)",
                    }}
                  >
                    &quot;{item.message.text || "[Tệp đính kèm / Media]"}&quot;
                  </div>
                  <div className="stream-item-bottom">
                    <span
                      className="stream-item-channel-sub"
                      style={{
                        fontWeight: 700,
                        fontSize: "10px",
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <i className={`ri-${iconClass}-line`} style={{ color: "var(--color-purple)", fontSize: "12px" }}></i>{" "}
                      {item.channel}
                    </span>
                    <span className={`stream-item-badge ${badgeClass}`}>{badgeText}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right side: Tracing component */}
      <TraceDetailsFlow trace={activeTrace} payload={activePayload} />
    </div>
  );
}
