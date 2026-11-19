"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Users,
  Lock,
  Unlock,
  ArrowLeft,
  AlertTriangle,
  UserCheck,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface UserItem {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: "USER" | "ADMIN";
  isBlocked: boolean;
  createdAt: Date | string;
  _count: {
    libraries: number;
    attempts: number;
  };
}

interface AdminClientProps {
  initialUsers: UserItem[];
  currentUserId: string;
}

export function AdminClient({ initialUsers, currentUserId }: AdminClientProps) {
  const [users, setUsers] = React.useState<UserItem[]>(initialUsers);
  const [selectedUser, setSelectedUser] = React.useState<UserItem | null>(null);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [successMessage, setSuccessMessage] = React.useState("");

  const handleOpenToggle = (user: UserItem) => {
    setErrorMessage("");
    setSuccessMessage("");
    setSelectedUser(user);
    setIsDialogOpen(true);
  };

  const handleToggleBlock = async () => {
    if (!selectedUser) return;

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    const newBlockedState = !selectedUser.isBlocked;

    try {
      const res = await fetch(`/api/admin/users/${selectedUser.id}/block`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBlocked: newBlockedState }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Không thể cập nhật trạng thái người dùng.",
        );
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id ? { ...u, isBlocked: newBlockedState } : u,
        ),
      );

      setSuccessMessage(
        newBlockedState
          ? `Đã khóa tài khoản ${selectedUser.email || selectedUser.name}.`
          : `Đã mở khóa tài khoản ${selectedUser.email || selectedUser.name}.`,
      );
      setIsDialogOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lỗi thao tác.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/dashboard">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Về Dashboard
            </Link>
          </Button>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black uppercase tracking-tight flex items-center gap-2">
            <ShieldAlert className="h-7 w-7 text-primary" />
            Khu vực Quản trị hệ thống (Admin)
          </h1>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            Quản lý người dùng, phân quyền và kiểm soát bảo mật hệ thống.
          </p>
        </div>

        <Badge className="bg-destructive text-white border-2 border-foreground font-black uppercase">
          Quyền: Administrator
        </Badge>
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="mb-6 border-3 border-destructive bg-destructive/10 p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="mb-6 border-3 border-success bg-success/15 p-4 font-bold text-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {successMessage}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card className="border-3 border-foreground bg-card p-4 shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Tổng số người dùng
          </span>
          <div className="text-3xl font-black mt-1">{users.length}</div>
        </Card>
        <Card className="border-3 border-foreground bg-card p-4 shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Đang hoạt động
          </span>
          <div className="text-3xl font-black mt-1 text-success-foreground">
            {users.filter((u) => !u.isBlocked).length}
          </div>
        </Card>
        <Card className="border-3 border-foreground bg-card p-4 shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          <span className="text-xs font-bold text-muted-foreground uppercase">
            Tài khoản bị khóa
          </span>
          <div className="text-3xl font-black mt-1 text-destructive">
            {users.filter((u) => u.isBlocked).length}
          </div>
        </Card>
      </div>

      {/* Users Table */}
      <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
        <CardHeader className="border-b-2 border-foreground pb-4">
          <CardTitle className="text-xl font-black uppercase flex items-center gap-2">
            <Users className="h-5 w-5" />
            Danh sách tài khoản ({users.length})
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm font-medium">
            Danh sách tất cả giáo viên và quản trị viên đã tham gia Quiz Maker.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted border-b-2 border-foreground">
              <TableRow className="border-foreground">
                <TableHead className="font-black text-foreground">
                  Người dùng
                </TableHead>
                <TableHead className="font-black text-foreground">
                  Vai trò
                </TableHead>
                <TableHead className="font-black text-foreground text-center">
                  Thư viện
                </TableHead>
                <TableHead className="font-black text-foreground text-center">
                  Lượt thi
                </TableHead>
                <TableHead className="font-black text-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="font-black text-foreground">
                  Ngày tạo
                </TableHead>
                <TableHead className="font-black text-foreground text-right">
                  Hành động
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <TableRow
                    key={u.id}
                    className="border-b-2 border-foreground/30 hover:bg-muted/50"
                  >
                    <TableCell>
                      <div className="font-bold text-sm">
                        {u.name || "Chưa đặt tên"}
                        {isSelf && (
                          <span className="ml-2 text-xs font-black bg-primary px-1.5 py-0.5 border border-foreground">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {u.email || "Không có email"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`border-2 border-foreground font-bold text-xs ${
                          u.role === "ADMIN"
                            ? "bg-primary text-foreground"
                            : "bg-background"
                        }`}
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-bold">
                      {u._count.libraries}
                    </TableCell>
                    <TableCell className="text-center font-bold">
                      {u._count.attempts}
                    </TableCell>
                    <TableCell>
                      {u.isBlocked ? (
                        <Badge className="bg-destructive text-white border border-foreground font-black text-xs uppercase">
                          <UserX className="mr-1 h-3 w-3" /> Đã khóa
                        </Badge>
                      ) : (
                        <Badge className="bg-success text-foreground border border-foreground font-black text-xs uppercase">
                          <UserCheck className="mr-1 h-3 w-3" /> Hoạt động
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant={u.isBlocked ? "default" : "destructive"}
                        disabled={isSelf}
                        onClick={() => handleOpenToggle(u)}
                        className="font-bold border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] text-xs"
                      >
                        {u.isBlocked ? (
                          <>
                            <Unlock className="mr-1 h-3.5 w-3.5" /> Mở khóa
                          </>
                        ) : (
                          <>
                            <Lock className="mr-1 h-3.5 w-3.5" /> Khóa
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="border-3 border-foreground bg-background shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
              <AlertTriangle
                className={`h-5 w-5 ${selectedUser?.isBlocked ? "text-success" : "text-destructive"}`}
              />
              {selectedUser?.isBlocked
                ? "Mở khóa tài khoản"
                : "Xác nhận khóa tài khoản"}
            </DialogTitle>
            <DialogDescription className="font-medium text-sm pt-2">
              {selectedUser?.isBlocked ? (
                <span>
                  Bạn có chắc chắn muốn mở khóa cho tài khoản{" "}
                  <strong>{selectedUser?.email || selectedUser?.name}</strong>?
                  Người dùng này sẽ có thể đăng nhập và sử dụng hệ thống trở
                  lại.
                </span>
              ) : (
                <span>
                  Bạn có chắc chắn muốn khóa tài khoản{" "}
                  <strong>{selectedUser?.email || selectedUser?.name}</strong>?
                  Khi bị khóa, người dùng này sẽ không thể truy cập bất kỳ tính
                  năng nào trong hệ thống.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsDialogOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              variant={selectedUser?.isBlocked ? "default" : "destructive"}
              onClick={handleToggleBlock}
              className="font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting
                ? "Đang xử lý..."
                : selectedUser?.isBlocked
                  ? "Xác nhận mở khóa"
                  : "Xác nhận khóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
