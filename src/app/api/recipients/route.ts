/* ==========================================================================
   API ROUTE: /api/recipients
   GET    — Lấy danh sách người nhận (Sale/Owner) từ Sheet hoặc fallback
   POST   — Thêm/cập nhật người nhận
   DELETE — Xóa người nhận theo id
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";
import { verifyDashboardAuth } from "@/lib/auth";
import { readRecipientConfig } from "@/lib/sheets";
import { DEFAULT_RECIPIENTS } from "@/lib/defaults";
import type { Recipient } from "@/lib/types";

// In-memory store (fallback khi không có Google Sheets)
let localRecipients: Recipient[] | null = null;

function getLocalRecipients(): Recipient[] {
  if (!localRecipients) {
    localRecipients = [...DEFAULT_RECIPIENTS];
  }
  return localRecipients;
}

// GET /api/recipients
export async function GET(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  const sheetId = process.env.GOOGLE_SHEET_ID || "";

  if (sheetId) {
    try {
      const sheetRecipients = await readRecipientConfig(sheetId);
      if (sheetRecipients.length > 0) {
        return NextResponse.json({ source: "google_sheet", recipients: sheetRecipients });
      }
    } catch (err) {
      console.warn("Không đọc được recipients từ Sheet, dùng fallback:", err);
    }
  }

  return NextResponse.json({
    source: "local_default",
    recipients: getLocalRecipients(),
  });
}

// POST /api/recipients — Upsert one recipient
export async function POST(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  try {
    const body = (await req.json()) as Recipient;

    if (!body.id || !body.role || !body.name || !body.zalo_id) {
      return NextResponse.json(
        { error: "INVALID_BODY", message: "Thiếu các trường bắt buộc: id, role, name, zalo_id" },
        { status: 400 }
      );
    }

    const list = getLocalRecipients();
    const idx = list.findIndex((r) => r.id === body.id);
    if (idx >= 0) {
      list[idx] = body;
    } else {
      list.push(body);
    }
    localRecipients = [...list];

    return NextResponse.json({ success: true, recipient: body });
  } catch (err) {
    return NextResponse.json(
      { error: "PARSE_ERROR", message: String(err) },
      { status: 400 }
    );
  }
}

// DELETE /api/recipients?id=<number>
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

  const list = getLocalRecipients();
  const before = list.length;
  localRecipients = list.filter((r) => r.id !== id);

  if (localRecipients.length === before) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Không tìm thấy recipient với id=${id}` },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, deleted_id: id });
}
