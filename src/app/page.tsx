import Link from "next/link";
import { auth } from "@/lib/auth/auth";
import {
  BookOpen,
  UploadCloud,
  LogIn,
  Settings,
  Sparkles,
  ArrowRight,
  Clock,
  GraduationCap,
  Zap,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function Home() {
  const session = await auth();

  return (
    <div className="min-h-svh bg-background text-foreground flex flex-col selection:bg-primary selection:text-foreground">
      {/* Keyboard Accessibility Skip Link (also verifies liveness) */}
      <Link
        href="/api/health"
        tabIndex={1}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-foreground focus:font-black focus:border-2 focus:border-foreground focus:shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
      >
        Kiểm tra ứng dụng
      </Link>

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b-3 border-foreground bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 sm:px-12">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-foreground bg-primary font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:shadow-none transition-all">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black uppercase tracking-wider leading-none">
                QuizMaker
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Nền tảng khảo thí số
              </span>
            </div>
          </Link>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            {session?.user?.id ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                >
                  <Link href="/dashboard">
                    <BookOpen className="mr-1.5 h-4 w-4" /> Dashboard
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                >
                  <Link href="/settings">
                    <Settings className="mr-1.5 h-4 w-4" /> Cài đặt
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                >
                  <Link href="/login">
                    <LogIn className="mr-1.5 h-4 w-4" /> Đăng nhập
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                >
                  <Link href="/dashboard">Bắt đầu ngay</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section
          className="mx-auto max-w-6xl px-6 py-16 sm:px-12 sm:py-24"
          aria-labelledby="welcome"
        >
          <div className="flex flex-col items-start max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-foreground bg-primary/20 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
              <Sparkles className="h-4 w-4 text-primary" />
              Nền tảng tạo &amp; quản lý đề thi trắc nghiệm
            </div>

            <h1
              id="welcome"
              className="mt-6 text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight leading-[1.08] text-balance"
            >
              Một nơi cho những bài kiểm tra của bạn.
            </h1>

            <p className="mt-6 max-w-2xl text-lg sm:text-xl font-medium leading-relaxed text-muted-foreground">
              Giải pháp toàn diện giúp giáo viên và người học tạo và quản lý đề
              thi từ file Excel (.xlsx, .xls), JSON, CSV và Markdown, tổ chức
              ngân hàng câu hỏi khoa học và thi thử trắc nghiệm có chấm điểm tức
              thì.
            </p>

            {/* Hero CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button
                asChild
                size="lg"
                className="bg-primary text-black font-black uppercase text-base border-3 border-foreground shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_hsl(var(--shadow-color))] transition-all py-6 px-7"
              >
                <Link href="/dashboard">
                  <BookOpen className="mr-2 h-5 w-5" /> Vào Thư viện đề thi
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-3 border-foreground font-black uppercase text-base shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:bg-accent py-6 px-7"
              >
                <Link href="/import">
                  <UploadCloud className="mr-2 h-5 w-5" /> Tải tài liệu
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Workflow 3-Step Section */}
        <section
          id="workflow"
          className="border-t-3 border-foreground bg-muted/20 py-20"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-12">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <Badge
                variant="outline"
                className="border-2 border-foreground font-black uppercase mb-3"
              >
                Quy trình đơn giản
              </Badge>
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight">
                Chỉ 3 bước để bắt đầu
              </h2>
              <p className="mt-3 text-base sm:text-lg font-medium text-muted-foreground">
                Số hóa và quản lý bài kiểm tra chưa bao giờ nhanh chóng và dễ
                dàng đến thế.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col border-3 border-foreground bg-card p-6 rounded shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-black text-primary">01</span>
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-black uppercase mb-2">
                  Tải tài liệu lên
                </h3>
                <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                  Tải lên tệp Excel (.xlsx, .xls), JSON, CSV hoặc Markdown có
                  sẵn vào hệ thống.
                </p>
              </div>

              <div className="flex flex-col border-3 border-foreground bg-card p-6 rounded shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-black text-accent">02</span>
                  <Zap className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-black uppercase mb-2">
                  Duyệt &amp; Tạo thư viện
                </h3>
                <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                  Hệ thống tự động bóc tách danh sách câu hỏi và đáp án; bạn chỉ
                  cần xem lại và lưu vào thư viện bài thi.
                </p>
              </div>

              <div className="flex flex-col border-3 border-foreground bg-card p-6 rounded shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-black text-success">03</span>
                  <Clock className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-black uppercase mb-2">
                  Thi &amp; Nhận kết quả
                </h3>
                <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                  Bắt đầu làm bài thi trực tuyến với đồng hồ bấm giờ, nhận ngay
                  bảng phân tích điểm số và các câu cần ôn luyện lại.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="mx-auto max-w-6xl px-6 py-20 sm:px-12">
          <div className="border-3 border-foreground bg-primary p-8 sm:p-12 rounded shadow-[6px_6px_0px_hsl(var(--shadow-color))] flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <Badge className="bg-black text-white border border-black font-black text-xs uppercase mb-3">
                Sẵn sàng trải nghiệm
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-black uppercase text-black leading-tight">
                Bắt đầu số hóa bài kiểm tra của bạn ngay hôm nay
              </h2>
              <p className="mt-3 text-base font-semibold text-black/90 leading-relaxed">
                Không cần cài đặt phức tạp. Đăng nhập và bắt đầu tạo ngân hàng
                câu hỏi chỉ trong vòng chưa đầy 2 phút.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 shrink-0">
              <Button
                asChild
                size="lg"
                className="bg-black text-white font-black uppercase border-2 border-black shadow-[3px_3px_0px_rgba(0,0,0,0.3)] hover:bg-neutral-800 text-base px-6 py-6"
              >
                <Link href="/dashboard">
                  <BookOpen className="mr-2 h-5 w-5" /> Vào Dashboard
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-2 border-foreground bg-background text-foreground font-black uppercase shadow-[3px_3px_0px_rgba(0,0,0,0.3)] hover:bg-accent text-base px-6 py-6"
              >
                <Link href="/import">
                  <UploadCloud className="mr-2 h-5 w-5" /> Tải tài liệu
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
