import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { generateAndSaveOtp } from "@/services/otp.service";
import { sendOtpEmail } from "@/lib/email";

const resendSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = resendSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Email không hợp lệ." },
        { status: 400 },
      );
    }

    const { email } = result.data;
    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản với email này." },
        { status: 404 },
      );
    }

    if (user.emailVerified) {
      return NextResponse.json(
        {
          error: "Tài khoản này đã được xác thực trước đó. Vui lòng đăng nhập.",
        },
        { status: 400 },
      );
    }

    const otp = await generateAndSaveOtp(normalizedEmail);
    const emailRes = await sendOtpEmail(normalizedEmail, otp);

    if (!emailRes.success) {
      console.error("[Resend OTP Email Error]:", emailRes.error);
      return NextResponse.json(
        {
          error:
            "Không thể gửi lại mã OTP: " +
            (emailRes.error ||
              "Lỗi dịch vụ email. Vui lòng kiểm tra lại cấu hình."),
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Đã gửi lại mã OTP thành công. Vui lòng kiểm tra hộp thư.",
    });
  } catch (error) {
    console.error("[Resend OTP Error]", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi gửi lại mã OTP." },
      { status: 500 },
    );
  }
}
