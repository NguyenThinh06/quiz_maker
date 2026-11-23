"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  RotateCw,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  KeyRound,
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
import { toast } from "sonner";
import {
  TurnstileWidget,
  TurnstileWidgetRef,
} from "@/components/auth/turnstile-widget";

interface LoginFormClientProps {
  onGoogleSignIn: () => Promise<void>;
  onCredentialsSignIn: (formData: FormData) => Promise<{
    error?: string;
    notVerified?: boolean;
    email?: string;
  } | void>;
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

  // State cho Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(
    initialError === "AccountBlocked" && !onSignOut
      ? "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."
      : initialError && initialError !== "AccountBlocked"
        ? "Không thể đăng nhập. Vui lòng kiểm tra lại thông tin."
        : null,
  );
  const [isLoginPending, startLoginTransition] = useTransition();

  // Cloudflare Turnstile token cho Form Login
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  // State cho Register Step 1 (Thông tin đăng ký)
  const [registerStep, setRegisterStep] = useState<"form" | "otp">("form");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<string | null>(null);
  const [isRegisterPending, setIsRegisterPending] = useState(false);

  // State cho Register Step 2 (Xác thực OTP)
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isOtpPending, setIsOtpPending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [isResendPending, setIsResendPending] = useState(false);
  const [devOtpNotice, setDevOtpNotice] = useState<string | null>(null);

  // Bộ đếm lùi thời gian gửi lại mã OTP
  useEffect(() => {
    if (registerStep !== "otp" || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [registerStep, countdown]);

  // Xử lý đăng nhập email + mật khẩu kèm Turnstile
  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail || !loginPassword) {
      setLoginError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    if (!turnstileToken) {
      setLoginError(
        "Vui lòng hoàn thành xác thực bảo vệ Cloudflare CAPTCHA trước khi đăng nhập.",
      );
      return;
    }

    startLoginTransition(async () => {
      const formData = new FormData();
      formData.set("email", loginEmail);
      formData.set("password", loginPassword);
      formData.set("turnstileToken", turnstileToken);

      const res = await onCredentialsSignIn(formData);
      if (res && res.error) {
        setLoginError(res.error);
        // Reset lại widget Turnstile khi thất bại
        turnstileRef.current?.reset();
        setTurnstileToken("");

        // Nếu tài khoản chưa xác thực email, hỗ trợ chuyển ngay sang bước nhập OTP
        if (res.notVerified && res.email) {
          setRegEmail(res.email);
          setRegisterStep("otp");
          setActiveTab("register");
          setOtpError(
            "Tài khoản chưa được kích hoạt. Vui lòng nhập mã OTP gửi tới email.",
          );
        }
      }
    });
  }

  // Xử lý nộp form đăng ký bước 1
  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRegError(null);
    setRegSuccess(null);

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
        toast.success("Mã OTP đã được gửi về email của bạn!");
        if (data.devOtp) {
          setDevOtpNotice(data.devOtp);
        }
        setRegisterStep("otp");
        setCountdown(60);
        setOtpError(null);
      }
    } catch {
      setRegError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsRegisterPending(false);
    }
  }

  // Xử lý xác thực OTP bước 2
  async function handleVerifyOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOtpError(null);

    if (otpCode.trim().length !== 6) {
      setOtpError("Vui lòng nhập đủ 6 chữ số mã OTP.");
      return;
    }

    setIsOtpPending(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: regEmail,
          otp: otpCode.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setOtpError(data.error || "Mã OTP không chính xác hoặc đã hết hạn.");
      } else {
        toast.success("Xác thực email thành công!");
        setRegSuccess("Kích hoạt tài khoản thành công! Vui lòng đăng nhập.");
        setActiveTab("login");
        setLoginEmail(regEmail);
        setLoginPassword(regPassword);
        setRegisterStep("form");
        setOtpCode("");
      }
    } catch {
      setOtpError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsOtpPending(false);
    }
  }

  // Xử lý gửi lại mã OTP
  async function handleResendOtp() {
    if (countdown > 0 || isResendPending) return;
    setIsResendPending(true);
    setOtpError(null);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: regEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Không thể gửi lại mã OTP.");
      } else {
        toast.success("Đã gửi lại mã OTP mới!");
        if (data.devOtp) {
          setDevOtpNotice(data.devOtp);
        }
        setCountdown(60);
      }
    } catch {
      setOtpError("Lỗi kết nối khi gửi lại mã OTP.");
    } finally {
      setIsResendPending(false);
    }
  }

  return (
    <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <CardHeader className="text-center border-b-2 border-foreground pb-6">
        <div className="mx-auto mb-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-primary px-2.5 py-1 text-xs font-black uppercase text-black border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Hệ thống Quiz Maker
          </span>
        </div>
        <CardTitle className="text-3xl font-black uppercase tracking-tight">
          Đăng nhập
        </CardTitle>
        <CardDescription className="text-sm font-medium">
          Đăng nhập hoặc tạo tài khoản để trải nghiệm đầy đủ tính năng tạo đề
          thi và trắc nghiệm.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Trường hợp tài khoản bị khóa */}
        {initialError === "AccountBlocked" && onSignOut && (
          <div
            role="alert"
            className="rounded border-2 border-destructive bg-destructive/10 p-4 text-center space-y-3"
          >
            <div className="flex items-center justify-center gap-2 text-destructive font-bold text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>
                Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.
              </span>
            </div>
            <form action={onSignOut}>
              <Button
                type="submit"
                variant="outline"
                className="w-full border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                Đăng xuất
              </Button>
            </form>
          </div>
        )}

        {/* Tab chuyển đổi Đăng nhập / Đăng ký */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val as "login" | "register");
            setLoginError(null);
            setRegError(null);
            setRegSuccess(null);
            setOtpError(null);
          }}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 border-2 border-foreground bg-muted p-1">
            <TabsTrigger
              value="login"
              className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-black border border-transparent data-[state=active]:border-foreground"
            >
              Đăng nhập
            </TabsTrigger>
            <TabsTrigger
              value="register"
              className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-black border border-transparent data-[state=active]:border-foreground"
            >
              Đăng ký
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: ĐĂNG NHẬP */}
          {activeTab === "login" && (
            <div className="mt-4 space-y-4">
              {loginError && (
                <div
                  role="alert"
                  className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-center gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              {regSuccess && (
                <div className="rounded border-2 border-success bg-success/10 p-3 text-xs font-bold text-success flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{regSuccess}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="loginEmail"
                    className="font-bold text-xs uppercase"
                  >
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="loginEmail"
                      type="email"
                      placeholder="admin@quizmaker.com hoặc email của bạn"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="loginPassword"
                    className="font-bold text-xs uppercase"
                  >
                    Mật khẩu
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="loginPassword"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    />
                  </div>
                </div>

                {/* Cloudflare Turnstile Widget bảo vệ chống Brute-force */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      Bảo vệ chống đăng nhập tự động
                    </span>
                    <span className="text-[10px] uppercase font-mono tracking-wider bg-muted px-1.5 py-0.5 rounded border border-foreground/20">
                      Cloudflare
                    </span>
                  </div>
                  <TurnstileWidget
                    ref={turnstileRef}
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken("")}
                    onError={() => {
                      setTurnstileToken("");
                      setLoginError(
                        "Không thể tải xác thực Cloudflare Turnstile. Vui lòng tải lại trang.",
                      );
                    }}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoginPending || !turnstileToken}
                  className="w-full bg-primary text-black font-black uppercase py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 transition"
                >
                  {isLoginPending ? "Đang xác thực..." : "Đăng nhập ngay"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </div>
          )}

          {/* TAB 2: ĐĂNG KÝ */}
          {activeTab === "register" && (
            <div className="mt-4 space-y-4">
              {/* BƯỚC 1: ĐIỀN THÔNG TIN ĐĂNG KÝ */}
              {registerStep === "form" && (
                <>
                  {regError && (
                    <div
                      role="alert"
                      className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-center gap-2"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="regUsername"
                        className="font-bold text-xs uppercase"
                      >
                        Tên hiển thị (Username)
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="regUsername"
                          type="text"
                          placeholder="vd: thinh_quiz, giaovien123"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          required
                          className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="regEmail"
                        className="font-bold text-xs uppercase"
                      >
                        Địa chỉ Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="regEmail"
                          type="email"
                          placeholder="ban@example.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          required
                          className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="regPassword"
                        className="font-bold text-xs uppercase"
                      >
                        Mật khẩu (ít nhất 6 ký tự)
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="regPassword"
                          type="password"
                          placeholder="••••••••"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          required
                          className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="regConfirmPassword"
                        className="font-bold text-xs uppercase"
                      >
                        Nhập lại mật khẩu
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="regConfirmPassword"
                          type="password"
                          placeholder="••••••••"
                          value={regConfirmPassword}
                          onChange={(e) =>
                            setRegConfirmPassword(e.target.value)
                          }
                          required
                          className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={isRegisterPending}
                      className="w-full bg-primary text-black font-black uppercase py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 transition"
                    >
                      {isRegisterPending
                        ? "Đang gửi mã xác thực OTP..."
                        : "Tiếp tục & Nhận mã OTP"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </form>
                </>
              )}

              {/* BƯỚC 2: NHẬP MÃ OTP QUA EMAIL (RESEND) */}
              {registerStep === "otp" && (
                <div className="space-y-4">
                  <div className="border-2 border-foreground bg-primary/10 p-4 text-center space-y-1 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                    <p className="text-xs font-black uppercase tracking-wider text-foreground flex items-center justify-center gap-1.5">
                      <KeyRound className="h-4 w-4 text-primary" />
                      Xác thực địa chỉ Email
                    </p>
                    <p className="text-xs text-muted-foreground font-medium">
                      Mã OTP gồm 6 chữ số đã được gửi tới email:
                    </p>
                    <p className="font-bold text-sm text-foreground underline decoration-primary decoration-2">
                      {regEmail}
                    </p>
                  </div>

                  {devOtpNotice && (
                    <div className="border-2 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-200 font-mono text-center">
                      ⚡ Môi trường Dev/Test OTP:{" "}
                      <strong>{devOtpNotice}</strong>
                    </div>
                  )}

                  {otpError && (
                    <div
                      role="alert"
                      className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-center gap-2"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{otpError}</span>
                    </div>
                  )}

                  <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="otpCodeInput"
                        className="font-bold text-xs uppercase flex items-center justify-between"
                      >
                        <span>Nhập mã OTP (6 số)</span>
                        <span className="text-[11px] text-muted-foreground">
                          Có hiệu lực 10 phút
                        </span>
                      </Label>
                      <Input
                        id="otpCodeInput"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        placeholder="••••••"
                        value={otpCode}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          setOtpCode(val);
                          if (otpError) setOtpError(null);
                        }}
                        autoFocus
                        required
                        className="text-center font-mono font-black text-2xl tracking-[0.5em] border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] py-6"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isOtpPending || otpCode.trim().length !== 6}
                      className="w-full bg-primary text-black font-black uppercase py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 transition"
                    >
                      {isOtpPending
                        ? "Đang xác thực mã..."
                        : "Kích hoạt tài khoản"}
                      <CheckCircle2 className="ml-2 h-4 w-4" />
                    </Button>
                  </form>

                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-foreground/30">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRegisterStep("form");
                        setOtpError(null);
                      }}
                      className="text-xs font-bold hover:bg-muted text-muted-foreground"
                    >
                      <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                      Đổi thông tin
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResendOtp}
                      disabled={countdown > 0 || isResendPending}
                      className="text-xs font-bold border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    >
                      <RotateCw
                        className={`mr-1.5 h-3.5 w-3.5 ${
                          isResendPending ? "animate-spin" : ""
                        }`}
                      />
                      {countdown > 0
                        ? `Gửi lại mã (${countdown}s)`
                        : isResendPending
                          ? "Đang gửi..."
                          : "Gửi lại mã OTP"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Tabs>

        {/* Phân tách */}
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t-2 border-dashed border-foreground/30" />
          </div>
          <span className="relative bg-card px-3 text-xs font-black uppercase text-muted-foreground">
            HOẶC TIẾP TỤC VỚI
          </span>
        </div>

        {/* Nút đăng nhập Google */}
        <form action={onGoogleSignIn}>
          <GoogleSubmitButton />
        </form>
      </CardContent>

      <CardFooter className="border-t-2 border-foreground pt-4 text-center">
        <p className="w-full text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5" />
          Tự động liên kết tài khoản Google & bảo vệ chống spam qua Cloudflare
          Turnstile.
        </p>
      </CardFooter>
    </Card>
  );
}
