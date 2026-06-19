/* ==========================================================================
   API ROUTE: /api/config
   GET  — Lấy config hệ thống (chỉ trả về safe fields, không secret)
   POST — Cập nhật config hệ thống
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";
import { verifyDashboardAuth } from "@/lib/auth";
import { DEFAULT_CONFIG } from "@/lib/defaults";
import type { AppConfig } from "@/lib/types";

// In-memory config store
let runtimeConfig: AppConfig = { ...DEFAULT_CONFIG };

// Các trường nhạy cảm sẽ được ẩn bớt trong response
function sanitizeConfig(cfg: AppConfig) {
  return {
    ...cfg,
    // Mask các API keys trong response GET để không lộ qua network
    pancakeKey: cfg.pancakeKey ? `${cfg.pancakeKey.slice(0, 8)}...` : "",
    zaloToken: cfg.zaloToken ? `${cfg.zaloToken.slice(0, 8)}...` : "",
  };
}

// GET /api/config — Trả về config đang hoạt động (masked secrets)
export async function GET(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  // Ưu tiên env vars hơn runtime config
  const configFromEnv: Partial<AppConfig> = {
    pancakeUrl: process.env.PANCAKE_API_URL || runtimeConfig.pancakeUrl,
    googleSheetId: process.env.GOOGLE_SHEET_ID || runtimeConfig.googleSheetId,
    intentThreshold: parseFloat(process.env.INTENT_THRESHOLD || String(runtimeConfig.intentThreshold)),
    maxRetry: parseInt(process.env.MAX_RETRY_COUNT || String(runtimeConfig.maxRetry)),
    cacheMinutes: parseInt(process.env.SHEET_CACHE_MINUTES || String(runtimeConfig.cacheMinutes)),
  };

  const mergedConfig = { ...runtimeConfig, ...configFromEnv };

  return NextResponse.json({
    config: sanitizeConfig(mergedConfig),
    env_overrides: {
      pancakeUrl: !!process.env.PANCAKE_API_URL,
      googleSheetId: !!process.env.GOOGLE_SHEET_ID,
      pancakeKey: !!process.env.PANCAKE_API_KEY,
      zaloToken: !!process.env.ZALO_ACCESS_TOKEN,
      intentThreshold: !!process.env.INTENT_THRESHOLD,
    },
    isMock: runtimeConfig.isMock,
  });
}

// POST /api/config — Cập nhật config runtime (không persist qua restart)
export async function POST(req: NextRequest) {
  const auth = verifyDashboardAuth(req);
  if (!auth.ok) return auth.error!;

  try {
    const body = (await req.json()) as Partial<AppConfig>;

    // Validate threshold
    if (body.intentThreshold !== undefined) {
      if (body.intentThreshold < 0.1 || body.intentThreshold > 1.0) {
        return NextResponse.json(
          { error: "INVALID_THRESHOLD", message: "intentThreshold phải nằm trong khoảng 0.1 đến 1.0" },
          { status: 400 }
        );
      }
    }

    // Validate maxRetry
    if (body.maxRetry !== undefined) {
      if (body.maxRetry < 1 || body.maxRetry > 10) {
        return NextResponse.json(
          { error: "INVALID_MAX_RETRY", message: "maxRetry phải nằm trong khoảng 1 đến 10" },
          { status: 400 }
        );
      }
    }

    // Merge updates
    runtimeConfig = { ...runtimeConfig, ...body };

    return NextResponse.json({
      success: true,
      config: sanitizeConfig(runtimeConfig),
      message: "Cập nhật cấu hình runtime thành công! (Sẽ reset khi khởi động lại server)",
    });
  } catch (err) {
    return NextResponse.json(
      { error: "PARSE_ERROR", message: String(err) },
      { status: 400 }
    );
  }
}
