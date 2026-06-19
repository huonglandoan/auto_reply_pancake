/* ==========================================================================
   API ROUTE: /api/templates
   GET  — Lấy danh sách templates (từ Google Sheet hoặc fallback)
   POST — Thêm/cập nhật template (ghi vào Sheet nếu có, fallback lưu local)
   DELETE — Xóa template theo id
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";
import { verifyDashboardAuth } from "@/lib/auth";
import { readReplyTemplates } from "@/lib/sheets";
import { DEFAULT_TEMPLATES } from "@/lib/defaults";
import type { Template } from "@/lib/types";

// In-memory store (fallback khi không có Google Sheets)
let localTemplates: Template[] | null = null;

function getLocalTemplates(): Template[] {
  if (!localTemplates) {
    localTemplates = [...DEFAULT_TEMPLATES];
  }
  return localTemplates;
}

// GET /api/templates
export async function GET(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  const sheetId = process.env.GOOGLE_SHEET_ID || "";

  if (sheetId) {
    try {
      const sheetTemplates = await readReplyTemplates(sheetId);
      if (sheetTemplates.length > 0) {
        return NextResponse.json({ source: "google_sheet", templates: sheetTemplates });
      }
    } catch (err) {
      console.warn("Không đọc được templates từ Sheet, dùng fallback:", err);
    }
  }

  // Fallback: local/default templates
  return NextResponse.json({
    source: "local_default",
    templates: getLocalTemplates(),
  });
}

// POST /api/templates — Upsert (add or update) one template
export async function POST(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  try {
    const body = (await req.json()) as Template;

    if (!body.id || !body.intent || !body.reply_template) {
      return NextResponse.json(
        { error: "INVALID_BODY", message: "Thiếu các trường bắt buộc: id, intent, reply_template" },
        { status: 400 }
      );
    }

    // Update local store
    const list = getLocalTemplates();
    const idx = list.findIndex((t) => t.id === body.id);
    if (idx >= 0) {
      list[idx] = body;
    } else {
      list.push(body);
    }
    localTemplates = [...list];

    // TODO: Optionally write-back to Google Sheet (append/update row)
    // Currently read-only from Sheet; edits stored in memory/localStorage on frontend

    return NextResponse.json({ success: true, template: body });
  } catch (err) {
    return NextResponse.json(
      { error: "PARSE_ERROR", message: String(err) },
      { status: 400 }
    );
  }
}

// DELETE /api/templates?id=<number>
export async function DELETE(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  const { searchParams } = new URL(req.url);
  const id = parseInt(searchParams.get("id") || "0");

  if (!id) {
    return NextResponse.json(
      { error: "MISSING_ID", message: "Thiếu tham số id trong query string" },
      { status: 400 }
    );
  }

  const list = getLocalTemplates();
  const before = list.length;
  localTemplates = list.filter((t) => t.id !== id);

  if (localTemplates.length === before) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Không tìm thấy template với id=${id}` },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, deleted_id: id });
}
