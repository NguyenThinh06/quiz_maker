import bcrypt from "bcryptjs";
import { prisma, Role } from "@/lib/db/prisma";

export async function ensureDefaultAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || "thinh@admin.com")
    .trim()
    .toLowerCase();
  const adminPasswordRaw = process.env.ADMIN_PASSWORD || "01102006";

  const existing = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existing) {
    const hashedPassword = await bcrypt.hash(adminPasswordRaw, 10);
    await prisma.user.create({
      data: {
        email: adminEmail,
        username: "thinh_admin",
        name: "Quản trị viên",
        password: hashedPassword,
        role: Role.ADMIN,
        emailVerified: new Date(),
      },
    });
    console.log(`[AdminSeed] Đã tạo tài khoản admin mặc định: ${adminEmail}`);
  } else if (existing.role !== Role.ADMIN) {
    // Chỉ cập nhật quyền admin nếu tài khoản chưa có vai trò admin, không tự ý ghi đè mật khẩu
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        role: Role.ADMIN,
      },
    });
  }
}
