"use client";

import { useState, useTransition, useMemo } from "react";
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

interface LoginFormClientProps {
  onGoogleSignIn: () => Promise<void>;
  onCredentialsSignIn: (
    formData: FormData,
  ) => Promise<{ error?: string } | void>;
  onSignOut?: () => Promise<void>;
  initialError?: string;
}

interface CaptchaChar {
  char: string;
  rot: number;
  y: number;
  color: string;
}

const CHAR_SET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const COLOR_PALETTE = [
  "#2563eb", // blue
  "#dc2626", // red
  "#16a34a", // green
  "#d97706", // amber
  "#7c3aed", // violet
  "#0891b2", // cyan
  "#db2777", // pink
];

function generateRandomCode(): CaptchaChar[] {
  const result: CaptchaChar[] = [];
  for (let i = 0; i < 5; i++) {
    const char = CHAR_SET[Math.floor(Math.random() * CHAR_SET.length)];
    const rot = Math.floor(Math.random() * 36) - 18; // -18 to 18 deg
    const y = Math.floor(Math.random() * 8) - 4; // -4 to 4 px
    const color =
      COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)];
    result.push({ char, rot, y, color });
  }
  return result;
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
    initialError === "AccountBlocked" && !onSignOut
      ? "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."
      : initialError && initialError !== "AccountBlocked"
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
  const [regSuccess, setRegSuccess] = useState<string | null>(null);
  const [isRegisterPending, setIsRegisterPending] = useState(false);

  // State cho CAPTCHA
  const [captchaChars, setCaptchaChars] = useState<CaptchaChar[]>(() =>
    generateRandomCode(),
  );
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [hasRotated, setHasRotated] = useState(false);

  const fullCaptchaCode = useMemo(() => {
    return captchaChars.map((c) => c.char).join("");
  }, [captchaChars]);

  const isCaptchaValid =
    captchaInput.trim().length === 5 &&
    captchaInput.trim().toUpperCase() === fullCaptchaCode.toUpperCase();

  const handleRefreshCaptcha = () => {
    setHasRotated(true);
    setTimeout(() => setHasRotated(false), 500);
    setCaptchaChars(generateRandomCode());
    setCaptchaInput("");
    setCaptchaError(null);
  };

  const validateCaptchaOrNotify = (): boolean => {
    if (!captchaInput.trim()) {
      setCaptchaError("Vui lòng nhập mã bảo vệ (CAPTCHA)!");
      return false;
    }

    if (captchaInput.trim().toUpperCase() !== fullCaptchaCode.toUpperCase()) {
      setCaptchaError("Mã bảo vệ không đúng. Đã đổi mã mới, vui lòng thử lại!");
      handleRefreshCaptcha();
      return false;
    }

    setCaptchaError(null);
    return true;
  };

  // Xử lý đăng nhập email + mật khẩu
  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail || !loginPassword) {
      setLoginError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    if (!validateCaptchaOrNotify()) {
      return;
    }

    startLoginTransition(async () => {
      const formData = new FormData();
      formData.set("email", loginEmail);
      formData.set("password", loginPassword);

      const res = await onCredentialsSignIn(formData);
      if (res && res.error) {
        setLoginError(res.error);
        handleRefreshCaptcha();
      }
    });
  }

  // Xử lý đăng ký tài khoản (không cần OTP, kích hoạt ngay lập tức)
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

    if (!validateCaptchaOrNotify()) {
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
        handleRefreshCaptcha();
      } else {
        setRegSuccess(
          "Đăng ký tài khoản thành công! Đang tự động đăng nhập...",
        );
        toast.success("Đăng ký thành công!");

        // Tự động đăng nhập luôn với tài khoản vừa tạo
        startLoginTransition(async () => {
          const formData = new FormData();
          formData.set("email", regEmail);
          formData.set("password", regPassword);

          const loginRes = await onCredentialsSignIn(formData);
          if (loginRes && loginRes.error) {
            // Chuyển sang tab đăng nhập nếu cần
            setActiveTab("login");
            setLoginEmail(regEmail);
            setLoginPassword(regPassword);
            setLoginError(loginRes.error);
          }
        });
      }
    } catch {
      setRegError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsRegisterPending(false);
    }
  }

  // Khối CAPTCHA Widget dùng chung
  const renderCaptchaWidget = () => (
    <div className="space-y-2 border-2 border-dashed border-foreground/30 bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <Label
          htmlFor="captcha-input"
          className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5"
        >
          <ShieldAlert className="h-4 w-4" />
          Mã bảo vệ (CAPTCHA)
        </Label>
        <span className="text-[11px] font-bold text-muted-foreground">
          5 ký tự chống spam
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Visual CAPTCHA Box */}
        <div
          role="img"
          aria-label={`Mã bảo vệ CAPTCHA: ${fullCaptchaCode}`}
          suppressHydrationWarning
          className="relative flex h-14 flex-1 items-center justify-around border-2 border-foreground bg-primary/20 px-3 select-none overflow-hidden shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
        >
          {/* Đường vẽ ngẫu nhiên làm nhiễu nền */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <line
                x1="0"
                y1="10"
                x2="100%"
                y2="40"
                stroke="#000"
                strokeWidth="2"
              />
              <line
                x1="0"
                y1="45"
                x2="100%"
                y2="15"
                stroke="#000"
                strokeWidth="2"
              />
              <line
                x1="20%"
                y1="0"
                x2="80%"
                y2="100%"
                stroke="#000"
                strokeWidth="1.5"
                strokeDasharray="4 2"
              />
            </svg>
          </div>

          {captchaChars.map((item, idx) => (
            <span
              key={idx}
              suppressHydrationWarning
              className="relative z-10 font-mono text-2xl font-black transition-transform inline-block"
              style={{
                transform: `rotate(${item.rot}deg) translateY(${item.y}px)`,
                color: item.color,
                textShadow: "1px 1px 0px #000, -1px -1px 0px #fff",
              }}
            >
              {item.char}
            </span>
          ))}
        </div>

        {/* Nút đổi mã */}
        <Button
          type="button"
          onClick={handleRefreshCaptcha}
          variant="outline"
          size="icon"
          title="Đổi mã CAPTCHA khác"
          className="h-14 w-14 shrink-0 border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
        >
          <RotateCw className={`h-5 w-5 ${hasRotated ? "animate-spin" : ""}`} />
          <span className="sr-only">Làm mới mã CAPTCHA</span>
        </Button>
      </div>

      {/* Ô nhập CAPTCHA */}
      <div className="space-y-1.5">
        <Input
          id="captcha-input"
          value={captchaInput}
          onChange={(e) => {
            setCaptchaInput(e.target.value.toUpperCase());
            if (captchaError) setCaptchaError(null);
          }}
          placeholder="Nhập 5 ký tự bảo vệ bên trên..."
          maxLength={5}
          autoComplete="off"
          className={`border-2 border-foreground font-mono font-black text-center tracking-widest text-lg uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] ${
            captchaError
              ? "border-destructive bg-destructive/10 text-destructive"
              : isCaptchaValid
                ? "border-success bg-success/10 text-success"
                : ""
          }`}
        />

        {captchaError && (
          <p className="text-xs font-bold text-destructive flex items-center gap-1 mt-1">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {captchaError}
          </p>
        )}

        {isCaptchaValid && (
          <p className="text-xs font-bold text-success flex items-center gap-1 mt-1">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            Mã bảo vệ hợp lệ!
          </p>
        )}
      </div>
    </div>
  );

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
            handleRefreshCaptcha();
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

                {/* Mã bảo vệ CAPTCHA */}
                {renderCaptchaWidget()}

                <Button
                  type="submit"
                  disabled={isLoginPending}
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
              {regError && (
                <div
                  role="alert"
                  className="rounded border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-center gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}

              {regSuccess && (
                <div className="rounded border-2 border-success bg-success/10 p-3 text-xs font-bold text-success flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {regSuccess}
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
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                      className="pl-9 border-2 border-foreground font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    />
                  </div>
                </div>

                {/* Mã bảo vệ CAPTCHA */}
                {renderCaptchaWidget()}

                <Button
                  type="submit"
                  disabled={isRegisterPending}
                  className="w-full bg-primary text-black font-black uppercase py-5 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 transition"
                >
                  {isRegisterPending
                    ? "Đang tạo tài khoản..."
                    : "Đăng ký tài khoản"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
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
          Tự động liên kết tài khoản Google & bảo vệ chống spam qua CAPTCHA.
        </p>
      </CardFooter>
    </Card>
  );
}
