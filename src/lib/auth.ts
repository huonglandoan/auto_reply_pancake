/* ==========================================================================
   PANCAKE AUTO-REPLY SYSTEM — AUTH MIDDLEWARE HELPER
   Xác thực API key cho internal routes (dashboard -> backend)
   ========================================================================== */

import { NextRequest, NextResponse } from "next/server";

/**
 * Verify the internal API key from request headers.
 * Dashboard frontend gửi key qua header: X-Dashboard-Key
 * Key được set trong env: DASHBOARD_API_KEY
 * Nếu chưa cấu hình key thì skip (dev mode).
 */
export function verifyDashboardAuth(req: NextRequest): { ok: boolean; error?: NextResponse } {
  const dashboardKey = process.env.DASHBOARD_API_KEY;

  // No key configured → allow all (dev/localhost mode)
  if (!dashboardKey) {
    return { ok: true };
  }

  const authHeader = req.headers.get("X-Dashboard-Key");
  if (!authHeader || authHeader !== dashboardKey) {
    return {
      ok: false,
      error: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Invalid or missing X-Dashboard-Key header" },
        { status: 401 }
      ),
    };
  }

  return { ok: true };
}

/**
 * Check if the request is from localhost (dev mode bypass)
 */
export function isLocalhostRequest(req: NextRequest): boolean {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const remoteAddr = req.headers.get("x-real-ip");
  const host = req.headers.get("host") || "";

  if (host.includes("localhost") || host.includes("127.0.0.1")) return true;
  if (forwardedFor === "127.0.0.1" || remoteAddr === "127.0.0.1") return true;
  return false;
}
