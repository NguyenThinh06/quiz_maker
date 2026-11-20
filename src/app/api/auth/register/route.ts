import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma, Role } from "@/lib/db/prisma";
import { generateAndSaveOtp } from "@/services/otp.service";
import { sendOtpEmail } from "@/lib/email";

const registerSchema = z.object({
  email: z.string().trim().email("Email không đúng định dạng."),
  username: z
    .string()
    .trim()
    .min(3, "Username phải có ít nhất 3 ký tự.")
    .max(20, "Username tối đa 20 ký tự.")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username chỉ được chứa chữ cái, số và dấu gạch dưới (_).",
    ),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const { email, username, password } = result.data;
    const normalizedEmail = email.toLowerCase();
    const normalizedUsername = username.toLowerCase();

    // 1. Kiểm tra username đã bị dùng chưa
    const existingUsername = await prisma.user.findFirst({
      where: {
        username: { equals: normalizedUsername, mode: "insensitive" },
        NOT: { email: normalizedEmail },
      },
    });

    if (existingUsername) {
      return NextResponse.json(
        { error: "Username này đã được sử dụng. Vui lòng chọn username khác." },
        { status: 400 },
      );
    }

    // 2. Kiểm tra email đã tồn tại chưa
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.emailVerified) {
      return NextResponse.json(
        {
          error: "Email này đã được đăng ký và kích hoạt. Vui lòng đăng nhập.",
        },
        { status: 400 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Tạo hoặc cập nhật tài khoản chưa verify
    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          username: normalizedUsername,
          name: username,
          password: hashedPassword,
        },
      });
    } else {
      await prisma.user.create({
        data: {
          email: normalizedEmail,
          username: normalizedUsername,
          name: username,
          password: hashedPassword,
          role: Role.USER,
          emailVerified: null,
        },
      });
    }

    // 4. Sinh OTP và gửi qua Resend
    const otp = await generateAndSaveOtp(normalizedEmail);
    const emailRes = await sendOtpEmail(normalizedEmail, otp);

    if (!emailRes.success) {
      console.warn(
        `[Register] Không gửi được email OTP tới ${normalizedEmail}: ${emailRes.error}`,
      );
      return NextResponse.json({
        success: true,
        devOtp: otp,
        message:
          "Do tài khoản Resend chưa gắn tên miền riêng nên chỉ gửi được tới email chủ. Mã OTP thử nghiệm của bạn đã được tạo sẵn để xác nhận ngay.",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Mã xác thực OTP đã được gửi về email của bạn.",
    });
  } catch (error) {
    console.error("[Register Error]", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi trong quá trình đăng ký. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
