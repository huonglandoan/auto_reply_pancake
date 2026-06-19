"use client";

import React, { useMemo } from "react";
import { LogEntry } from "@/lib/simulator";

interface LogsTabProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export default function LogsTab({ logs, onClearLogs }: LogsTabProps) {
  // Compute log stats
  const stats = useMemo(() => {
    const total = logs.length;
    const autoCount = logs.filter((l) => l.action === "auto_reply").length;
    const saleCount = logs.filter((l) => l.action === "transferred_to_sale").length;
    const errorCount = logs.filter((l) => l.status === "error" || l.status === "fail" || l.action === "system_error").length;
    const autoRate = total > 0 ? Math.round((autoCount / total) * 100) : 0;

    return {
      total,
      autoRate,
      saleCount,
      errorCount,
    };
  }, [logs]);

  // Display logs reverse chronological order
  const displayLogs = useMemo(() => {
    return [...logs].reverse();
  }, [logs]);

  return (
    <>
      {/* Metric logs cards */}
      <div className="logs-metrics-row">
        <div className="mini-card text-center">
          <span className="mini-title">Logs Giả Lập</span>
          <span className="mini-val" id="logs-count-total">
            {stats.total}
          </span>
        </div>
        <div className="mini-card text-center">
          <span className="mini-title">Tỷ Lệ Auto-Reply</span>
          <span className="mini-val text-green" id="logs-count-auto">
            {stats.autoRate}%
          </span>
        </div>
        <div className="mini-card text-center">
          <span className="mini-title">Chuyển tiếp Sale</span>
          <span className="mini-val text-orange" id="logs-count-sale">
            {stats.saleCount}
          </span>
        </div>
        <div className="mini-card text-center">
          <span className="mini-title">Lỗi hệ thống</span>
          <span className="mini-val text-red" id="logs-count-error">
            {stats.errorCount}
          </span>
        </div>
      </div>

      <div className="card mt-4">
        <div className="card-header space-between">
          <h3>Nhật ký vận hành tối thiểu (Minimal Log)</h3>
          <div className="header-actions">
            <button
              className="btn btn-sm btn-outline text-red"
              id="btn-clear-logs"
              onClick={() => {
                if (confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử nhật ký hoạt động?")) {
                  onClearLogs();
                }
              }}
            >
              <i className="ri-delete-bin-line"></i> Xóa tất cả log
            </button>
          </div>
        </div>

        <div className="table-container">
          <table id="logs-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Kênh</th>
                <th>Conversation ID</th>
                <th style={{ width: "25%" }}>Tin nhắn của khách</th>
                <th>Intent phát hiện</th>
                <th>Mẫu sử dụng</th>
                <th>Hành động thực hiện</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {displayLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center font-muted">
                    Chưa có nhật ký nào được ghi nhận. Hãy chạy giả lập tin nhắn.
                  </td>
                </tr>
              ) : (
                displayLogs.map((l, index) => {
                  const time = new Date(l.timestamp).toLocaleTimeString();
                  return (
                    <tr key={index}>
                      <td>
                        <span className="font-muted">{time}</span>
                      </td>
                      <td>
                        <span className="badge">{l.channel}</span>
                      </td>
                      <td>
                        <code>{l.conversation_id}</code>
                      </td>
                      <td className="font-muted" title={l.customer_message}>
                        {l.customer_message || "[Không có văn bản]"}
                      </td>
                      <td>
                        <span className="badge font-weight-600">{l.intent}</span>
                      </td>
                      <td>
                        <span className="font-muted">{l.template_used}</span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            l.action === "auto_reply" ? "success" : "warning"
                          }`}
                        >
                          {l.action}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            l.status === "success" || l.status === "ok" ? "success" : "danger"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
