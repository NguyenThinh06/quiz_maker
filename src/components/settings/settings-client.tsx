"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  User,
  Mail,
  Shield,
  BookOpen,
  CheckCircle,
  Clock,
  LogOut,
  Save,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: "USER" | "ADMIN";
  createdAt: Date | string;
  _count: {
    libraries: number;
    attempts: number;
    sources: number;
  };
}

interface SettingsClientProps {
  user: UserProfile;
}

export function SettingsClient({ user }: SettingsClientProps) {
  const router = useRouter();
  const [name, setName] = React.useState(user.name || "");
  const [isSaving, setIsSaving] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage("Tên hiển thị không được để trống.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể cập nhật hồ sơ.");
      }

      setSuccessMessage("Đã cập nhật tên hiển thị thành công!");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi cập nhật.";
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="mx-auto flex min-h-svh max-w-4xl flex-col px-4 py-8 sm:px-6">
      {/* Navigation Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/dashboard">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Quay lại Dashboard
            </Link>
          </Button>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black uppercase tracking-tight flex items-center gap-2">
            <User className="h-7 w-7 text-primary" />
            Cài đặt tài khoản
          </h1>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            Quản lý thông tin cá nhân và xem thống kê hoạt động của bạn.
          </p>
        </div>

        <Badge
          className={`border-2 border-foreground font-black uppercase text-xs ${
            user.role === "ADMIN"
              ? "bg-destructive text-white"
              : "bg-primary text-foreground"
          }`}
        >
          {user.role === "ADMIN" ? "Quản trị viên" : "Giáo viên"}
        </Badge>
      </div>

      {/* Alerts */}
      {successMessage && (
        <div className="mb-6 border-3 border-success bg-success/15 p-4 font-bold text-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="mb-6 border-3 border-destructive bg-destructive/10 p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {errorMessage}
        </div>
      )}

      {/* Profile Form Card */}
      <div className="space-y-6">
        <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader className="border-b-2 border-foreground pb-4">
            <CardTitle className="text-xl font-black uppercase">
              Thông tin cá nhân
            </CardTitle>
            <CardDescription className="text-xs font-medium">
              Cập nhật tên hiển thị của bạn trên hệ thống bài kiểm tra.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={handleUpdateName} className="space-y-4">
              <div>
                <Label htmlFor="displayName" className="font-bold">
                  Tên hiển thị:
                </Label>
                <div className="mt-1 flex flex-col sm:flex-row gap-3">
                  <Input
                    id="displayName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    placeholder="Nhập họ và tên hoặc biệt danh giáo viên"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] shrink-0 hover:bg-primary/90"
                  >
                    <Save className="mr-1.5 h-4 w-4" />
                    {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
                  </Button>
                </div>
              </div>

              <div className="pt-2">
                <Label className="font-bold">Địa chỉ Email:</Label>
                <div className="mt-1 flex items-center gap-2 p-3 border-2 border-foreground bg-muted text-sm font-bold">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{user.email || "Không có email"}</span>
                  <Badge
                    variant="outline"
                    className="ml-auto border border-foreground text-xs"
                  >
                    Đã liên kết
                  </Badge>
                </div>
              </div>

              <div>
                <Label className="font-bold">Vai trò hệ thống:</Label>
                <div className="mt-1 flex items-center gap-2 p-3 border-2 border-foreground bg-muted text-sm font-bold">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>
                    {user.role === "ADMIN"
                      ? "Quản trị viên (Toàn quyền quản lý người dùng và hệ thống)"
                      : "Giáo viên (Tạo thư viện, tải tài liệu, làm bài thi)"}
                  </span>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Activity & Statistics Card */}
        <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader className="border-b-2 border-foreground pb-4">
            <CardTitle className="text-xl font-black uppercase">
              Thống kê hoạt động
            </CardTitle>
            <CardDescription className="text-xs font-medium">
              Tổng quan về các tài nguyên bạn đã khởi tạo trên Quiz Maker.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border-2 border-foreground bg-primary/10 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-muted-foreground mb-1">
                  <BookOpen className="h-4 w-4" /> Thư viện đã tạo
                </div>
                <div className="text-3xl font-black">
                  {user._count.libraries}
                </div>
              </div>

              <div className="border-2 border-foreground bg-secondary/20 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-muted-foreground mb-1">
                  <CheckCircle className="h-4 w-4" /> Lượt làm bài thi
                </div>
                <div className="text-3xl font-black">
                  {user._count.attempts}
                </div>
              </div>

              <div className="border-2 border-foreground bg-info/20 p-4 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-muted-foreground mb-1">
                  <Layers className="h-4 w-4" /> Tài liệu đã tải lên
                </div>
                <div className="text-3xl font-black">{user._count.sources}</div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs font-bold text-muted-foreground pt-2 border-t-2 border-foreground/20">
              <Clock className="h-4 w-4" />
              <span>
                Tài khoản được tạo ngày:{" "}
                {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Sign Out Card */}
        <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-black uppercase text-destructive">
              Đăng xuất phiên làm việc
            </CardTitle>
            <CardDescription className="text-xs font-medium">
              Kết thúc phiên đăng nhập hiện tại trên thiết bị này.
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-2">
            <Button
              variant="destructive"
              onClick={handleSignOut}
              className="border-2 border-foreground font-black uppercase text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <LogOut className="mr-1.5 h-4 w-4" />
              Đăng xuất khỏi tài khoản
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
