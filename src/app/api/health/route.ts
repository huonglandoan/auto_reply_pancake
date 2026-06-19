/* ==========================================================================
   API ROUTE: /api/health
   GET — Kiểm tra trạng thái hoạt động của backend services
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const timestamp = new Date().toISOString();

  // Check Google Sheets connection
  const hasSheetConfig = !!(
    process.env.GOOGLE_SHEET_ID &&
    (process.env.GOOGLE_SERVICE_ACCOUNT_PATH ||
      (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY))
  );

  // Check Pancake config
  const hasPancakeConfig = !!(process.env.PANCAKE_API_KEY && process.env.PANCAKE_API_URL);

  // Check Zalo config
  const hasZaloConfig = !!process.env.ZALO_ACCESS_TOKEN;

  const services = {
    google_sheets: {
      configured: hasSheetConfig,
      status: hasSheetConfig ? "connected" : "not_configured",
    },
    pancake_api: {
      configured: hasPancakeConfig,
      status: hasPancakeConfig ? "configured" : "not_configured",
    },
    zalo_oa: {
      configured: hasZaloConfig,
      status: hasZaloConfig ? "configured" : "not_configured",
    },
  };

  const allConfigured = hasSheetConfig && hasPancakeConfig && hasZaloConfig;

  return NextResponse.json({
    status: "ok",
    mode: process.env.NODE_ENV || "development",
    timestamp,
    version: process.env.npm_package_version || "1.0.0",
    services,
    overall: allConfigured ? "fully_configured" : "partial_config",
    uptime: process.uptime ? Math.floor(process.uptime()) : 0,
  });
}
