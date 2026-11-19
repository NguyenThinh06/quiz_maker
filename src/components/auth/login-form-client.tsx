"use client";

import * as React from "react";
import {
  RotateCw,
  Shield,
  User,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface LoginFormClientProps {
  onGoogleSignIn: () => Promise<void>;
  onTeacherDemoSignIn: () => Promise<void>;
  onAdminDemoSignIn: () => Promise<void>;
  error?: string;
  isGoogleConfigured: boolean;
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

export function LoginFormClient({
  onGoogleSignIn,
  onTeacherDemoSignIn,
  onAdminDemoSignIn,
  error,
  isGoogleConfigured,
}: LoginFormClientProps) {
  const [captchaChars, setCaptchaChars] = React.useState<CaptchaChar[]>(() =>
    generateRandomCode(),
  );
  const [captchaInput, setCaptchaInput] = React.useState("");
  const [captchaError, setCaptchaError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [hasRotated, setHasRotated] = React.useState(false);

  const fullCaptchaCode = React.useMemo(() => {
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
      setCaptchaError("Vui lòng nhập mã bảo vệ (CAPTCHA) trước khi đăng nhập!");
      toast.error("Vui lòng nhập mã CAPTCHA!");
      return false;
    }

    if (captchaInput.trim().toUpperCase() !== fullCaptchaCode.toUpperCase()) {
      setCaptchaError("Mã bảo vệ không đúng. Đã đổi mã mới, vui lòng thử lại!");
      toast.error("Mã bảo vệ CAPTCHA không chính xác!");
      handleRefreshCaptcha();
      return false;
    }

    setCaptchaError(null);
    return true;
  };

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCaptchaOrNotify()) return;
    setIsSubmitting(true);
    try {
      await onGoogleSignIn();
    } catch {
      setIsSubmitting(false);
      handleRefreshCaptcha();
      toast.error("Đăng nhập thất bại. Vui lòng thử lại!");
    }
  };

  const handleTeacherDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCaptchaOrNotify()) return;
    setIsSubmitting(true);
    try {
      await onTeacherDemoSignIn();
    } catch {
      setIsSubmitting(false);
      handleRefreshCaptcha();
      toast.error("Đăng nhập Demo thất bại. Vui lòng thử lại!");
    }
  };

  const handleAdminDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCaptchaOrNotify()) return;
    setIsSubmitting(true);
    try {
      await onAdminDemoSignIn();
    } catch {
      setIsSubmitting(false);
      handleRefreshCaptcha();
      toast.error("Đăng nhập Admin thất bại. Vui lòng thử lại!");
    }
  };

  return (
    <Card className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <CardHeader className="text-center border-b-2 border-foreground pb-6">
        <div className="mx-auto mb-2">
          <Badge className="bg-primary text-black border-2 border-foreground font-black uppercase">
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
            Đăng nhập không thành công hoặc phiên làm việc đã hết hạn ({error}).
          </div>
        )}

        {/* ==================== CAPTCHA SECTION ==================== */}
        <div className="rounded-lg border-2 border-foreground bg-muted/30 p-4 space-y-3 shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
          <div className="flex items-center justify-between">
            <label
              htmlFor="captcha-input"
              className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5"
            >
              <Lock className="h-3.5 w-3.5 text-primary" />
              Mã xác thực bảo vệ (CAPTCHA)
            </label>
            <Badge
              variant="outline"
              className="border border-foreground font-bold text-[10px] uppercase bg-background"
            >
              Bắt buộc
            </Badge>
          </div>

          {/* CAPTCHA Visual Box */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 h-14 select-none rounded border-2 border-foreground bg-card flex items-center justify-center overflow-hidden shadow-inner">
              {/* Noise Background Lines */}
              <svg
                className="absolute inset-0 h-full w-full opacity-30 pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <line
                  x1="5%"
                  y1="20%"
                  x2="95%"
                  y2="80%"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <line
                  x1="10%"
                  y1="75%"
                  x2="90%"
                  y2="25%"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="20%" cy="30%" r="3" fill="currentColor" />
                <circle cx="50%" cy="70%" r="2" fill="currentColor" />
                <circle cx="80%" cy="40%" r="3" fill="currentColor" />
              </svg>

              {/* Characters */}
              <div
                suppressHydrationWarning
                className="relative z-10 flex items-center justify-center gap-3 tracking-widest font-mono font-black text-2xl"
              >
                {captchaChars.map((item, index) => (
                  <span
                    key={index}
                    style={{
                      transform: `rotate(${item.rot}deg) translateY(${item.y}px)`,
                      color: item.color,
                      display: "inline-block",
                    }}
                    className="transition-transform duration-300 drop-shadow-[1px_1px_0px_rgba(0,0,0,0.5)]"
                  >
                    {item.char}
                  </span>
                ))}
              </div>
            </div>

            {/* Refresh Button */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleRefreshCaptcha}
              title="Đổi mã CAPTCHA khác"
              className="h-14 w-14 shrink-0 border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
            >
              <RotateCw
                className={`h-5 w-5 ${hasRotated ? "animate-spin" : ""}`}
              />
              <span className="sr-only">Làm mới mã CAPTCHA</span>
            </Button>
          </div>

          {/* CAPTCHA Input */}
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
                Mã xác thực hợp lệ! Hãy chọn phương thức đăng nhập bên dưới.
              </p>
            )}
          </div>
        </div>

        {/* Google Sign-in */}
        <form onSubmit={handleGoogleSubmit}>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-black font-black uppercase text-base py-6 border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <svg className="mr-2 h-5 w-5 fill-current" viewBox="0 0 24 24">
              <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
            </svg>
            {isSubmitting ? "Đang xử lý..." : "Đăng nhập bằng Google"}
          </Button>
        </form>

        {!isGoogleConfigured && (
          <div className="border-2 border-dashed border-foreground/40 bg-muted/60 p-3 text-xs font-semibold text-foreground/80">
            💡 <strong>Lưu ý chạy Local:</strong> Google OAuth đang dùng khóa
            mẫu trong <code>.env</code>. Hãy dùng các nút{" "}
            <strong>Đăng nhập nhanh</strong> bên dưới để sử dụng ngay mà không
            cần tài khoản Google thật.
          </div>
        )}

        {/* Quick Dev Login */}
        <div className="border-t-2 border-dashed border-foreground/30 pt-4">
          <span className="block text-center text-xs font-black uppercase text-muted-foreground mb-3">
            Hoặc dùng tài khoản thử nghiệm nhanh (Local Dev)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <form onSubmit={handleTeacherDemoSubmit}>
              <Button
                type="submit"
                disabled={isSubmitting}
                variant="outline"
                className="w-full border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
              >
                <User className="mr-1.5 h-4 w-4" />
                Giáo viên Demo
              </Button>
            </form>

            <form onSubmit={handleAdminDemoSubmit}>
              <Button
                type="submit"
                disabled={isSubmitting}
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
        <p className="w-full text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5" />
          Bảo mật phiên đăng nhập qua Auth.js và CAPTCHA xác thực.
        </p>
      </CardFooter>
    </Card>
  );
}
