import { getPageSession } from "@/lib/auth/page-session";
import { getPublicLibraries } from "@/services/library.service";
import { ExploreClient } from "@/components/explore/explore-client";

export const metadata = {
  title: "Kho đề thi cộng đồng - Quiz Maker",
  description:
    "Khám phá các bộ câu hỏi trắc nghiệm công khai, làm bài thi trực tuyến và lưu về thư viện cá nhân.",
};

export default async function ExplorePage() {
  const [session, { items }] = await Promise.all([
    getPageSession("/explore"),
    getPublicLibraries({ limit: 100 }),
  ]);

  return (
    <ExploreClient
      initialLibraries={items}
      isLoggedIn={!!session?.user?.id}
      userEmail={session?.user?.email}
    />
  );
}
