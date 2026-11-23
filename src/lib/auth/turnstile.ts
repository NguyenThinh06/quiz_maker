export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string,
): Promise<{ success: boolean; error?: string }> {
  // Ưu tiên secret key từ biến môi trường.
  // Trong môi trường development hoặc test nếu chưa cấu hình secret key, dùng Cloudflare dummy secret key.
  const secretKey =
    process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY ||
    (process.env.NODE_ENV !== "production"
      ? "1x0000000000000000000000000000000AA"
      : "");

  if (!secretKey) {
    console.error(
      "[Turnstile] CLOUDFLARE_TURNSTILE_SECRET_KEY chưa được cấu hình.",
    );
    return {
      success: false,
      error: "Dịch vụ xác thực bảo vệ (CAPTCHA) chưa được cấu hình.",
    };
  }

  if (!token || typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      error:
        "Vui lòng hoàn thành xác thực bảo vệ (CAPTCHA) trước khi tiếp tục.",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secretKey);
    formData.append("response", token.trim());
    if (remoteIp) {
      formData.append("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    const data = (await res.json()) as {
      success: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      console.warn("[Turnstile] Verification failed:", data["error-codes"]);
      return {
        success: false,
        error: "Xác thực bảo vệ không thành công. Vui lòng thử lại.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("[Turnstile] Verification error:", error);
    return {
      success: false,
      error: "Lỗi kết nối khi xác thực CAPTCHA. Vui lòng thử lại sau.",
    };
  }
}
