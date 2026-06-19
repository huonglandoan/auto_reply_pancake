import { google } from "googleapis";
import type { Template, Recipient } from "./types";

// In-memory caching variables
let templatesCache: Template[] | null = null;
let recipientsCache: Recipient[] | null = null;
let cacheTimestamp = 0;

function getSheetsClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const keyFilePath = process.env.GOOGLE_SERVICE_ACCOUNT_PATH;

  if (!keyFilePath && (!email || !privateKey)) {
    return null;
  }

  try {
    let auth;
    if (keyFilePath) {
      auth = new google.auth.GoogleAuth({
        keyFile: keyFilePath,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });
    } else {
      const formattedKey = privateKey!.replace(/\\n/g, "\n");
      auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: email,
          private_key: formattedKey,
        },
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });
    }
    return google.sheets({ version: "v4", auth });
  } catch (error) {
    console.error("Lỗi khi khởi tạo Google Sheets Client:", error);
    return null;
  }
}

/**
 * Check if the current cache is still valid (5 minutes)
 */
function isCacheValid(cacheMinutes: number): boolean {
  if (cacheTimestamp === 0) return false;
  const now = Date.now();
  const cacheLimit = cacheMinutes * 60 * 1000;
  return now - cacheTimestamp < cacheLimit;
}

/**
 * Fetch Reply Templates from Google Sheet (Tab: 'Reply Templates')
 */
export async function readReplyTemplates(sheetId: string, cacheMinutes = 5): Promise<Template[]> {
  if (isCacheValid(cacheMinutes) && templatesCache) {
    console.log("Sử dụng Google Sheets templates từ Cache.");
    return templatesCache;
  }

  const sheets = getSheetsClient();
  if (!sheets) {
    console.warn("Chưa cấu hình Google Sheets API. Dùng dữ liệu giả lập.");
    return [];
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: "'Reply Templates'!A2:H", // A=intent, B=keywords, C=reply_template, D=channel, E=auto_reply, F=priority, G=status, H=note
    });

    const rows = response.data.values || [];
    const templates: Template[] = rows.map((row, index) => ({
      id: index + 1,
      intent: row[0] || "other",
      keywords: row[1] || "",
      reply_template: row[2] || "",
      channel: row[3] || "all",
      auto_reply: (row[4] || "YES") as "YES" | "NO",
      priority: parseInt(row[5]) || 5,
      status: (row[6] || "active") as "active" | "inactive",
      note: row[7] || "",
    }));

    templatesCache = templates;
    cacheTimestamp = Date.now();
    return templates;
  } catch (error) {
    console.error("Lỗi khi đọc Reply Templates từ Sheet:", error);
    // Return cache as a fallback if present
    if (templatesCache) {
      console.log("Trả về templates từ Cache cũ làm dự phòng.");
      return templatesCache;
    }
    throw error;
  }
}

/**
 * Fetch Recipient Config from Google Sheet (Tab: 'Recipient Config')
 */
export async function readRecipientConfig(sheetId: string, cacheMinutes = 5): Promise<Recipient[]> {
  if (isCacheValid(cacheMinutes) && recipientsCache) {
    return recipientsCache;
  }

  const sheets = getSheetsClient();
  if (!sheets) {
    console.warn("Chưa cấu hình Google Sheets API. Dùng cấu hình người nhận mặc định.");
    return [];
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: "'Recipient Config'!A2:F", // A=role, B=name, C=zalo_id, D=email, E=alert_type, F=status
    });

    const rows = response.data.values || [];
    const recipients: Recipient[] = rows.map((row, index) => ({
      id: index + 1,
      role: (row[0] || "sale") as "sale" | "owner" | "developer",
      name: row[1] || "",
      zalo_id: row[2] || "",
      email: row[3] || "",
      alert_type: (row[4] || "transfer") as "transfer" | "complaint" | "error" | "all",
      status: (row[5] || "active") as "active" | "inactive",
    }));

    recipientsCache = recipients;
    return recipients;
  } catch (error) {
    console.error("Lỗi khi đọc Recipient Config từ Sheet:", error);
    if (recipientsCache) {
      return recipientsCache;
    }
    throw error;
  }
}

/**
 * Write a minimal process log entry (Tab: 'Minimal Log')
 */
export async function appendMinimalLog(sheetId: string, log: {
  timestamp: string;
  channel: string;
  conversation_id: string;
  customer_message: string;
  intent: string;
  template_used: string;
  action: string;
  status: string;
}) {
  const sheets = getSheetsClient();
  if (!sheets) {
    console.log("Google Sheets offline. Skip ghi Minimal Log vào Sheet:", log);
    return;
  }

  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: "'Minimal Log'!A:H", // timestamp, channel, conversation_id, customer_message, intent, template_used, action, status
      valueInputOption: "RAW",
      requestBody: {
        values: [
          [
            log.timestamp,
            log.channel,
            log.conversation_id,
            log.customer_message,
            log.intent,
            log.template_used,
            log.action,
            log.status,
          ],
        ],
      },
    });
  } catch (error) {
    console.error("Lỗi khi ghi Minimal Log vào Sheet:", error);
  }
}

/**
 * Write a system error log entry (Tab: 'System Error Log')
 */
export async function appendErrorLog(sheetId: string, errorDetail: {
  timestamp: string;
  component: string;
  error_message: string;
  payload_snippet?: string;
}) {
  const sheets = getSheetsClient();
  if (!sheets) {
    console.log("Google Sheets offline. Skip ghi System Error Log vào Sheet:", errorDetail);
    return;
  }

  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: "'System Error Log'!A:D", // timestamp, component, error_message, payload_snippet
      valueInputOption: "RAW",
      requestBody: {
        values: [
          [
            errorDetail.timestamp,
            errorDetail.component,
            errorDetail.error_message,
            errorDetail.payload_snippet || "",
          ],
        ],
      },
    });
  } catch (error) {
    console.error("Lỗi khi ghi System Error Log vào Sheet:", error);
  }
}
