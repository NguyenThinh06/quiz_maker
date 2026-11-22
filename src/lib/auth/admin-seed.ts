import bcrypt from "bcryptjs";
import { prisma, Role } from "@/lib/db/prisma";

export async function ensureDefaultAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPasswordRaw = process.env.ADMIN_PASSWORD?.trim();
  const adminUsername =
    process.env.ADMIN_USERNAME?.trim() ||
    (adminEmail ? adminEmail.split("@")[0] : undefined);
  const adminName = process.env.ADMIN_NAME?.trim() || "Quản trị viên";

  // Nếu không cấu hình biến môi trường ADMIN_EMAIL và ADMIN_PASSWORD, không tự động tạo tài khoản
  if (!adminEmail || !adminPasswordRaw) {
    return;
  }

  const existing = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existing) {
    const hashedPassword = await bcrypt.hash(adminPasswordRaw, 10);
    await prisma.user.create({
      data: {
        email: adminEmail,
        username: adminUsername,
        name: adminName,
        password: hashedPassword,
        role: Role.ADMIN,
        emailVerified: new Date(),
      },
    });
    console.log(`[AdminSeed] Đã khởi tạo tài khoản admin: ${adminEmail}`);
  } else if (existing.role !== Role.ADMIN) {
    // Chỉ cấp quyền ADMIN nếu tài khoản chưa có quyền, tuyệt đối không can thiệp mật khẩu người dùng
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        role: Role.ADMIN,
      },
    });
  }
}
