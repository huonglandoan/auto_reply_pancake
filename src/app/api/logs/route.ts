/* ==========================================================================
   API ROUTE: /api/logs
   GET    — Lấy danh sách log (từ Google Sheet hoặc in-memory)
   POST   — Thêm một log entry mới
   DELETE — Xóa toàn bộ logs (clear all)
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";
import { verifyDashboardAuth } from "@/lib/auth";
import { appendMinimalLog } from "@/lib/sheets";
import type { LogEntry } from "@/lib/types";

// In-memory log store (hỗ trợ đọc/ghi khi không có Sheet)
let inMemoryLogs: LogEntry[] = [];

// GET /api/logs?limit=50&channel=shopee&intent=price
export async function GET(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get("limit") || "100");
  const channelFilter = searchParams.get("channel") || "";
  const intentFilter = searchParams.get("intent") || "";
  const actionFilter = searchParams.get("action") || "";

  let filtered = [...inMemoryLogs];

  if (channelFilter) {
    filtered = filtered.filter((l) => l.channel === channelFilter);
  }
  if (intentFilter) {
    filtered = filtered.filter((l) => l.intent === intentFilter);
  }
  if (actionFilter) {
    filtered = filtered.filter((l) => l.action === actionFilter);
  }

  // Sort newest first then limit
  filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  filtered = filtered.slice(0, limit);

  const stats = {
    total: inMemoryLogs.length,
    auto_reply: inMemoryLogs.filter((l) => l.action === "auto_reply").length,
    transferred_to_sale: inMemoryLogs.filter((l) => l.action === "transferred_to_sale").length,
    system_error: inMemoryLogs.filter((l) => l.action === "system_error").length,
  };

  return NextResponse.json({ logs: filtered, stats, returned: filtered.length });
}

// POST /api/logs — Append new log entry
export async function POST(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  try {
    const body = (await req.json()) as LogEntry;

    if (!body.timestamp || !body.channel || !body.conversation_id || !body.action) {
      return NextResponse.json(
        { error: "INVALID_BODY", message: "Thiếu trường bắt buộc: timestamp, channel, conversation_id, action" },
        { status: 400 }
      );
    }

    // Store in memory
    inMemoryLogs.push(body);
    if (inMemoryLogs.length > 1000) {
      inMemoryLogs = inMemoryLogs.slice(-1000); // Keep last 1000 entries
    }

    // Append to Google Sheet nếu có
    const sheetId = process.env.GOOGLE_SHEET_ID || "";
    if (sheetId) {
      try {
        await appendMinimalLog(sheetId, {
          timestamp: body.timestamp,
          channel: body.channel,
          conversation_id: body.conversation_id,
          customer_message: body.customer_message,
          intent: body.intent,
          template_used: body.template_used,
          action: body.action,
          status: body.status,
        });
      } catch (err) {
        console.warn("Ghi log vào Sheet thất bại (đã lưu vào memory):", err);
      }
    }

    return NextResponse.json({ success: true, log: body });
  } catch (err) {
    return NextResponse.json(
      { error: "PARSE_ERROR", message: String(err) },
      { status: 400 }
    );
  }
}

// DELETE /api/logs — Clear all logs
export async function DELETE(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  const count = inMemoryLogs.length;
  inMemoryLogs = [];

  return NextResponse.json({ success: true, cleared: count });
}
