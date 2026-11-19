import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col px-6 py-10 sm:px-12">
      <header className="flex items-center justify-between border-b-3 border-foreground pb-6">
        <span className="text-2xl font-black uppercase tracking-wider">
          Quiz Maker
        </span>
        <Badge variant="secondary" className="border-2 border-foreground">
          MVP v0.1.0
        </Badge>
      </header>
      <section className="my-auto max-w-3xl py-16" aria-labelledby="welcome">
        <div className="mb-6">
          <Badge className="bg-primary text-foreground border-2 border-foreground font-bold">
            Dành cho giáo viên
          </Badge>
        </div>
        <h1
          id="welcome"
          className="text-4xl leading-tight font-black tracking-tight text-balance sm:text-6xl uppercase"
        >
          Một nơi cho những bài kiểm tra của bạn.
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-relaxed font-medium">
          Tạo và quản lý thư viện câu hỏi, làm bài và theo dõi kết quả. Dành cho
          giáo viên, từ tài liệu đến bài kiểm tra.
        </p>

        <Card className="mt-10 border-3 border-foreground bg-info shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader>
            <CardTitle className="text-xl font-bold uppercase">
              Hệ thống neobrutalism đã sẵn sàng
            </CardTitle>
            <CardDescription className="text-foreground/90 font-medium text-base">
              Bộ component BoldKit đã được tích hợp thành công. Tính năng quản
              lý thư viện và soạn câu hỏi đang được triển khai.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 pt-2">
              <Button asChild variant="default" size="lg">
                <Link href="/api/health">Kiểm tra ứng dụng</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
      <footer className="border-t-3 border-foreground pt-6 text-sm font-bold uppercase tracking-wide">
        Không gian chuẩn bị bài kiểm tra của giáo viên.
      </footer>
    </main>
  );
}
