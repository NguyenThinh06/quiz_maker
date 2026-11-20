"use client";

import { useState, useTransition, useEffect } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Lock,
  User,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LoginFormClientProps {
  onGoogleSignIn: () => Promise<void>;
  onCredentialsSignIn: (
    formData: FormData,
  ) => Promise<{ error?: string } | void>;
  onSignOut?: () => Promise<void>;
  initialError?: string;
}

function GoogleSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      variant="outline"
      className="w-full bg-background hover:bg-muted text-foreground font-bold py-5 border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] transition"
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
  onCredentialsSignIn,
  onSignOut,
  initialError,
}: LoginFormClientProps) {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(
    initialError === "AccountBlocked"
      ? "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."
      : initialError
        ? "Không thể đăng nhập. Vui lòng kiểm tra lại thông tin."
        : null,
  );
  const [isLoginPending, startLoginTransition] = useTransition();

  // State cho Register
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regError, setRegError] = useState<string | null>(null);
  const [isRegisterPending, setIsRegisterPending] = useState(false);

  // State cho màn hình OTP
  const [otpStep, setOtpStep] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [fallbackOtp, setFallbackOtp] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [isOtpPending, setIsOtpPending] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(60);
  const canResend = resendCountdown === 0;

  // Đếm ngược gửi lại OTP
  useEffect(() => {
    if (!otpStep || resendCountdown <= 0) return;
    const timer = setTimeout(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [otpStep, resendCountdown]);

  // Xử lý đăng nhập email + mật khẩu
  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail || !loginPassword) {
      setLoginError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    startLoginTransition(async () => {
      const formData = new FormData();
      formData.set("email", loginEmail);
      formData.set("password", loginPassword);

      const res = await onCredentialsSignIn(formData);
      if (res && res.error) {
        setLoginError(res.error);
      }
    });
  }

  // Xử lý đăng ký tài khoản
  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRegError(null);

    if (!regUsername || !regEmail || !regPassword) {
      setRegError("Vui lòng điền đầy đủ các trường thông tin.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError("Mật khẩu nhập lại không khớp.");
      return;
    }

    if (regPassword.length < 6) {
      setRegError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    setIsRegisterPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: regUsername,
          email: regEmail,
          password: regPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setRegError(data.error || "Đăng ký không thành công.");
      } else {
        // Chuyển sang bước nhập OTP
        setOtpEmail(regEmail);
        setOtpStep(true);
        if (data.devOtp) {
          setFallbackOtp(data.devOtp);
          setOtpCode(data.devOtp);
        } else {
          setFallbackOtp(null);
          setOtpCode("");
        }
        setOtpError(null);
        setOtpSuccess(null);
        setResendCountdown(60);
      }
    } catch {
      setRegError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsRegisterPending(false);
    }
  }

  // Xử lý xác thực OTP
  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setOtpError(null);
    setOtpSuccess(null);

    if (!otpCode || otpCode.length !== 6) {
      setOtpError("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }

    setIsOtpPending(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          otp: otpCode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setOtpError(data.error || "Mã OTP không đúng hoặc đã hết hạn.");
      } else {
        setOtpSuccess("Kích hoạt thành công! Đang chuyển sang đăng nhập...");
        setTimeout(() => {
          setOtpStep(false);
          setActiveTab("login");
          setLoginEmail(otpEmail);
          setLoginPassword("");
          setLoginError(null);
        }, 1500);
      }
    } catch {
      setOtpError("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setIsOtpPending(false);
    }
  }

  // Xử lý gửi lại OTP
  async function handleResendOtp() {
    if (!canResend) return;
    setOtpError(null);
    setOtpSuccess(null);
    setIsOtpPending(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: otpEmail }),
      });
      const data = await res.json();

      if (!res.ok) {
        setOtpError(data.error || "Không thể gửi lại mã OTP lúc này.");
      } else {
        if (data.devOtp) {
          setFallbackOtp(data.devOtp);
          setOtpCode(data.devOtp);
        }
        setOtpSuccess(
          data.devOtp
            ? "Đã làm mới mã OTP thử nghiệm."
            : "Đã gửi mã OTP mới vào hộp thư của bạn.",
        );
        setResendCountdown(60);
      }
    } catch {
      setOtpError("Lỗi kết nối khi gửi lại OTP.");
    } finally {
      setIsOtpPending(false);
    }
  }

  // Nếu đang ở màn hình nhập OTP
  if (otpStep) {
    return (
      <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
        <CardHeader className="text-center border-b-2 border-foreground pb-6">
          <CardTitle className="text-2xl font-black uppercase">
            Xác thực Email
          </CardTitle>
          <CardDescription className="font-medium text-foreground/80 mt-2">
            Mã OTP 6 số đã được gửi tới email:
            <br />
            <strong className="text-foreground underline">{otpEmail}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-6">
          {otpError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-foreground"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
              <p>{otpError}</p>
            </div>
          )}

          {otpSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded border-2 border-green-600 bg-green-50 p-3 text-sm font-bold text-green-900"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
              <p>{otpSuccess}</p>
            </div>
          )}

          {fallbackOtp && (
            <div className="rounded border-2 border-foreground bg-primary/25 p-3 text-sm font-bold text-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <p className="text-[11px] uppercase font-black tracking-wide text-foreground/80 mb-0.5">
                ⚡ Mã OTP kích hoạt:
              </p>
              <p className="text-2xl font-black tracking-[6px] text-foreground">
                {fallbackOtp}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground mt-1">
                (Tài khoản Resend miễn phí đang ở chế độ dùng thử nên mã hiển
                thị sẵn ở đây để bạn xác nhận ngay).
              </p>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otpInput" className="font-bold text-xs uppercase">
                Nhập mã 6 chữ số
              </Label>
              <Input
                id="otpInput"
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="------"
                className="text-center text-3xl tracking-[12px] font-black h-16 border-2 border-foreground bg-background"
                autoFocus
              />
            </div>

            <Button
              type="submit"
              disabled={isOtpPending || otpCode.length !== 6}
              className="w-full bg-primary text-black font-black uppercase text-base py-6 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              {isOtpPending ? "Đang xác nhận..." : "Xác nhận mã OTP"}
            </Button>
          </form>

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOtpStep(false)}
              className="text-xs font-bold underline"
            >
              Đổi email khác
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canResend || isOtpPending}
              onClick={handleResendOtp}
              className="text-xs font-bold border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              {canResend ? "Gửi lại OTP" : `Gửi lại sau (${resendCountdown}s)`}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <CardHeader className="text-center border-b-2 border-foreground pb-4">
        <CardTitle className="text-3xl font-black uppercase">
          {activeTab === "login" ? "Đăng nhập" : "Tạo tài khoản"}
        </CardTitle>
        <CardDescription className="font-medium text-foreground/80 mt-1">
          Hệ thống trắc nghiệm và quản lý bài kiểm tra Quiz Maker.
        </CardDescription>

        <div className="mt-4">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "login" | "register");
              setLoginError(null);
              setRegError(null);
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Đăng nhập</TabsTrigger>
              <TabsTrigger value="register">Đăng ký mới</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-6">
        {activeTab === "login" ? (
          // ================= TAB ĐĂNG NHẬP =================
          <div className="space-y-4">
            {loginError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-foreground"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
                <p>{loginError}</p>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label
                  htmlFor="loginEmail"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <Mail className="h-3.5 w-3.5" /> Email
                </Label>
                <Input
                  id="loginEmail"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="teacher@example.com hoặc thinh@admin.com"
                  required
                  className="border-2 border-foreground bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="loginPassword"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <Lock className="h-3.5 w-3.5" /> Mật khẩu
                </Label>
                <Input
                  id="loginPassword"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="border-2 border-foreground bg-background"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoginPending}
                className="w-full bg-primary text-black font-black uppercase text-base py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 mt-2"
              >
                {isLoginPending ? "Đang xác thực..." : "Đăng nhập ngay"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t-2 border-foreground" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 font-black text-muted-foreground">
                  Hoặc
                </span>
              </div>
            </div>

            <form action={onGoogleSignIn}>
              <GoogleSubmitButton />
            </form>
          </div>
        ) : (
          // ================= TAB ĐĂNG KÝ =================
          <div className="space-y-4">
            {regError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-foreground"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
                <p>{regError}</p>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label
                  htmlFor="regUsername"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <User className="h-3.5 w-3.5" /> Tên người dùng (Username)
                </Label>
                <Input
                  id="regUsername"
                  type="text"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="giaovien_hoa, nguyen_thinh..."
                  required
                  className="border-2 border-foreground bg-background"
                />
                <p className="text-[11px] text-muted-foreground font-medium">
                  Sẽ hiển thị trên toàn bộ web (chỉ gồm chữ cái, số, gạch dưới).
                </p>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="regEmail"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <Mail className="h-3.5 w-3.5" /> Email nhận mã OTP
                </Label>
                <Input
                  id="regEmail"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="ban@example.com"
                  required
                  className="border-2 border-foreground bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="regPassword"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <Lock className="h-3.5 w-3.5" /> Mật khẩu
                </Label>
                <Input
                  id="regPassword"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  required
                  className="border-2 border-foreground bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="regConfirmPassword"
                  className="font-bold text-xs uppercase flex items-center gap-1"
                >
                  <Lock className="h-3.5 w-3.5" /> Xác nhận mật khẩu
                </Label>
                <Input
                  id="regConfirmPassword"
                  type="password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  required
                  className="border-2 border-foreground bg-background"
                />
              </div>

              <Button
                type="submit"
                disabled={isRegisterPending}
                className="w-full bg-primary text-black font-black uppercase text-base py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 mt-2"
              >
                {isRegisterPending
                  ? "Đang gửi mã OTP..."
                  : "Đăng ký & Nhận mã OTP"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </div>
        )}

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
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> Bảo mật tài
          khoản với mã hóa mật khẩu & OTP Email.
        </p>
      </CardFooter>
    </Card>
  );
}
