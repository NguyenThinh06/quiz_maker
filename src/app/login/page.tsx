import { signIn, signOut } from "@/lib/auth/auth";
import { getPageSession } from "@/lib/auth/page-session";
import { safeCallbackPath } from "@/lib/auth/redirect";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginFormClient } from "@/components/auth/login-form-client";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";

export const metadata = {
  title: "Đăng nhập / Đăng ký - Quiz Maker",
  description: "Đăng nhập hoặc tạo tài khoản mới trên Quiz Maker.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await getPageSession("/login");
  const { callbackUrl, error } = await searchParams;

  const destination = safeCallbackPath(callbackUrl);
  if (session?.user?.id && !session.user.isBlocked) {
    redirect(destination);
  }

  async function handleGoogleSignIn() {
    "use server";
    await signIn("google", {
      redirectTo: destination,
    });
  }

  async function handleCredentialsSignIn(formData: FormData) {
    "use server";
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const turnstileToken = formData.get("turnstileToken") as string;

    if (!email || !password) {
      return { error: "Vui lòng nhập đầy đủ Email và Mật khẩu." };
    }

    const verification = await verifyTurnstileToken(turnstileToken);
    if (!verification.success) {
      return {
        error:
          verification.error ||
          "Xác thực bảo vệ (CAPTCHA) không thành công. Vui lòng thử lại.",
      };
    }

    try {
      await signIn("credentials", {
        email,
        password,
        redirectTo: destination,
      });
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "digest" in err &&
        typeof (err as { digest: string }).digest === "string" &&
        (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
      ) {
        throw err;
      }

      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("AccountBlocked")) {
        return { error: "Tài khoản của bạn đã bị khóa." };
      }
      if (msg.includes("EmailNotVerified")) {
        return {
          error:
            "Tài khoản chưa được kích hoạt qua email. Vui lòng nhập mã OTP để xác nhận.",
          notVerified: true,
          email,
        };
      }
      return { error: "Email hoặc mật khẩu không chính xác." };
    }
  }

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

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

      <LoginFormClient
        onGoogleSignIn={handleGoogleSignIn}
        onCredentialsSignIn={handleCredentialsSignIn}
        onSignOut={session?.user?.isBlocked ? handleSignOut : undefined}
        initialError={session?.user?.isBlocked ? "AccountBlocked" : error}
      />
    </main>
  );
}
