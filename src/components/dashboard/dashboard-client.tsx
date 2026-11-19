"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  BookOpen,
  Trash2,
  Edit3,
  ArrowUpDown,
  UploadCloud,
  Sparkles,
  Settings,
  Home,
  Award,
  Clock,
  Eye,
  RotateCw,
  ArrowRight,
  FileText,
  CheckCircle2,
  GraduationCap,
  Play,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface LibraryItem {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count?: {
    questions: number;
  };
}

export interface SourceItem {
  id: string;
  fileName: string;
  fileKey: string;
  fileSize: number;
  mimeType: string;
  status: string;
  createdAt: Date | string;
  libraryId?: string | null;
  library?: {
    id: string;
    name: string;
  } | null;
}

export interface SourceOption {
  id: string;
  fileName: string;
  mimeType: string;
  status: string;
  createdAt: Date | string;
}

export interface AttemptItem {
  id: string;
  libraryId: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  status?: string;
  startedAt: Date | string;
  completedAt?: Date | string | null;
  createdAt: Date | string;
  library: {
    id: string;
    name: string;
    topic: string | null;
  };
}

interface DashboardClientProps {
  initialLibraries: LibraryItem[];
  initialSources?: SourceItem[];
  availableSources?: SourceOption[];
  initialAttempts?: AttemptItem[];
  userEmail?: string | null;
}

