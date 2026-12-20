import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/900.css";
import "./globals.css";
import { ThemeProvider } from "@/hooks/use-theme";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Quiz Maker",
  description: "Tạo và quản lý bài kiểm tra cho giáo viên.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <ThemeProvider defaultTheme="system" storageKey="boldkit-theme">
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
