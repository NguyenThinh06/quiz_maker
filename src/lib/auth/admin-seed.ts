import bcrypt from "bcryptjs";
import { prisma, Role } from "@/lib/db/prisma";

export async function ensureDefaultAdmin() {
  const adminEmail = "thinh@admin.com";
  const adminPasswordRaw = "01102006";
  const hashedPassword = await bcrypt.hash(adminPasswordRaw, 10);

  const existing = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existing) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        username: "thinh_admin",
        name: "Quản trị viên Thịnh",
        password: hashedPassword,
        role: Role.ADMIN,
        emailVerified: new Date(),
      },
    });
    console.log("[AdminSeed] Đã tạo tài khoản admin mặc định: thinh@admin.com");
  } else {
    // Cập nhật lại mật khẩu và role nếu cần
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        role: Role.ADMIN,
        password: hashedPassword,
        emailVerified: existing.emailVerified || new Date(),
        username: existing.username || "thinh_admin",
      },
    });
  }
}
