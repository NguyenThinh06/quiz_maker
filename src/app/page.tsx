import Link from "next/link";
import { auth } from "@/lib/auth/auth";
import {
  BookOpen,
  UploadCloud,
  Shield,
  LogIn,
  Activity,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function Home() {
  const session = await auth();

  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col px-6 py-10 sm:px-12">
      {/* Top Header */}
      <header className="flex items-center justify-between border-b-3 border-foreground pb-6">
        <span className="text-2xl font-black uppercase tracking-wider flex items-center gap-2">
          Quiz Maker
        </span>
        <div className="flex items-center gap-3">
          {session?.user?.id ? (
            <>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href="/dashboard">
                  <BookOpen className="mr-1.5 h-4 w-4" /> Dashboard
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Link href="/settings">
                  <Settings className="mr-1.5 h-4 w-4" /> Cài đặt
                </Link>
              </Button>
            </>
          ) : (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <Link href="/login">
                <LogIn className="mr-1.5 h-4 w-4" /> Đăng nhập
              </Link>
            </Button>
          )}
          <Badge variant="secondary" className="border-2 border-foreground">
            MVP v0.1.0
          </Badge>
        </div>
      </header>

      {/* Hero Section */}
      <section className="my-auto py-12" aria-labelledby="welcome">
        <div className="mb-4">
          <Badge className="bg-primary text-foreground border-2 border-foreground font-bold uppercase">
            Dành cho giáo viên &amp; học sinh
          </Badge>
        </div>
        <h1
          id="welcome"
          className="text-4xl leading-tight font-black tracking-tight text-balance sm:text-6xl uppercase"
        >
          Một nơi cho những bài kiểm tra của bạn.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed font-medium">
          Tạo và quản lý thư viện câu hỏi, bóc tách tài liệu thông minh qua OCR,
          làm bài thi trắc nghiệm và theo dõi kết quả chi tiết.
        </p>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap gap-4">
          <Button
            asChild
            size="lg"
            className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <Link href="/dashboard">
              <BookOpen className="mr-2 h-5 w-5" /> Vào Dashboard thư viện
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-2 border-foreground font-bold uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href="/import">
              <UploadCloud className="mr-2 h-5 w-5" /> Tải tài liệu
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="border-2 border-foreground font-bold uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/api/health" tabIndex={1}>
              <Activity className="mr-2 h-5 w-5" /> Kiểm tra ứng dụng
            </Link>
          </Button>
        </div>

        {/* Feature Cards Grid */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <CardHeader className="pb-2">
              <Badge className="w-fit bg-primary text-foreground border border-foreground font-black text-xs">
                Bước 5
              </Badge>
              <CardTitle className="text-base font-black uppercase mt-2">
                Quản lý Thư viện
              </CardTitle>
              <CardDescription className="text-xs font-semibold">
                Tạo, chỉnh sửa, xóa và tổ chức các bộ câu hỏi ôn tập theo môn
                học.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <CardHeader className="pb-2">
              <Badge className="w-fit bg-secondary text-foreground border border-foreground font-black text-xs">
                Bước 6
              </Badge>
              <CardTitle className="text-base font-black uppercase mt-2">
                Soạn câu hỏi
              </CardTitle>
              <CardDescription className="text-xs font-semibold">
                Soạn thảo câu hỏi trắc nghiệm, đúng/sai, chọn đáp án đúng và lời
                giải.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <CardHeader className="pb-2">
              <Badge className="w-fit bg-info text-foreground border border-foreground font-black text-xs">
                Bước 7 &amp; 8
              </Badge>
              <CardTitle className="text-base font-black uppercase mt-2">
                Bóc tách OCR
              </CardTitle>
              <CardDescription className="text-xs font-semibold">
                Kéo thả file PDF / ảnh và tự động nhận dạng thành bộ đề thi trắc
                nghiệm.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <CardHeader className="pb-2">
              <Badge className="w-fit bg-success text-foreground border border-foreground font-black text-xs">
                Bước 9 &amp; 10
              </Badge>
              <CardTitle className="text-base font-black uppercase mt-2">
                Làm bài &amp; Chấm điểm
              </CardTitle>
              <CardDescription className="text-xs font-semibold">
                Làm bài trắc nghiệm tính giờ, chấm điểm tự động và xem bảng câu
                sai.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t-3 border-foreground pt-6 text-sm font-bold uppercase tracking-wide">
        <span>Không gian chuẩn bị bài kiểm tra của giáo viên.</span>
        <div className="flex items-center gap-4 text-xs">
          <Link
            href="/admin"
            className="hover:underline flex items-center gap-1"
          >
            <Shield className="h-3.5 w-3.5" /> Quản trị viên
          </Link>
          <Link href="/api/health" className="hover:underline">
            Trạng thái máy chủ
          </Link>
        </div>
      </footer>
    </main>
  );
}
