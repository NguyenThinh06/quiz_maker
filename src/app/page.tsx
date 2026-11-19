export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col px-6 py-10 sm:px-12">
      <header className="border-b-2 border-border pb-6 text-xl font-bold">
        Quiz Maker
      </header>
      <section className="my-auto max-w-3xl py-20" aria-labelledby="welcome">
        <h1
          id="welcome"
          className="text-4xl leading-tight font-bold tracking-tight text-balance sm:text-6xl"
        >
          Một nơi cho những bài kiểm tra của bạn.
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-relaxed">
          Tạo và quản lý thư viện câu hỏi, làm bài và theo dõi kết quả. Dành cho
          giáo viên, từ tài liệu đến bài kiểm tra.
        </p>
        <p className="mt-10 max-w-xl border-2 border-border bg-info p-5 leading-relaxed">
          Ứng dụng đang được xây dựng. Đăng nhập Google, nhập tài liệu và soạn
          câu hỏi sẽ có trong các bước tiếp theo.
        </p>
        <a
          className="mt-8 inline-block font-bold underline underline-offset-4 hover:decoration-2"
          href="/api/health"
        >
          Kiểm tra ứng dụng
        </a>
      </section>
      <footer className="border-t-2 border-border pt-6 text-sm">
        Không gian chuẩn bị bài kiểm tra của giáo viên.
      </footer>
    </main>
  );
}
