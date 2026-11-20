import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyOtpToken } from "@/services/otp.service";

const verifySchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  otp: z.string().trim().length(6, "Mã OTP phải có đúng 6 chữ số."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = verifySchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const { email, otp } = result.data;
    const normalizedEmail = email.toLowerCase();

    // 1. Kiểm tra OTP
    const verification = await verifyOtpToken(normalizedEmail, otp);
    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.message || "Mã OTP không hợp lệ." },
        { status: 400 },
      );
    }

    // 2. Kích hoạt tài khoản
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản với email này." },
        { status: 404 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Xác thực email thành công! Bạn có thể đăng nhập ngay bây giờ.",
    });
  } catch (error) {
    console.error("[Verify OTP Error]", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi xác thực mã OTP." },
      { status: 500 },
    );
  }
}
