"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

interface LoginFormClientProps {
  onGoogleSignIn: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  error?: string;
}

function GoogleSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="w-full bg-primary text-black font-black uppercase text-base py-6 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
    >
      <svg className="mr-2 h-5 w-5 fill-current" viewBox="0 0 24 24">
        <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
      </svg>
      {pending ? "Đang chuyển hướng..." : "Đăng nhập bằng Google"}
    </Button>
  );
}

export function LoginFormClient({
  onGoogleSignIn,
  onSignOut,
  error,
}: LoginFormClientProps) {
  return (
    <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <CardHeader className="text-center border-b-2 border-foreground pb-6">
        <CardTitle className="text-3xl font-black uppercase">
          Đăng nhập
        </CardTitle>
        <CardDescription className="font-medium text-foreground/80">
          Dùng tài khoản Google để quản lý thư viện và lưu lịch sử làm bài.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-foreground"
          >
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p>
              {error === "AccountBlocked"
                ? "Tài khoản của bạn đã bị khóa. Liên hệ quản trị viên hoặc đăng xuất để dùng tài khoản khác."
                : "Không thể đăng nhập. Vui lòng thử lại bằng tài khoản Google của bạn."}
            </p>
          </div>
        )}
        <form action={onGoogleSignIn}>
          <GoogleSubmitButton />
        </form>
        {onSignOut && (
          <form action={onSignOut}>
            <Button
              type="submit"
              variant="outline"
              className="w-full border-2 border-foreground font-bold"
            >
              Đăng xuất
            </Button>
          </form>
        )}
      </CardContent>
      <CardFooter className="justify-center border-t-2 border-foreground pt-4">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0" /> Xác thực tài khoản qua
          Google OAuth.
        </p>
      </CardFooter>
    </Card>
  );
}
