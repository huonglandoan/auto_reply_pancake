/**
 * Send Zalo OA Alert message to Sale / Owner recipient
 */
export async function sendZaloSaleAlert(
  zaloToken: string,
  recipientZaloId: string,
  messageText: string
): Promise<boolean> {
  if (!zaloToken || zaloToken.includes("zalo_oa_token") || !recipientZaloId) {
    console.log(`[MOCK ZALO ALERT] Gửi tới ${recipientZaloId}:\n${messageText}`);
    return true;
  }

  const endpoint = "https://openapi.zalo.me/v3.0/oa/message/transaction";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        access_token: zaloToken,
      },
      body: JSON.stringify({
        recipient: {
          user_id: recipientZaloId,
        },
        message: {
          text: messageText,
        },
      }),
    });

    if (response.ok) {
      console.log(`Đã gửi cảnh báo Zalo thành công đến Sale ID: ${recipientZaloId}`);
      return true;
    }

    const errorBody = await response.text();
    console.error(`Gửi cảnh báo Zalo thất bại: Status ${response.status} - ${errorBody}`);
    return false;
  } catch (error) {
    console.error("Lỗi kết nối Zalo API:", error);
    return false;
  }
}
