import { signIn, signOut } from "@/lib/auth/auth";
import { getPageSession } from "@/lib/auth/page-session";
import { safeCallbackPath } from "@/lib/auth/redirect";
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
        onSignOut={session?.user?.isBlocked ? handleSignOut : undefined}
        error={session?.user?.isBlocked ? "AccountBlocked" : error}
      />
    </main>
  );
}
