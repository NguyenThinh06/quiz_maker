import { Resend } from "resend";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[Resend] Chưa cấu hình RESEND_API_KEY.");
    return null;
  }
  return new Resend(apiKey);
}

export async function sendOtpEmail(toEmail: string, otpCode: string) {
  try {
    const resend = getResendClient();
    if (!resend) {
      return {
        success: false,
        error: "Chưa cấu hình RESEND_API_KEY trên môi trường chạy.",
      };
    }

    let fromAddress = process.env.EMAIL_FROM?.trim() || "onboarding@resend.dev";
    if (fromAddress && !fromAddress.includes("@")) {
      fromAddress = `Quiz Maker <noreply@${fromAddress}>`;
    }

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [toEmail],
      subject: `[Quiz Maker] Mã xác thực đăng ký tài khoản: ${otpCode}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 3px solid #000; background-color: #FFFDF0; box-shadow: 6px 6px 0px #000;">
          <h1 style="font-size: 24px; font-weight: 900; text-transform: uppercase; margin-bottom: 8px; color: #000;">QUIZ MAKER</h1>
          <p style="font-size: 14px; font-weight: 600; color: #333; margin-bottom: 20px;">Xác nhận địa chỉ email của bạn để hoàn tất đăng ký tài khoản.</p>
          
          <div style="background-color: #FFE600; border: 2px solid #000; padding: 20px; text-align: center; margin: 24px 0; box-shadow: 4px 4px 0px #000;">
            <p style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px 0; color: #000;">Mã OTP của bạn:</p>
            <span style="font-size: 36px; font-weight: 900; letter-spacing: 6px; color: #000;">${otpCode}</span>
          </div>

          <p style="font-size: 13px; color: #555; line-height: 1.5;">Mã xác thực có hiệu lực trong vòng <strong>10 phút</strong>. Vui lòng không chia sẻ mã này với bất kỳ ai.</p>
          <hr style="border: none; border-top: 2px solid #000; margin: 24px 0;" />
          <p style="font-size: 11px; color: #777;">Nếu bạn không yêu cầu đăng ký tài khoản này, vui lòng bỏ qua email.</p>
        </div>
      `,
    });

    if (error) {
      console.error("[Resend] Lỗi gửi email:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err) {
    console.error("[Resend] Ngoại lệ khi gửi email:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Lỗi gửi email không xác định",
    };
  }
}
