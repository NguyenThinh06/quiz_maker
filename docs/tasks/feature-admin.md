# feature/admin

## Spec

- Mục tiêu: Xây dựng bảng điều khiển quản trị viên (`/admin`) cho phép xem danh sách toàn bộ người dùng, số lượng thư viện, lượt thi và thao tác khóa/mở khóa tài khoản người dùng (`isBlocked`).
- Phạm vi:
  - Service layer: `src/services/admin.service.ts`:
    - `ensureAdmin(userId)`: kiểm tra quyền ADMIN và trạng thái active.
    - `listAllUsers(adminUserId)`: lấy danh sách người dùng kèm số lượng thư viện và lượt thi.
    - `setUserBlockStatus(adminUserId, targetUserId, isBlocked)`: cập nhật `isBlocked`, chặn quản trị viên tự khóa chính mình.
  - API endpoints:
    - `src/app/api/admin/users/route.ts`: GET danh sách người dùng.
    - `src/app/api/admin/users/[id]/block/route.ts`: PATCH cập nhật trạng thái khóa.
  - Giao diện Neobrutalism Admin:
    - `src/app/admin/page.tsx`
    - `src/components/admin/admin-client.tsx`:
      - Thẻ thống kê: Tổng số người dùng, Đang hoạt động, Tài khoản bị khóa.
      - Bảng người dùng: Tên, Email, Vai trò (`USER` / `ADMIN`), Thư viện, Lượt thi, Trạng thái, Ngày tạo.
      - Nút Khóa / Mở khóa với Dialog xác nhận bảo mật.
  - Unit tests: `src/services/admin.service.test.ts`.

## Trạng thái

- Agent hiện tại: agy
- Đã xong: Hoàn tất 100% code, service, UI và tests.
