import { auth, signIn } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginFormClient } from "@/components/auth/login-form-client";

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

  async function handleGoogleSignIn() {
    "use server";
    await signIn("google", {
      redirectTo: callbackUrl || "/dashboard",
    });
  }

  async function handleTeacherDemoSignIn() {
    "use server";
    await signIn("dev-login", {
      email: "giaovien@demo.local",
      role: "USER",
      redirectTo: callbackUrl || "/dashboard",
    });
  }

  async function handleAdminDemoSignIn() {
    "use server";
    await signIn("dev-login", {
      email: "admin@demo.local",
      role: "ADMIN",
      redirectTo: callbackUrl?.includes("/admin") ? callbackUrl : "/admin",
    });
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
        onTeacherDemoSignIn={handleTeacherDemoSignIn}
        onAdminDemoSignIn={handleAdminDemoSignIn}
        error={error}
        isGoogleConfigured={isGoogleConfigured}
      />
    </main>
  );
}
