import crypto from "crypto";

// Sleep helper function
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Verify HMAC Pancake Webhook signature
 */
export function verifyWebhookSignature(
  signatureHeader: string | null,
  bodyText: string,
  secretKey: string
): boolean {
  if (!signatureHeader || !secretKey) {
    return false;
  }
  try {
    const computedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(bodyText)
      .digest("hex");
    return computedSignature === signatureHeader;
  } catch (error) {
    console.error("Lỗi xác minh chữ ký Pancake:", error);
    return false;
  }
}

/**
 * Post response message back to Pancake API with retry configuration
 */
export async function sendPancakeMessage(
  pancakeUrl: string,
  pancakeKey: string,
  conversationId: string,
  channel: string,
  text: string,
  maxRetry = 3
): Promise<boolean> {
  const endpoint = `${pancakeUrl}/conversations/${conversationId}/messages`;
  
  // Retry delay intervals
  const retryIntervals = [2000, 5000, 10000]; // 2s, 5s, 10s

  for (let attempt = 1; attempt <= maxRetry; attempt++) {
    try {
      console.log(`Gửi tin nhắn Pancake (Lần thử ${attempt}/${maxRetry}) - Conv: ${conversationId}`);
      
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${pancakeKey}`,
        },
        body: JSON.stringify({
          channel,
          message: { text },
        }),
      });

      if (response.ok) {
        console.log("Gửi tin nhắn lên Pancake thành công!");
        return true;
      }

      const errMsg = await response.text();
      console.warn(`Pancake API trả về lỗi: ${response.status} - ${errMsg}`);

    } catch (error) {
      console.error(`Lỗi kết nối Pancake API ở lần thử ${attempt}:`, error);
    }

    if (attempt < maxRetry) {
      const delay = retryIntervals[attempt - 1] || 3000;
      console.log(`Đang chờ ${delay}ms trước khi thử lại...`);
      await sleep(delay);
    }
  }

  console.error("Đã thử gửi tin nhắn lên Pancake tối đa nhưng đều thất bại.");
  return false;
}
