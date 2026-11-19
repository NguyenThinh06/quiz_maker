import Link from "next/link";
import { auth } from "@/lib/auth/auth";
import {
  BookOpen,
  UploadCloud,
  Shield,
  LogIn,
  Settings,
  Sparkles,
  ArrowRight,
  Clock,
  ListChecks,
  FolderTree,
  CheckCircle2,
  GraduationCap,
  Zap,
  FileText,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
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

          {/* Center Navigation Links (desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-black uppercase tracking-wide">
            <a
              href="#features"
              className="hover:text-primary transition-colors"
            >
              Tính năng
            </a>
            <a
              href="#workflow"
              className="hover:text-primary transition-colors"
            >
              Quy trình
            </a>
            <Link
              href="/import"
              className="hover:text-primary transition-colors"
            >
              Tài liệu mẫu
            </Link>
          </nav>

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
                  className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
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
              Giải pháp toàn diện giúp giáo viên và người học số hóa đề thi từ
              PDF, hình ảnh qua công nghệ OCR tự động, tổ chức ngân hàng câu hỏi
              khoa học và thi thử trắc nghiệm có chấm điểm tức thì.
            </p>

            {/* Hero CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button
                asChild
                size="lg"
                className="bg-primary text-foreground font-black uppercase text-base border-3 border-foreground shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_hsl(var(--shadow-color))] transition-all py-6 px-7"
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
                  <UploadCloud className="mr-2 h-5 w-5" /> Tải tài liệu &amp;
                  OCR
                </Link>
              </Button>
            </div>

            {/* Key benefits list */}
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-bold">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Hoàn toàn miễn phí</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Nhận diện PDF, Ảnh, JSON, CSV</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Chấm điểm &amp; Phân tích tức thì</span>
              </div>
            </div>
          </div>
        </section>

        {/* Metrics Banner */}
        <section className="border-y-3 border-foreground bg-accent/30 py-8">
          <div className="mx-auto max-w-6xl px-6 sm:px-12 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="flex flex-col border-2 border-foreground bg-card p-4 rounded shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <span className="text-3xl font-black uppercase text-primary">
                0 VNĐ
              </span>
              <span className="text-xs font-bold uppercase mt-1">
                Miễn phí sử dụng
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                Không giới hạn số bộ đề
              </span>
            </div>
            <div className="flex flex-col border-2 border-foreground bg-card p-4 rounded shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <span className="text-3xl font-black uppercase text-secondary">
                AI OCR
              </span>
              <span className="text-xs font-bold uppercase mt-1">
                Bóc tách tự động
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                Quét câu hỏi &amp; đáp án
              </span>
            </div>
            <div className="flex flex-col border-2 border-foreground bg-card p-4 rounded shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <span className="text-3xl font-black uppercase text-info">
                Realtime
              </span>
              <span className="text-xs font-bold uppercase mt-1">
                Chấm điểm tức thì
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                Đồng hồ &amp; lưu đáp án
              </span>
            </div>
            <div className="flex flex-col border-2 border-foreground bg-card p-4 rounded shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <span className="text-3xl font-black uppercase text-success">
                OAuth 2.0
              </span>
              <span className="text-xs font-bold uppercase mt-1">
                Bảo mật cao
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                Đăng nhập nhanh với Google
              </span>
            </div>
          </div>
        </section>

        {/* Core Features Grid */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-6 py-20 sm:px-12"
        >
          <div className="text-center max-w-2xl mx-auto mb-14">
            <Badge
              variant="outline"
              className="border-2 border-foreground font-black uppercase mb-3"
            >
              Tính năng cốt lõi
            </Badge>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight">
              Tối ưu hóa công việc khảo thí
            </h2>
            <p className="mt-3 text-base sm:text-lg font-medium text-muted-foreground">
              Mọi công cụ cần thiết để chuẩn bị, biên tập và thực hiện bài kiểm
              tra trắc nghiệm một cách chính xác và chuyên nghiệp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature 1 */}
            <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] flex flex-col justify-between">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                    <FolderTree className="h-6 w-6" />
                  </div>
                  <Badge className="bg-primary/20 text-foreground border border-foreground font-black text-xs uppercase">
                    Quản lý tập trung
                  </Badge>
                </div>
                <CardTitle className="text-2xl font-black uppercase mt-2">
                  Ngân hàng câu hỏi thông minh
                </CardTitle>
                <CardDescription className="text-sm font-medium leading-relaxed mt-1">
                  Tổ chức các bộ đề thi theo từng môn học và chuyên đề. Dễ dàng
                  tìm kiếm câu hỏi, chỉnh sửa nội dung và tái sử dụng cho các kỳ
                  kiểm tra.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-xs font-bold border-t-2 border-foreground/10 pt-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <span>Phân loại thư viện theo chủ đề, môn học</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      Hỗ trợ dạng câu hỏi Nhiều lựa chọn &amp; Đúng / Sai
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <span>Thêm lời giải thích chi tiết cho từng phương án</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] flex flex-col justify-between">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-secondary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <Badge className="bg-secondary/20 text-foreground border border-foreground font-black text-xs uppercase">
                    Tiết kiệm 90% thời gian
                  </Badge>
                </div>
                <CardTitle className="text-2xl font-black uppercase mt-2">
                  Bóc tách tài liệu tự động (OCR)
                </CardTitle>
                <CardDescription className="text-sm font-medium leading-relaxed mt-1">
                  Chỉ cần tải lên file PDF hoặc ảnh chụp đề thi, hệ thống sẽ tự
                  động nhận dạng câu hỏi và phương án A, B, C, D để bạn duyệt
                  chỉ trong giây lát.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-xs font-bold border-t-2 border-foreground/10 pt-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" />
                    <span>
                      Bóc tách tài liệu từ tệp PDF và ảnh chụp trang sách
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" />
                    <span>
                      Hỗ trợ nhập mẫu chuẩn JSON, bảng tính Excel/CSV, Markdown
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" />
                    <span>
                      Tải lên và gộp nhiều tài liệu vào thư viện một lần
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] flex flex-col justify-between">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-info shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                    <ListChecks className="h-6 w-6" />
                  </div>
                  <Badge className="bg-info/20 text-foreground border border-foreground font-black text-xs uppercase">
                    Trực quan &amp; Khách quan
                  </Badge>
                </div>
                <CardTitle className="text-2xl font-black uppercase mt-2">
                  Làm bài thi &amp; Chấm điểm tức thì
                </CardTitle>
                <CardDescription className="text-sm font-medium leading-relaxed mt-1">
                  Trải nghiệm thi thử trực quan với đồng hồ đếm ngược, lưu tạm
                  kết quả chống mất mát và bảng điểm số chi tiết ngay sau khi
                  hoàn thành.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-xs font-bold border-t-2 border-foreground/10 pt-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-info shrink-0" />
                    <span>Đồng hồ bấm giờ và tự động thu bài khi hết giờ</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-info shrink-0" />
                    <span>
                      Bảng tổng kết điểm, tỷ lệ chính xác và danh sách câu sai
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-info shrink-0" />
                    <span>Xem lại đáp án chuẩn kèm giải thích cặn kẽ</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Feature 4 */}
            <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))] flex flex-col justify-between">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-success shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                    <Shield className="h-6 w-6" />
                  </div>
                  <Badge className="bg-success/20 text-foreground border border-foreground font-black text-xs uppercase">
                    Bảo mật &amp; Quản quyền
                  </Badge>
                </div>
                <CardTitle className="text-2xl font-black uppercase mt-2">
                  Phân quyền &amp; Cá nhân hóa
                </CardTitle>
                <CardDescription className="text-sm font-medium leading-relaxed mt-1">
                  Kiểm soát truy cập bảo mật, phân bổ vai trò giáo viên / quản
                  trị viên, tùy chỉnh giao diện Sáng / Tối tiện lợi khi làm việc
                  ban đêm.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-xs font-bold border-t-2 border-foreground/10 pt-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                    <span>Đăng nhập an toàn với tài khoản Google một chạm</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                    <span>
                      Bảng điều khiển Admin quản lý người dùng và vai trò
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                    <span>Chế độ nền Sáng / Tối (Dark Mode) tùy chọn</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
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
                  Tải lên tài liệu PDF đề thi, ảnh chụp trang sách hoặc dán cấu
                  trúc JSON/CSV có sẵn vào hệ thống.
                </p>
              </div>

              <div className="flex flex-col border-3 border-foreground bg-card p-6 rounded shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-black text-secondary">02</span>
                  <Zap className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-black uppercase mb-2">
                  Duyệt &amp; Tạo thư viện
                </h3>
                <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                  Công nghệ OCR tự động trích xuất danh sách câu hỏi và đáp án;
                  bạn chỉ cần xem lại và lưu vào thư viện bài thi.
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
              <Badge className="bg-foreground text-background border border-foreground font-black text-xs uppercase mb-3">
                Sẵn sàng trải nghiệm
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-black uppercase text-foreground leading-tight">
                Bắt đầu số hóa bài kiểm tra của bạn ngay hôm nay
              </h2>
              <p className="mt-3 text-base font-semibold text-foreground/90 leading-relaxed">
                Không cần cài đặt phức tạp. Đăng nhập và bắt đầu tạo ngân hàng
                câu hỏi chỉ trong vòng chưa đầy 2 phút.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 shrink-0">
              <Button
                asChild
                size="lg"
                className="bg-foreground text-background font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_rgba(0,0,0,0.3)] hover:bg-foreground/90 text-base px-6 py-6"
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

      {/* Footer */}
      <footer className="border-t-3 border-foreground bg-card py-10">
        <div className="mx-auto max-w-6xl px-6 sm:px-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-1">
            <div className="flex items-center gap-2 font-black uppercase tracking-wider text-base">
              <GraduationCap className="h-5 w-5" /> QuizMaker
            </div>
            <p className="text-xs font-semibold text-muted-foreground">
              Không gian chuẩn bị và ôn luyện bài kiểm tra cho giáo viên &amp;
              học sinh.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-black uppercase tracking-wide">
            <Link
              href="/dashboard"
              className="hover:text-primary transition-colors"
            >
              Thư viện đề
            </Link>
            <Link
              href="/import"
              className="hover:text-primary transition-colors"
            >
              Tải tài liệu
            </Link>
            <Link
              href="/settings"
              className="hover:text-primary transition-colors"
            >
              Cài đặt
            </Link>
            <Link
              href="/admin"
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <Shield className="h-3.5 w-3.5" /> Quản trị viên
            </Link>
            <Link
              href="/api/health"
              className="hover:text-primary transition-colors flex items-center gap-1 text-muted-foreground"
            >
              <Activity className="h-3.5 w-3.5" /> Trạng thái máy chủ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
