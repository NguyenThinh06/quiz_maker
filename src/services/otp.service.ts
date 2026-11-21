import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";

export async function generateAndSaveOtp(email: string): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  // Sinh mã 6 chữ số ngẫu nhiên an toàn bằng CSPRNG (crypto.randomInt)
  const otp = crypto.randomInt(100000, 1000000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

  // Xóa token cũ của email này nếu có
  await prisma.verificationToken.deleteMany({
    where: { identifier: normalizedEmail },
  });

  // Lưu token mới
  await prisma.verificationToken.create({
    data: {
      identifier: normalizedEmail,
      token: otp,
      expires,
    },
  });

  return otp;
}

export async function verifyOtpToken(
  email: string,
  otp: string,
): Promise<{ valid: boolean; message?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const record = await prisma.verificationToken.findFirst({
    where: {
      identifier: normalizedEmail,
      token: otp.trim(),
    },
  });

  if (!record) {
    return { valid: false, message: "Mã OTP không chính xác." };
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.deleteMany({
      where: { identifier: normalizedEmail },
    });
    return {
      valid: false,
      message: "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.",
    };
  }

  // Xóa token sau khi xác thực thành công
  await prisma.verificationToken.deleteMany({
    where: { identifier: normalizedEmail },
  });

  return { valid: true };
}
