import { auth, signIn } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Đăng nhập - Quiz Maker",
  description: "Đăng nhập vào hệ thống Quiz Maker.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await auth();
  const { callbackUrl, error } = await searchParams;

  if (session?.user?.id) {
    redirect(callbackUrl || "/dashboard");
  }

  const isGoogleConfigured =
    Boolean(process.env.AUTH_GOOGLE_ID) &&
    !process.env.AUTH_GOOGLE_ID?.startsWith("local-");

  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col justify-center px-4 py-12">
      <div className="mb-4">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
        >
          <Link href="/">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Về trang chủ
          </Link>
        </Button>
      </div>

      <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
        <CardHeader className="text-center border-b-2 border-foreground pb-6">
          <div className="mx-auto mb-2">
            <Badge className="bg-primary text-foreground border-2 border-foreground font-black uppercase">
              Hệ thống Quiz Maker
            </Badge>
          </div>
          <CardTitle className="text-3xl font-black uppercase tracking-tight">
            Đăng nhập
          </CardTitle>
          <CardDescription className="text-sm font-medium">
            Dành cho giáo viên và quản trị viên chuẩn bị bài kiểm tra.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {error && (
            <div className="border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive">
              Đăng nhập không thành công hoặc phiên làm việc đã hết hạn ({error}
              ).
            </div>
          )}

          {/* Google Sign-in */}
          <form
            action={async () => {
              "use server";
              await signIn("google", {
                redirectTo: callbackUrl || "/dashboard",
              });
            }}
          >
            <Button
              type="submit"
              className="w-full bg-primary text-foreground font-black uppercase text-base py-6 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              <svg className="mr-2 h-5 w-5 fill-current" viewBox="0 0 24 24">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
              </svg>
              Đăng nhập bằng Google
            </Button>
          </form>

          {!isGoogleConfigured && (
            <div className="border-2 border-dashed border-foreground/40 bg-muted/60 p-3 text-xs font-semibold text-foreground/80">
              💡 <strong>Lưu ý chạy Local:</strong> Google OAuth đang dùng khóa
              mẫu trong <code>.env</code> (chưa kết nối Google Cloud Console).
              Hãy dùng các nút <strong>Đăng nhập nhanh</strong> bên dưới để sử
              dụng ngay mà không cần tài khoản Google thật.
            </div>
          )}

          {/* Quick Dev Login */}
          <div className="border-t-2 border-dashed border-foreground/30 pt-4">
            <span className="block text-center text-xs font-black uppercase text-muted-foreground mb-3">
              Hoặc dùng tài khoản thử nghiệm nhanh (Local Dev)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <form
                action={async () => {
                  "use server";
                  await signIn("dev-login", {
                    email: "giaovien@demo.local",
                    role: "USER",
                    redirectTo: callbackUrl || "/dashboard",
                  });
                }}
              >
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                >
                  <User className="mr-1.5 h-4 w-4" />
                  Giáo viên Demo
                </Button>
              </form>

              <form
                action={async () => {
                  "use server";
                  await signIn("dev-login", {
                    email: "admin@demo.local",
                    role: "ADMIN",
                    redirectTo: callbackUrl || "/admin",
                  });
                }}
              >
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                >
                  <Shield className="mr-1.5 h-4 w-4" />
                  Admin Demo
                </Button>
              </form>
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t-2 border-foreground pt-4 text-center">
          <p className="w-full text-xs font-semibold text-muted-foreground">
            Bảo mật phiên đăng nhập qua Auth.js và JWT Session.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
