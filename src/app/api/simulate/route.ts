/* ==========================================================================
   API ROUTE: /api/simulate
   POST — Chạy giả lập quyết định với payload input từ dashboard
   Dùng bởi tab "Giả lập Pancake" và tab "Dữ liệu Pancake"
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";
import { verifyDashboardAuth } from "@/lib/auth";
import { decideAction } from "@/lib/simulator";
import { readReplyTemplates, readRecipientConfig } from "@/lib/sheets";
import { DEFAULT_TEMPLATES, DEFAULT_RECIPIENTS } from "@/lib/defaults";
import type { PancakePayload } from "@/lib/types";

// POST /api/simulate
export async function POST(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  try {
    const body = await req.json();
    const payload = body.payload as PancakePayload;
    const customThreshold = body.threshold as number | undefined;

    // Validate minimal payload
    if (!payload || !payload.message || !payload.channel || !payload.customer) {
      return NextResponse.json(
        { error: "INVALID_PAYLOAD", message: "Thiếu các trường bắt buộc trong payload" },
        { status: 400 }
      );
    }

    const sheetId = process.env.GOOGLE_SHEET_ID || "";
    const threshold =
      customThreshold ?? parseFloat(process.env.INTENT_THRESHOLD || "0.70");

    // Load templates and recipients (Sheet > fallback)
    let templates = DEFAULT_TEMPLATES;
    let recipients = DEFAULT_RECIPIENTS;

    if (sheetId) {
      try {
        const sheetTemplates = await readReplyTemplates(sheetId);
        if (sheetTemplates.length > 0) templates = sheetTemplates;
      } catch {
        console.warn("Simulate: dùng default templates (Sheet không khả dụng)");
      }
      try {
        const sheetRecipients = await readRecipientConfig(sheetId);
        if (sheetRecipients.length > 0) recipients = sheetRecipients;
      } catch {
        console.warn("Simulate: dùng default recipients (Sheet không khả dụng)");
      }
    }

    // Run core decision engine
    const decision = decideAction(payload, templates, recipients, threshold);

    return NextResponse.json({
      success: true,
      decision,
      metadata: {
        threshold,
        templates_count: templates.length,
        recipients_count: recipients.length,
        source: sheetId ? "google_sheet" : "local_default",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "SIMULATION_ERROR", message: String(err) },
      { status: 500 }
    );
  }
}