export function DashboardClient({
  initialLibraries,
  initialSources = [],
  availableSources = [],
  initialAttempts = [],
  userEmail,
}: DashboardClientProps) {
  const router = useRouter();

  // Active Tab
  const [activeTab, setActiveTab] = React.useState<string>("home");

  // State
  const [libraries, setLibraries] =
    React.useState<LibraryItem[]>(initialLibraries);
  const [sources] = React.useState<SourceItem[]>(
    initialSources.length > 0
      ? initialSources
      : (availableSources as unknown as SourceItem[]),
  );
  const [attempts] = React.useState<AttemptItem[]>(initialAttempts);

  const [search, setSearch] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc");

  // Create Library Modal
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [selectedSourceIds, setSelectedSourceIds] = React.useState<string[]>(
    [],
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

  // Edit Library Modal
  const [editingLib, setEditingLib] = React.useState<LibraryItem | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editTopic, setEditTopic] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");

  // Delete Library Modal
  const [deletingLib, setDeletingLib] = React.useState<LibraryItem | null>(
    null,
  );

  // Quick Quiz Select Modal
  const [isQuizSelectOpen, setIsQuizSelectOpen] = React.useState(false);

  // Available completed sources for library import
  const completedSources = React.useMemo(() => {
    return sources.filter((s) => s.status === "COMPLETED");
  }, [sources]);

  // Filtered & Sorted Libraries
  const filteredLibraries = React.useMemo(() => {
    return libraries
      .filter((lib) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          lib.name.toLowerCase().includes(q) ||
          (lib.topic && lib.topic.toLowerCase().includes(q)) ||
          (lib.description && lib.description.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt).getTime();
        const dateB = new Date(b.updatedAt).getTime();
        return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
      });
  }, [libraries, search, sortOrder]);

  // Statistics
  const avgScore = React.useMemo(() => {
    if (attempts.length === 0) return 0;
    const totalPercentage = attempts.reduce((acc, curr) => {
      const pct =
        curr.totalQuestions > 0
          ? (curr.correctCount / curr.totalQuestions) * 100
          : 0;
      return acc + pct;
    }, 0);
    return Math.round(totalPercentage / attempts.length);
  }, [attempts]);

  const formatDate = (dateVal: Date | string) => {
    try {
      const d = new Date(dateVal);
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return String(dateVal);
    }
  };

  const formatDuration = (
    started: Date | string,
    completed?: Date | string | null,
  ) => {
    if (!completed) return "Chưa hoàn thành";
    try {
      const start = new Date(started).getTime();
      const end = new Date(completed).getTime();
      const diffSecs = Math.max(0, Math.round((end - start) / 1000));
      const mins = Math.floor(diffSecs / 60);
      const secs = diffSecs % 60;
      return mins > 0 ? `${mins} phút ${secs} giây` : `${secs} giây`;
    } catch {
      return "0 giây";
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage("Tên thư viện không được để trống");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    if (selectedSourceIds.length > 0) {
      try {
        const res = await fetch("/api/libraries/import-sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            topic: topic.trim() || undefined,
            sourceIds: selectedSourceIds,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Không thể tạo thư viện từ tài liệu");
        }

        setLibraries((prev) => [data.data, ...prev]);
        setName("");
        setTopic("");
        setDescription("");
        setSelectedSourceIds([]);
        setIsCreateOpen(false);
        router.push(`/library/${data.data.id}`);
        return;
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : "Đã có lỗi xảy ra",
        );
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/libraries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, topic, description }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể tạo thư viện");
      }

      const { data } = await res.json();
      setLibraries((prev) => [data, ...prev]);
      setName("");
      setTopic("");
      setDescription("");
      setSelectedSourceIds([]);
      setIsCreateOpen(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLib || !editName.trim()) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/libraries/${editingLib.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          topic: editTopic,
          description: editDescription,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể cập nhật thư viện");
      }

      const { data } = await res.json();
      setLibraries((prev) =>
        prev.map((lib) => (lib.id === editingLib.id ? data : lib)),
      );
      setEditingLib(null);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingLib) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/libraries/${deletingLib.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xóa thư viện");
      }

      setLibraries((prev) => prev.filter((lib) => lib.id !== deletingLib.id));
      setDeletingLib(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Không thể xóa thư viện");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateWithSource = (sourceId: string, defaultName: string) => {
    setName(`Bộ đề từ ${defaultName.replace(/\.[^/.]+$/, "")}`);
    setTopic("Tài liệu đã bóc tách");
    setDescription("");
    setSelectedSourceIds([sourceId]);
    setErrorMessage("");
    setIsCreateOpen(true);
  };

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <header className="flex flex-col gap-4 border-b-3 border-foreground pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl flex items-center gap-2">
              <GraduationCap className="h-8 w-8 text-primary" />
              Bảng điều khiển
            </h1>
            <Badge
              variant="secondary"
              className="border-2 border-foreground font-black uppercase"
            >
              {userEmail ? userEmail.split("@")[0] : "Giáo viên"}
            </Badge>
          </div>
          <p className="mt-1 text-sm font-medium text-foreground/80">
            Hệ thống quản lý thư viện câu hỏi, bóc tách tài liệu và ôn luyện
            kiểm tra.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-bold shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href="/settings">
              <Settings className="mr-2 h-4 w-4" />
              Cài đặt
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-2 border-foreground font-bold shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent"
          >
            <Link href="/import">
              <UploadCloud className="mr-2 h-4 w-4" />
              Tải tài liệu
            </Link>
          </Button>
          <Button
            onClick={() => {
              setErrorMessage("");
              setIsCreateOpen(true);
            }}
            className="bg-primary text-foreground font-black uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            Tạo thư viện mới
          </Button>
        </div>
      </header>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 border-3 border-foreground bg-card p-1.5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] h-auto">
          <TabsTrigger
            value="home"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Home className="mr-2 h-4 w-4" /> Tổng quan
          </TabsTrigger>
          <TabsTrigger
            value="libraries"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <BookOpen className="mr-2 h-4 w-4" /> Thư viện ({libraries.length})
          </TabsTrigger>
          <TabsTrigger
            value="sources"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <UploadCloud className="mr-2 h-4 w-4" /> Tài liệu ({sources.length})
          </TabsTrigger>
          <TabsTrigger
            value="attempts"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Award className="mr-2 h-4 w-4" /> Lịch sử thi ({attempts.length})
          </TabsTrigger>
        </TabsList>

        {/* -------------------- TAB 1: HOME (TỔNG QUAN) -------------------- */}
        <TabsContent value="home" className="mt-6 space-y-8">
          {/* Welcome Banner Card */}
          <div className="border-3 border-foreground bg-card p-6 sm:p-8 rounded shadow-[5px_5px_0px_hsl(var(--shadow-color))] flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex-1 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-foreground bg-primary/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Trung tâm khảo thí &amp; chuẩn bị đề thi
              </div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                Xin chào{userEmail ? `, ${userEmail.split("@")[0]}` : ""}! 👋
              </h2>
              <p className="text-sm sm:text-base font-medium text-muted-foreground leading-relaxed">
                Tất cả công cụ chuẩn bị bài kiểm tra của bạn đã sẵn sàng. Bạn có
                thể tạo thư viện đề thi, bóc tách tài liệu thông minh qua
                DeepDoc + VietOCR AI, và xem lại chi tiết kết quả những lần làm
                bài.
              </p>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-primary">
                    {libraries.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Thư viện đề
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-secondary">
                    {sources.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Tài liệu tải lên
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-info">
                    {attempts.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Lượt làm bài
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-success">
                    {avgScore}%
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Điểm TB đúng
                  </p>
                </div>
              </div>
            </div>

            {/* Illustration Graphic */}
            <div className="hidden lg:flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border-3 border-foreground bg-primary shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
              <GraduationCap className="h-20 w-20 text-foreground" />
            </div>
          </div>

          {/* Large Action Buttons (Các button to để vào từng tính năng) */}
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Lối tắt tính năng chính
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Button 1: Thư viện đề */}
              <Card
                onClick={() => setActiveTab("libraries")}
                className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all cursor-pointer flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-primary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <Badge className="bg-primary/20 text-foreground border border-foreground font-black text-xs uppercase">
                      {libraries.length} Bộ đề
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-black uppercase">
                    Thư viện đề thi
                  </CardTitle>
                  <CardDescription className="text-xs font-semibold mt-1">
                    Quản lý các bộ câu hỏi ôn tập, soạn câu hỏi trắc nghiệm
                    &amp; Đúng/Sai, gắn thẻ chuyên đề.
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-0">
                  <Button
                    size="sm"
                    className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    Vào Thư viện đề <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>

              {/* Button 2: Tải tài liệu */}
              <Card
                onClick={() => setActiveTab("sources")}
                className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all cursor-pointer flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-secondary shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <Badge className="bg-secondary/20 text-foreground border border-foreground font-black text-xs uppercase">
                      {sources.length} Tệp
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-black uppercase">
                    Tài liệu đã tải lên
                  </CardTitle>
                  <CardDescription className="text-xs font-semibold mt-1">
                    Bóc tách tài liệu từ PDF, ảnh chụp trang sách, file JSON và
                    Excel/CSV với DeepDoc + VietOCR AI.
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                  >
                    Xem tài liệu &amp; OCR{" "}
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>

              {/* Button 3: Làm bài kiểm tra */}
              <Card
                onClick={() => {
                  if (libraries.length > 0) {
                    setIsQuizSelectOpen(true);
                  } else {
                    setActiveTab("libraries");
                  }
                }}
                className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all cursor-pointer flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-info shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                      <Play className="h-6 w-6 fill-current" />
                    </div>
                    <Badge className="bg-info/20 text-foreground border border-foreground font-black text-xs uppercase">
                      Tính giờ
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-black uppercase">
                    Làm bài kiểm tra
                  </CardTitle>
                  <CardDescription className="text-xs font-semibold mt-1">
                    Bắt đầu phiên làm bài thi trắc nghiệm bấm giờ, tự động lưu
                    đáp án và chấm điểm tức thì.
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-0">
                  <Button
                    size="sm"
                    className="w-full bg-info text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    Bắt đầu thi ngay <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>

              {/* Button 4: Review Attempts */}
              <Card
                onClick={() => setActiveTab("attempts")}
                className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all cursor-pointer flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-foreground bg-success shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                      <Award className="h-6 w-6" />
                    </div>
                    <Badge className="bg-success/20 text-foreground border border-foreground font-black text-xs uppercase">
                      {attempts.length} Lượt thi
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-black uppercase">
                    Xem lại bài thi
                  </CardTitle>
                  <CardDescription className="text-xs font-semibold mt-1">
                    Xem lại điểm số, tỷ lệ đúng/sai và lời giải thích cặn kẽ cho
                    từng câu hỏi đã làm.
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-0">
                  <Button
                    size="sm"
                    className="w-full bg-success text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    Lịch sử làm bài <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>

          {/* Recent Attempts Widget on Home */}
          {attempts.length > 0 && (
            <div className="border-t-3 border-foreground pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Các lần thi gần nhất
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("attempts")}
                  className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  Xem tất cả ({attempts.length})
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {attempts.slice(0, 3).map((a) => {
                  const pct =
                    a.totalQuestions > 0
                      ? Math.round((a.correctCount / a.totalQuestions) * 100)
                      : 0;
                  return (
                    <Card
                      key={a.id}
                      className="border-2 border-foreground bg-card shadow-[3px_3px_0px_hsl(var(--shadow-color))] flex flex-col justify-between"
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge
                            variant="outline"
                            className="border border-foreground font-bold text-xs"
                          >
                            {a.library.topic || "Trắc nghiệm"}
                          </Badge>
                          <span className="text-xs font-semibold text-muted-foreground">
                            {formatDate(a.startedAt)}
                          </span>
                        </div>
                        <CardTitle className="text-base font-black uppercase truncate">
                          {a.library.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pb-3">
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black text-primary">
                              {a.score.toFixed(1)}
                            </span>
                            <span className="text-xs font-bold text-muted-foreground">
                              / 10 điểm
                            </span>
                          </div>
                          <Badge className="bg-primary/20 text-foreground border border-foreground font-black text-xs">
                            {pct}% ({a.correctCount}/{a.totalQuestions} câu)
                          </Badge>
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0">
                        <Button
                          asChild
                          size="sm"
                          className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        >
                          <Link href={`/quiz/results/${a.id}`}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem lại chi
                            tiết
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>

        {/* -------------------- TAB 2: LIBRARIES (THƯ VIỆN) -------------------- */}
        <TabsContent value="libraries" className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b-2 border-foreground/20 pb-4">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-primary" />
                Thư viện đề thi ({filteredLibraries.length})
              </h2>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                Tổ chức, tìm kiếm và tạo các bộ đề thi trắc nghiệm.
              </p>
            </div>
            <Button
              onClick={() => {
                setErrorMessage("");
                setIsCreateOpen(true);
              }}
              className="bg-primary text-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              Tạo thư viện mới
            </Button>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm theo tên, chủ đề hoặc mô tả..."
                className="border-2 border-foreground pl-9 font-medium shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              />
            </div>

            <Button
              variant="outline"
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              <ArrowUpDown className="mr-2 h-4 w-4" />
              Sắp xếp: {sortOrder === "desc" ? "Mới nhất" : "Cũ nhất"}
            </Button>
          </div>

          {/* Grid of Libraries */}
          {filteredLibraries.length === 0 ? (
            <Card className="border-3 border-foreground bg-card text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))] py-12">
              <CardContent className="flex flex-col items-center justify-center space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-foreground bg-muted shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <BookOpen className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black uppercase">
                    {search
                      ? "Không tìm thấy thư viện phù hợp"
                      : "Chưa có thư viện nào"}
                  </h3>
                  <p className="text-sm font-medium text-muted-foreground max-w-md">
                    {search
                      ? "Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc."
                      : "Bắt đầu bằng cách tạo thư viện câu hỏi đầu tiên của bạn để chuẩn bị đề thi."}
                  </p>
                </div>
                {!search && (
                  <Button
                    onClick={() => {
                      setErrorMessage("");
                      setIsCreateOpen(true);
                    }}
                    className="bg-primary text-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Tạo thư viện đầu tiên
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredLibraries.map((lib) => {
                const questionCount = lib._count?.questions || 0;
                return (
                  <Card
                    key={lib.id}
                    className="flex flex-col justify-between border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <Badge
                          variant="secondary"
                          className="border border-foreground font-bold text-xs uppercase"
                        >
                          {lib.topic || "Chung"}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="border border-foreground font-bold text-xs"
                        >
                          {questionCount} câu hỏi
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 line-clamp-1 text-xl font-black uppercase">
                        {lib.name}
                      </CardTitle>
                      {lib.description && (
                        <CardDescription className="line-clamp-2 text-xs font-semibold">
                          {lib.description}
                        </CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="pt-0">
                      <div className="flex flex-col gap-2">
                        <Button
                          asChild
                          className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        >
                          <Link href={`/library/${lib.id}`}>
                            <BookOpen className="mr-2 h-4 w-4" /> Soạn &amp;
                            Quản lý câu hỏi
                          </Link>
                        </Button>

                        {questionCount > 0 && (
                          <Button
                            asChild
                            variant="secondary"
                            className="w-full font-bold uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                          >
                            <Link href={`/quiz/take/${lib.id}`}>
                              <Play className="mr-2 h-4 w-4 fill-current" /> Làm
                              bài thi
                            </Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>

                    <CardFooter className="flex items-center justify-between border-t-2 border-foreground/10 pt-3 text-xs font-bold text-muted-foreground">
                      <span>Cập nhật: {formatDate(lib.updatedAt)}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingLib(lib);
                            setEditName(lib.name);
                            setEditTopic(lib.topic || "");
                            setEditDescription(lib.description || "");
                          }}
                          className="h-8 w-8 hover:bg-accent border border-foreground/20"
                          title="Chỉnh sửa thông tin"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingLib(lib)}
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 border border-foreground/20"
                          title="Xóa thư viện"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* -------------------- TAB 3: SOURCES (TÀI LIỆU) -------------------- */}
        <TabsContent value="sources" className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b-2 border-foreground/20 pb-4">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                <UploadCloud className="h-6 w-6 text-secondary" />
                Tài liệu đã tải lên ({sources.length})
              </h2>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                Tài liệu PDF, ảnh scan đề thi, file JSON và CSV đã đưa lên hệ
                thống.
              </p>
            </div>
            <Button
              asChild
              className="bg-secondary text-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-secondary/90"
            >
              <Link href="/import">
                <Plus className="mr-2 h-4 w-4" />
                Tải tài liệu mới
              </Link>
            </Button>
          </div>

          {sources.length === 0 ? (
            <Card className="border-3 border-foreground bg-card text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))] py-12">
              <CardContent className="flex flex-col items-center justify-center space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-foreground bg-muted shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <UploadCloud className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black uppercase">
                    Chưa có tài liệu nào
                  </h3>
                  <p className="text-sm font-medium text-muted-foreground max-w-md">
                    Tải lên file PDF, hình ảnh đề thi hoặc tệp JSON/CSV để tự
                    động trích xuất thành ngân hàng câu hỏi.
                  </p>
                </div>
                <Button
                  asChild
                  className="bg-primary text-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                >
                  <Link href="/import">
                    <UploadCloud className="mr-2 h-4 w-4" /> Tải tài liệu ngay
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sources.map((s) => (
                <Card
                  key={s.id}
                  className="flex flex-col justify-between border-2 border-foreground bg-card p-4 rounded shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge
                        variant="secondary"
                        className="border border-foreground font-bold text-[10px] uppercase truncate max-w-[150px]"
                      >
                        {s.mimeType}
                      </Badge>
                      <Badge
                        className={`text-[10px] font-black uppercase border border-foreground ${
                          s.status === "COMPLETED"
                            ? "bg-success text-foreground"
                            : s.status === "PROCESSING"
                              ? "bg-warning text-foreground animate-pulse"
                              : s.status === "FAILED"
                                ? "bg-destructive text-white"
                                : "bg-muted text-foreground"
                        }`}
                      >
                        {s.status === "COMPLETED"
                          ? "Hoàn thành"
                          : s.status === "PROCESSING"
                            ? "Đang xử lý"
                            : s.status === "FAILED"
                              ? "Thất bại"
                              : "Chờ xử lý"}
                      </Badge>
                    </div>
                    <h3
                      className="mt-2 text-base font-black uppercase truncate flex items-center gap-1.5"
                      title={s.fileName}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      {s.fileName}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                      {(s.fileSize / 1024 / 1024).toFixed(2)} MB •{" "}
                      {formatDate(s.createdAt)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 pt-2 border-t border-foreground/10">
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="w-full border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent text-xs"
                    >
                      <Link href={`/ocr/preview/${s.id}`}>
                        <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem trước &amp;
                        Bóc tách
                      </Link>
                    </Button>

                    {s.status === "COMPLETED" && (
                      <Button
                        size="sm"
                        onClick={() => openCreateWithSource(s.id, s.fileName)}
                        className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 text-xs"
                      >
                        <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Tạo thư viện
                        từ file này
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* -------------------- TAB 4: ATTEMPTS (LỊCH SỬ THI & REVIEW) -------------------- */}
        <TabsContent value="attempts" className="mt-6 space-y-6">
          <div className="flex flex-col gap-2 border-b-2 border-foreground/20 pb-4">
            <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              <Award className="h-6 w-6 text-success" />
              Lịch sử làm bài &amp; Xem lại kết quả ({attempts.length})
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              Toàn bộ các bài kiểm tra trắc nghiệm bạn đã tham gia. Nhấn vào
              &quot;Xem lại kết quả&quot; để đối chiếu bảng câu hỏi và giải
              thích chi tiết.
            </p>
          </div>

          {attempts.length === 0 ? (
            <Card className="border-3 border-foreground bg-card text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))] py-12">
              <CardContent className="flex flex-col items-center justify-center space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-foreground bg-muted shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <Award className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black uppercase">
                    Chưa có lượt làm bài nào
                  </h3>
                  <p className="text-sm font-medium text-muted-foreground max-w-md">
                    Bạn chưa hoàn thành bài kiểm tra nào. Hãy chọn một thư viện
                    câu hỏi để bắt đầu thử sức và tính điểm!
                  </p>
                </div>
                <Button
                  onClick={() => setActiveTab("libraries")}
                  className="bg-primary text-foreground font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                >
                  <BookOpen className="mr-2 h-4 w-4" /> Khám phá thư viện đề thi
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {attempts.map((a) => {
                const percentage =
                  a.totalQuestions > 0
                    ? Math.round((a.correctCount / a.totalQuestions) * 100)
                    : 0;
                return (
                  <Card
                    key={a.id}
                    className="flex flex-col justify-between border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge
                          variant="secondary"
                          className="border border-foreground font-bold text-xs uppercase"
                        >
                          {a.library.topic || "Trắc nghiệm"}
                        </Badge>
                        <Badge
                          className={`border border-foreground font-black text-xs uppercase ${
                            percentage >= 80
                              ? "bg-success text-foreground"
                              : percentage >= 50
                                ? "bg-warning text-foreground"
                                : "bg-destructive text-white"
                          }`}
                        >
                          {percentage}% Đúng
                        </Badge>
                      </div>
                      <CardTitle className="text-lg font-black uppercase line-clamp-1">
                        {a.library.name}
                      </CardTitle>
                      <CardDescription className="text-xs font-semibold text-muted-foreground">
                        Ngày làm: {formatDate(a.startedAt)}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-3 pb-3">
                      <div className="border-2 border-foreground bg-accent/20 p-3 rounded">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-bold uppercase text-muted-foreground">
                            Điểm số
                          </span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black text-primary">
                              {a.score.toFixed(1)}
                            </span>
                            <span className="text-xs font-bold text-muted-foreground">
                              / 10 điểm
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs font-bold text-foreground/80 px-1">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-success" />
                          {a.correctCount} / {a.totalQuestions} câu đúng
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          {formatDuration(a.startedAt, a.completedAt)}
                        </span>
                      </div>
                    </CardContent>

                    <CardFooter className="pt-0 flex flex-col gap-2">
                      <Button
                        asChild
                        className="w-full bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                      >
                        <Link href={`/quiz/results/${a.id}`}>
                          <Eye className="mr-1.5 h-4 w-4" /> Xem lại kết quả
                          &amp; Giải thích
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="w-full border-2 border-foreground font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent text-xs"
                      >
                        <Link href={`/quiz/take/${a.libraryId}`}>
                          <RotateCw className="mr-1.5 h-3.5 w-3.5" /> Thi lại đề
                          này
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* -------------------- CREATE LIBRARY MODAL -------------------- */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase">
              Tạo thư viện câu hỏi mới
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Nhập thông tin thư viện đề thi và tùy chọn nhập câu hỏi từ tài
              liệu đã có.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            {errorMessage && (
              <div className="border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">
                Tên thư viện *
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Kiểm tra Toán 12 - Học kỳ 1"
                className="border-2 border-foreground font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">
                Chủ đề / Môn học
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="VD: Toán học, Vật lý, Tiếng Anh..."
                className="border-2 border-foreground font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">Mô tả</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú về bộ đề, thời lượng gợi ý, nội dung ôn tập..."
                className="border-2 border-foreground font-medium"
                rows={2}
              />
            </div>

            {/* Optional Source Import */}
            {completedSources.length > 0 && (
              <div className="border-2 border-primary/60 bg-primary/10 p-3 rounded">
                <div className="flex items-center justify-between pb-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-black uppercase text-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Nhập câu hỏi từ tài liệu ({selectedSourceIds.length}/
                    {completedSources.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        selectedSourceIds.length === completedSources.length
                      ) {
                        setSelectedSourceIds([]);
                      } else {
                        setSelectedSourceIds(completedSources.map((s) => s.id));
                      }
                    }}
                    className="text-[11px] font-bold text-primary underline hover:text-primary/80"
                  >
                    {selectedSourceIds.length === completedSources.length
                      ? "Bỏ chọn tất cả"
                      : "Chọn tất cả"}
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {completedSources.map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 p-1.5 border border-foreground/30 bg-background rounded text-xs cursor-pointer hover:bg-accent/40"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSourceIds.includes(s.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedSourceIds((prev) => [...prev, s.id]);
                          } else {
                            setSelectedSourceIds((prev) =>
                              prev.filter((id) => id !== s.id),
                            );
                          }
                        }}
                        className="h-4 w-4 rounded border-2 border-foreground accent-primary"
                      />
                      <span
                        className="truncate font-semibold flex-1"
                        title={s.fileName}
                      >
                        {s.fileName}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setIsCreateOpen(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting ? "Đang xử lý..." : "Tạo thư viện"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* -------------------- EDIT LIBRARY MODAL -------------------- */}
      <Dialog
        open={!!editingLib}
        onOpenChange={(open) => !open && setEditingLib(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase">
              Chỉnh sửa thông tin thư viện
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Cập nhật tên, chủ đề và mô tả bộ đề thi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEdit} className="space-y-4">
            {errorMessage && (
              <div className="border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">
                Tên thư viện *
              </label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="border-2 border-foreground font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">
                Chủ đề / Môn học
              </label>
              <Input
                value={editTopic}
                onChange={(e) => setEditTopic(e.target.value)}
                className="border-2 border-foreground font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase">Mô tả</label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="border-2 border-foreground font-medium"
                rows={2}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setEditingLib(null)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-foreground font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* -------------------- DELETE LIBRARY MODAL -------------------- */}
      <Dialog
        open={!!deletingLib}
        onOpenChange={(open) => !open && setDeletingLib(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase text-destructive">
              Xác nhận xóa thư viện
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Hành động này sẽ xóa vĩnh viễn thư viện &quot;{deletingLib?.name}
              &quot; và toàn bộ câu hỏi liên quan.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setDeletingLib(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="bg-destructive text-white font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/90"
            >
              {isSubmitting ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- QUICK QUIZ SELECT MODAL -------------------- */}
      <Dialog open={isQuizSelectOpen} onOpenChange={setIsQuizSelectOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
              <Play className="h-5 w-5 fill-current text-primary" />
              Chọn đề thi để bắt đầu
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Chọn một bộ đề thi từ danh sách bên dưới để bắt đầu làm bài thi
              trắc nghiệm tính giờ.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-64 overflow-y-auto space-y-2 py-2">
            {libraries.filter((l) => (l._count?.questions || 0) > 0).length ===
            0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground font-semibold">
                Chưa có thư viện nào có câu hỏi. Hãy vào phần Thư viện để thêm
                câu hỏi trước!
              </div>
            ) : (
              libraries
                .filter((l) => (l._count?.questions || 0) > 0)
                .map((lib) => (
                  <div
                    key={lib.id}
                    onClick={() => {
                      setIsQuizSelectOpen(false);
                      router.push(`/quiz/take/${lib.id}`);
                    }}
                    className="p-3 border-2 border-foreground bg-background rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent/40 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div>
                      <h4 className="font-black uppercase text-sm truncate max-w-[240px]">
                        {lib.name}
                      </h4>
                      <p className="text-[11px] font-bold text-muted-foreground">
                        {lib.topic || "Trắc nghiệm"} •{" "}
                        {lib._count?.questions || 0} câu hỏi
                      </p>
                    </div>
                    <Button
                      size="sm"
                      className="bg-primary text-foreground font-bold uppercase border border-foreground text-xs"
                    >
                      Bắt đầu
                    </Button>
                  </div>
                ))
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsQuizSelectOpen(false)}
              className="border-2 border-foreground font-bold text-xs"
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
