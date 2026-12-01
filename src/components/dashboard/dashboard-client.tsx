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
  Play,
  Layers,
  LogIn,
  ShieldAlert,
  Globe,
  Share2,
  Lock,
  GraduationCap,
  Check,
  FileCheck,
  KeyRound,
} from "lucide-react";
import { CreateExamDialog } from "@/components/exam/create-exam-dialog";
import { EditExamDialog } from "@/components/exam/edit-exam-dialog";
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
import { toast } from "sonner";

import {
  SettingsClient,
  type UserProfile,
} from "@/components/settings/settings-client";

export interface LibraryItem {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
  isPublic?: boolean;
  shareCode?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count?: {
    questions: number;
  };
}

export interface SourceItem {
  id: string;
  fileName: string;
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
  examId?: string | null;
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
  exam?: {
    id: string;
    shareCode: string;
    allowRetake: boolean;
    maxAttempts: number | null;
    isActive: boolean;
  } | null;
}

export interface DashboardExamItem {
  id: string;
  libraryId: string;
  creatorId: string;
  title: string;
  description: string | null;
  questionCount: number;
  timeLimitMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  shareCode: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  library: {
    id: string;
    name: string;
    topic: string | null;
  };
  _count?: {
    attempts: number;
  };
}

interface DashboardClientProps {
  initialLibraries: LibraryItem[];
  initialSources?: SourceItem[];
  availableSources?: SourceOption[];
  initialAttempts?: AttemptItem[];
  initialExams?: DashboardExamItem[];
  userEmail?: string | null;
  userProfile?: UserProfile | null;
  isLoggedIn?: boolean;
}

export function DashboardClient({
  initialLibraries,
  initialSources = [],
  availableSources = [],
  initialAttempts = [],
  initialExams = [],
  userEmail,
  userProfile,
  isLoggedIn = true,
}: DashboardClientProps) {
  const router = useRouter();

  // Active Tab
  const [activeTab, setActiveTab] = React.useState<string>("home");

  // Auth requirement modal
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState(false);

  const requireAuth = (callback?: () => void) => {
    if (!isLoggedIn) {
      setIsAuthModalOpen(true);
      toast.error("Bạn phải đăng nhập để sử dụng tính năng này!");
      return false;
    }
    callback?.();
    return true;
  };

  // State
  const [libraries, setLibraries] =
    React.useState<LibraryItem[]>(initialLibraries);
  const [sources, setSources] = React.useState<SourceItem[]>(
    initialSources.length > 0
      ? initialSources
      : (availableSources as unknown as SourceItem[]),
  );
  const [attempts, setAttempts] =
    React.useState<AttemptItem[]>(initialAttempts);

  // Source selection and deletion states
  const [selectedDashboardSourceIds, setSelectedDashboardSourceIds] =
    React.useState<string[]>([]);
  const [deletingDashboardSource, setDeletingDashboardSource] =
    React.useState<SourceItem | null>(null);
  const [isDeleteSelectedSourcesOpen, setIsDeleteSelectedSourcesOpen] =
    React.useState(false);
  const [isDeletingSources, setIsDeletingSources] = React.useState(false);

  // Attempt selection and deletion states
  const [selectedDashboardAttemptIds, setSelectedDashboardAttemptIds] =
    React.useState<string[]>([]);
  const [deletingDashboardAttempt, setDeletingDashboardAttempt] =
    React.useState<AttemptItem | null>(null);
  const [isDeleteSelectedAttemptsOpen, setIsDeleteSelectedAttemptsOpen] =
    React.useState(false);
  const [isDeletingAttempts, setIsDeletingAttempts] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc");

  // Create Library Modal
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [isPublic, setIsPublic] = React.useState(false);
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
  const [editIsPublic, setEditIsPublic] = React.useState(false);

  // Delete Library Modal
  const [deletingLib, setDeletingLib] = React.useState<LibraryItem | null>(
    null,
  );

  // Exam states
  const [exams, setExams] = React.useState<DashboardExamItem[]>(initialExams);
  const [examSearch, setExamSearch] = React.useState("");
  const [examCopiedCode, setExamCopiedCode] = React.useState<string | null>(
    null,
  );
  const [deletingExamId, setDeletingExamId] = React.useState<string | null>(
    null,
  );
  const [isSelectLibModalOpen, setIsSelectLibModalOpen] = React.useState(false);
  const [selectedLibraryForExam, setSelectedLibraryForExam] =
    React.useState<LibraryItem | null>(null);
  const [isCreateExamOpen, setIsCreateExamOpen] = React.useState(false);
  const [editingExamId, setEditingExamId] = React.useState<string | null>(null);

  const fetchExams = React.useCallback(async () => {
    try {
      const res = await fetch("/api/exams");
      if (res.ok) {
        const data = await res.json();
        setExams(data.exams || []);
      }
    } catch (err) {
      console.error("Lỗi cập nhật danh sách bài kiểm tra:", err);
    }
  }, []);

  const handleCopyExamLink = async (shareCode: string) => {
    try {
      const url = `${window.location.origin}/exam/${shareCode}`;
      await navigator.clipboard.writeText(url);
      setExamCopiedCode(shareCode);
      toast.success("Đã sao chép link làm bài kiểm tra!");
      setTimeout(() => setExamCopiedCode(null), 2500);
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn xóa bài kiểm tra này? Toàn bộ kết quả và bảng xếp hạng của bài thi này sẽ bị xóa.",
      )
    ) {
      return;
    }

    setDeletingExamId(examId);
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể xóa bài kiểm tra.");
      }
      setExams((prev) => prev.filter((e) => e.id !== examId));
      toast.success("Đã xóa bài kiểm tra thành công.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setDeletingExamId(null);
    }
  };

  const filteredExams = React.useMemo(() => {
    if (!examSearch.trim()) return exams;
    const q = examSearch.toLowerCase();
    return exams.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.library.name.toLowerCase().includes(q) ||
        e.shareCode.toLowerCase().includes(q) ||
        (e.description && e.description.toLowerCase().includes(q)),
    );
  }, [exams, examSearch]);

  // Handlers for Sources in Dashboard
  const handleToggleDashboardSourceSelect = (id: string) => {
    setSelectedDashboardSourceIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAllDashboardSources = () => {
    if (selectedDashboardSourceIds.length === sources.length) {
      setSelectedDashboardSourceIds([]);
    } else {
      setSelectedDashboardSourceIds(sources.map((s) => s.id));
    }
  };

  const handleDeleteSelectedSources = async () => {
    if (selectedDashboardSourceIds.length === 0) return;
    setIsDeletingSources(true);
    try {
      const res = await fetch("/api/sources", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceIds: selectedDashboardSourceIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Xóa danh sách tài liệu thất bại.");
      }
      toast.success(
        `Đã xóa ${data.count || selectedDashboardSourceIds.length} tài liệu thành công.`,
      );
      setSources((prev) =>
        prev.filter((s) => !selectedDashboardSourceIds.includes(s.id)),
      );
      setSelectedDashboardSourceIds([]);
      setIsDeleteSelectedSourcesOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi xóa tài liệu.");
    } finally {
      setIsDeletingSources(false);
    }
  };

  const handleConfirmSingleDeleteSource = async () => {
    if (!deletingDashboardSource) return;
    setIsDeletingSources(true);
    try {
      const res = await fetch(`/api/sources/${deletingDashboardSource.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Xóa thất bại");
      }
      toast.success(`Đã xóa tài liệu ${deletingDashboardSource.fileName}`);
      setSources((prev) =>
        prev.filter((s) => s.id !== deletingDashboardSource.id),
      );
      setSelectedDashboardSourceIds((prev) =>
        prev.filter((id) => id !== deletingDashboardSource.id),
      );
      setDeletingDashboardSource(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi xóa tài liệu.");
    } finally {
      setIsDeletingSources(false);
    }
  };

  // Handlers for Attempts in Dashboard
  const handleToggleDashboardAttemptSelect = (id: string) => {
    setSelectedDashboardAttemptIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAllDashboardAttempts = () => {
    if (selectedDashboardAttemptIds.length === attempts.length) {
      setSelectedDashboardAttemptIds([]);
    } else {
      setSelectedDashboardAttemptIds(attempts.map((a) => a.id));
    }
  };

  const handleDeleteSelectedAttempts = async () => {
    if (selectedDashboardAttemptIds.length === 0) return;
    setIsDeletingAttempts(true);
    try {
      const res = await fetch("/api/attempts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptIds: selectedDashboardAttemptIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Xóa lịch sử làm bài thất bại.");
      }
      toast.success(
        `Đã xóa ${data.count || selectedDashboardAttemptIds.length} bài thi khỏi lịch sử.`,
      );
      setAttempts((prev) =>
        prev.filter((a) => !selectedDashboardAttemptIds.includes(a.id)),
      );
      setSelectedDashboardAttemptIds([]);
      setIsDeleteSelectedAttemptsOpen(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi xóa lịch sử làm bài.",
      );
    } finally {
      setIsDeletingAttempts(false);
    }
  };

  const handleConfirmSingleDeleteAttempt = async () => {
    if (!deletingDashboardAttempt) return;
    setIsDeletingAttempts(true);
    try {
      const res = await fetch(`/api/attempts/${deletingDashboardAttempt.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Xóa bài làm thất bại");
      }
      toast.success("Đã xóa bài làm thành công.");
      setAttempts((prev) =>
        prev.filter((a) => a.id !== deletingDashboardAttempt.id),
      );
      setSelectedDashboardAttemptIds((prev) =>
        prev.filter((id) => id !== deletingDashboardAttempt.id),
      );
      setDeletingDashboardAttempt(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi xóa bài làm.");
    } finally {
      setIsDeletingAttempts(false);
    }
  };

  const formatMimeBadge = (mimeType: string, fileName: string) => {
    const lower = fileName.toLowerCase();
    if (
      mimeType ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      lower.endsWith(".xlsx")
    ) {
      return "Excel (.xlsx)";
    }
    if (mimeType === "application/vnd.ms-excel" || lower.endsWith(".xls")) {
      return "Excel (.xls)";
    }
    if (mimeType === "application/json") return "JSON";
    if (mimeType === "text/csv") return "CSV";
    if (mimeType.startsWith("image/")) return "Hình ảnh";
    return mimeType;
  };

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
            isPublic,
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
        setIsPublic(false);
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
        body: JSON.stringify({ name, topic, description, isPublic }),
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
      setIsPublic(false);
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
          isPublic: editIsPublic,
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

  const handleQuickTogglePublic = async (lib: LibraryItem) => {
    try {
      const nextPublic = !lib.isPublic;
      const res = await fetch(`/api/libraries/${lib.id}/public`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể cập nhật trạng thái");
      }
      setLibraries((prev) =>
        prev.map((item) =>
          item.id === lib.id ? { ...item, isPublic: nextPublic } : item,
        ),
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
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
      <header className="border-b-3 border-foreground pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
              Bảng điều khiển
            </h1>
            {isLoggedIn ? (
              <Badge
                variant="secondary"
                className="border-2 border-foreground font-black uppercase text-xs"
              >
                {userProfile?.username ||
                  userProfile?.name ||
                  (userEmail ? userEmail.split("@")[0] : "Giáo viên")}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-2 border-foreground font-black uppercase bg-muted/60 text-xs"
              >
                Khách
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-2 border-foreground font-black uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent text-xs"
            >
              <Link href="/explore">
                <Globe className="mr-1.5 h-4 w-4 text-emerald-600" />
                Kho đề cộng đồng
              </Link>
            </Button>
            {!isLoggedIn ? (
              <Button
                asChild
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 text-sm px-4 py-2"
              >
                <Link href="/login">
                  <LogIn className="mr-2 h-4 w-4" />
                  Đăng nhập
                </Link>
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
              >
                <Link href="/settings">
                  <Settings className="mr-1.5 h-4 w-4" />
                  Cài đặt
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Tabs Navigation */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          if (val === "settings" && !isLoggedIn) {
            requireAuth();
            return;
          }
          setActiveTab(val);
        }}
        className="mt-8"
      >
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-3 border-foreground bg-card p-1.5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] h-auto">
          <TabsTrigger
            value="home"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Home className="mr-2 h-4 w-4" /> Tổng quan
          </TabsTrigger>
          <TabsTrigger
            value="libraries"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <BookOpen className="mr-2 h-4 w-4" /> Thư viện ({libraries.length})
          </TabsTrigger>
          <TabsTrigger
            value="exams"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Play className="mr-2 h-4 w-4" /> Kho bài kiểm tra ({exams.length})
          </TabsTrigger>
          <TabsTrigger
            value="sources"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <UploadCloud className="mr-2 h-4 w-4" /> Tài liệu ({sources.length})
          </TabsTrigger>
          <TabsTrigger
            value="attempts"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Award className="mr-2 h-4 w-4" /> Lịch sử thi ({attempts.length})
          </TabsTrigger>
          <TabsTrigger
            value="settings"
            className="font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2.5 transition-all"
          >
            <Settings className="mr-2 h-4 w-4" /> Cài đặt
          </TabsTrigger>
        </TabsList>

        {/* -------------------- TAB 1: HOME (TỔNG QUAN) -------------------- */}
        <TabsContent value="home" className="mt-6 space-y-8">
          {/* Welcome Banner Card */}
          <div className="border-3 border-foreground bg-card p-6 sm:p-8 rounded shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-foreground bg-primary/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Trung tâm khảo thí &amp; chuẩn bị đề thi
              </div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                Xin chào
                {userProfile?.username ||
                  userProfile?.name ||
                  (userEmail ? `, ${userEmail.split("@")[0]}` : "")}
                ! 👋
              </h2>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-primary">
                    {libraries.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Thư viện đề
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-info">
                    {exams.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Bài kiểm tra
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-accent">
                    {sources.length}
                  </span>
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Tài liệu tải lên
                  </p>
                </div>
                <div className="border-2 border-foreground bg-background p-3 rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))]">
                  <span className="text-2xl font-black text-foreground/80">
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
          </div>

          {/* Large Action Buttons (Các button to để vào từng tính năng) */}
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Lối tắt tính năng chính
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Button 1: Thư viện đề */}
              <div
                onClick={() => setActiveTab("libraries")}
                className="group p-5 rounded-lg border-2 border-foreground bg-card hover:bg-primary/10 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded border-2 border-foreground bg-primary">
                    <BookOpen className="h-5 w-5 text-black" />
                  </div>
                  <span className="rounded border border-foreground bg-primary/20 px-2.5 py-0.5 text-xs font-black uppercase">
                    {libraries.length} Bộ đề
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-black uppercase tracking-tight group-hover:text-primary transition-colors">
                    Thư viện đề thi
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              {/* Button 2: Tải tài liệu */}
              <div
                onClick={() => setActiveTab("sources")}
                className="group p-5 rounded-lg border-2 border-foreground bg-card hover:bg-accent/15 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded border-2 border-foreground bg-accent">
                    <UploadCloud className="h-5 w-5 text-black" />
                  </div>
                  <span className="rounded border border-foreground bg-accent/20 px-2.5 py-0.5 text-xs font-black uppercase">
                    {sources.length} Tệp
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-black uppercase tracking-tight group-hover:text-accent transition-colors">
                    Tài liệu đã tải lên
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              {/* Button 3: Làm bài kiểm tra */}
              <div
                onClick={() => {
                  requireAuth(() => {
                    setActiveTab("exams");
                  });
                }}
                className="group p-5 rounded-lg border-2 border-foreground bg-card hover:bg-info/15 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded border-2 border-foreground bg-info">
                    <Play className="h-5 w-5 fill-current text-black" />
                  </div>
                  <span className="rounded border border-foreground bg-info/20 px-2.5 py-0.5 text-xs font-black uppercase">
                    {exams.length} Đề thi
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-black uppercase tracking-tight group-hover:text-info transition-colors">
                    Làm bài kiểm tra
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              {/* Button 4: Review Attempts */}
              <div
                onClick={() => {
                  if (!isLoggedIn) {
                    requireAuth();
                    return;
                  }
                  setActiveTab("attempts");
                }}
                className="group p-5 rounded-lg border-2 border-foreground bg-card hover:bg-success/15 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded border-2 border-foreground bg-success">
                    <Award className="h-5 w-5 text-black" />
                  </div>
                  <span className="rounded border border-foreground bg-success/20 px-2.5 py-0.5 text-xs font-black uppercase">
                    {attempts.length} Lượt thi
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-black uppercase tracking-tight group-hover:text-success transition-colors">
                    Xem lại bài thi
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              {/* Button 5: Kho đề cộng đồng */}
              <Link
                href="/explore"
                className="group p-5 rounded-lg border-2 border-foreground bg-card hover:bg-emerald-500/15 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded border-2 border-foreground bg-emerald-400">
                    <Globe className="h-5 w-5 text-black" />
                  </div>
                  <span className="rounded border border-foreground bg-emerald-500/20 px-2.5 py-0.5 text-xs font-black uppercase text-foreground">
                    Cộng đồng
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-black uppercase tracking-tight group-hover:text-emerald-700 transition-colors">
                    Kho đề công khai
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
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
                          className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
              onClick={() =>
                requireAuth(() => {
                  setErrorMessage("");
                  setIsCreateOpen(true);
                })
              }
              className="bg-primary text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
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
                    onClick={() =>
                      requireAuth(() => {
                        setErrorMessage("");
                        setIsCreateOpen(true);
                      })
                    }
                    className="bg-primary text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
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
                    <CardHeader className="pb-3 border-b-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant="secondary"
                            className="border border-foreground font-bold text-xs uppercase"
                          >
                            {lib.topic || "Chung"}
                          </Badge>
                          {lib.isPublic ? (
                            <Badge className="bg-emerald-300 text-black border border-foreground font-black text-[10px] uppercase">
                              Công khai
                            </Badge>
                          ) : lib.shareCode ? (
                            <Badge className="bg-sky-300 text-black border border-foreground font-black text-[10px] uppercase">
                              Mã: {lib.shareCode}
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border border-foreground font-semibold text-[10px] uppercase text-muted-foreground"
                            >
                              Riêng tư
                            </Badge>
                          )}
                        </div>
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
                          className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                        >
                          <Link
                            href={`/library/${lib.id}`}
                            onClick={(e) => {
                              if (!requireAuth()) e.preventDefault();
                            }}
                          >
                            <BookOpen className="mr-2 h-4 w-4" /> Soạn &amp;
                            Quản lý câu hỏi
                          </Link>
                        </Button>

                        {questionCount > 0 && (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              if (!requireAuth()) return;
                              setSelectedLibraryForExam(lib);
                              setIsCreateExamOpen(true);
                            }}
                            className="w-full font-bold uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] bg-accent hover:bg-accent/80"
                          >
                            <FileCheck className="mr-2 h-4 w-4" /> Tạo bài kiểm
                            tra
                          </Button>
                        )}

                        {lib.shareCode && !lib.isPublic && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(lib.shareCode!);
                              alert(
                                `Đã sao chép mã chia sẻ "${lib.shareCode}" vào bộ nhớ tạm!`,
                              );
                            }}
                            className="w-full border-2 border-foreground font-bold uppercase text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                          >
                            <KeyRound className="mr-1.5 h-3.5 w-3.5 text-primary" />{" "}
                            Mã chia sẻ: {lib.shareCode}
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
                          onClick={() =>
                            requireAuth(() => handleQuickTogglePublic(lib))
                          }
                          className="h-8 w-8 hover:bg-accent border border-foreground/20"
                          title={
                            lib.isPublic
                              ? "Đang công khai - Bấm để chuyển về riêng tư"
                              : "Đang riêng tư - Bấm để công khai"
                          }
                        >
                          {lib.isPublic ? (
                            <Globe className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            requireAuth(() => {
                              setEditingLib(lib);
                              setEditName(lib.name);
                              setEditTopic(lib.topic || "");
                              setEditDescription(lib.description || "");
                              setEditIsPublic(Boolean(lib.isPublic));
                            })
                          }
                          className="h-8 w-8 hover:bg-accent border border-foreground/20"
                          title="Chỉnh sửa thông tin"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => requireAuth(() => setDeletingLib(lib))}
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

        {/* -------------------- TAB: EXAMS (KHO BÀI KIỂM TRA) -------------------- */}
        <TabsContent value="exams" className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b-2 border-foreground/20 pb-4">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                <Play className="h-6 w-6 text-info fill-current" />
                Kho bài kiểm tra ({exams.length})
              </h2>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                Tổng hợp tất cả các bài kiểm tra được tạo từ các thư viện câu
                hỏi để làm bài hoặc chia sẻ mã thi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => {
                  if (libraries.length === 0) {
                    toast.error(
                      "Bạn chưa có thư viện câu hỏi nào. Hãy tạo thư viện trước!",
                    );
                    setActiveTab("libraries");
                    return;
                  }
                  setIsSelectLibModalOpen(true);
                }}
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 text-xs sm:text-sm"
              >
                <Plus className="mr-1.5 h-4 w-4" /> Tạo bài kiểm tra mới
              </Button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Tìm kiếm bài kiểm tra theo tiêu đề, thư viện hoặc mã thi..."
              value={examSearch}
              onChange={(e) => setExamSearch(e.target.value)}
              className="pl-9 border-2 border-foreground bg-background font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            />
          </div>

          {/* Exams Grid */}
          {filteredExams.length === 0 ? (
            <Card className="border-3 border-dashed border-foreground bg-card p-10 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
              <GraduationCap className="mx-auto h-12 w-12 text-foreground/40 mb-3" />
              <h3 className="text-lg font-black uppercase tracking-tight">
                {examSearch
                  ? "Không tìm thấy bài kiểm tra phù hợp"
                  : "Chưa có bài kiểm tra nào được tạo"}
              </h3>
              <p className="mt-1 text-sm font-semibold text-muted-foreground max-w-md mx-auto">
                {examSearch
                  ? "Hãy thử tìm kiếm bằng từ khóa khác hoặc xóa bộ lọc."
                  : "Tạo bài kiểm tra riêng biệt từ các thư viện câu hỏi của bạn để thiết lập số lượng câu hỏi, thời gian và nhận link thi."}
              </p>
              {!examSearch && (
                <div className="mt-5">
                  <Button
                    type="button"
                    onClick={() => {
                      if (libraries.length === 0) {
                        toast.error(
                          "Bạn chưa có thư viện nào. Hãy tạo thư viện trước!",
                        );
                        setActiveTab("libraries");
                        return;
                      }
                      setIsSelectLibModalOpen(true);
                    }}
                    className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                  >
                    <Plus className="mr-1.5 h-4 w-4" /> Tạo bài kiểm tra đầu
                    tiên
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredExams.map((exam) => {
                const isCopied = examCopiedCode === exam.shareCode;
                const isDeleting = deletingExamId === exam.id;

                return (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between rounded-xl border-3 border-foreground bg-card p-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:-translate-y-1 hover:shadow-[6px_6px_0px_hsl(var(--shadow-color))] transition-all"
                  >
                    <div>
                      {/* Library badge & Share code */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <Badge
                          variant="outline"
                          className="bg-primary/20 text-foreground border border-foreground font-black uppercase text-[11px] truncate max-w-[180px]"
                        >
                          <BookOpen className="mr-1 h-3 w-3 inline" />
                          {exam.library.name}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleCopyExamLink(exam.shareCode)}
                          className="px-2 py-0.5 rounded border border-foreground bg-background hover:bg-accent text-xs font-black uppercase flex items-center gap-1 transition-colors cursor-pointer"
                          title="Sao chép link thi"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3 w-3 text-primary" />
                              <span>#{exam.shareCode}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Title - Click opens full page question editor */}
                      <Link href={`/exam/${exam.shareCode}/edit`}>
                        <h3
                          className="text-lg font-black uppercase tracking-tight text-foreground line-clamp-2 cursor-pointer hover:text-primary transition-colors"
                          title="Bấm vào bài kiểm tra để mở trang xem & sửa danh sách câu hỏi"
                        >
                          {exam.title}
                        </h3>
                      </Link>

                      {exam.description && (
                        <p className="mt-1.5 text-xs font-medium text-foreground/80 line-clamp-2">
                          {exam.description}
                        </p>
                      )}

                      {/* Stats */}
                      <div className="mt-4 grid grid-cols-3 gap-2 py-2.5 px-3 rounded border-2 border-foreground/15 bg-background/60 text-center">
                        <div>
                          <p className="text-xs font-bold text-muted-foreground uppercase">
                            Số câu
                          </p>
                          <p className="text-sm font-black text-foreground">
                            {exam.questionCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-muted-foreground uppercase">
                            Thời lượng
                          </p>
                          <p className="text-sm font-black text-foreground">
                            {exam.timeLimitMinutes > 0
                              ? `${exam.timeLimitMinutes}p`
                              : "Tự do"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-muted-foreground uppercase">
                            Lượt thi
                          </p>
                          <p className="text-sm font-black text-primary">
                            {exam._count?.attempts ?? 0}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-5 pt-3 border-t-2 border-foreground/10 flex flex-wrap items-center gap-2">
                      <Button
                        asChild
                        className="flex-1 bg-success text-black font-black uppercase border-2 border-foreground text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-success/90"
                      >
                        <Link href={`/exam/${exam.shareCode}`}>
                          <Play className="mr-1 h-3.5 w-3.5 fill-current" /> Làm
                          bài
                        </Link>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditingExamId(exam.id)}
                        className="border-2 border-foreground text-xs font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                        title="Sửa đề thi và cấu hình"
                      >
                        <Edit3 className="mr-1 h-3.5 w-3.5 text-primary" /> Sửa
                        đề
                      </Button>

                      <Button
                        asChild
                        variant="outline"
                        className="border-2 border-foreground text-xs font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent"
                      >
                        <Link href={`/exam/${exam.shareCode}/ranking`}>
                          <Award className="mr-1 h-3.5 w-3.5 text-primary" />{" "}
                          Xếp hạng
                        </Link>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={isDeleting}
                        onClick={() => handleDeleteExam(exam.id)}
                        className="border-2 border-foreground p-2 text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/15 text-destructive"
                        title="Xóa bài kiểm tra này"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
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
                <UploadCloud className="h-6 w-6 text-accent" />
                Tài liệu đã tải lên ({sources.length})
              </h2>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                Tài liệu Excel (.xlsx, .xls), JSON và CSV đã đưa lên hệ thống.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {sources.length > 0 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => requireAuth(handleSelectAllDashboardSources)}
                    className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    {selectedDashboardSourceIds.length === sources.length
                      ? "Bỏ chọn tất cả"
                      : "Chọn tất cả"}
                  </Button>
                  {selectedDashboardSourceIds.length > 0 && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        requireAuth(() => setIsDeleteSelectedSourcesOpen(true))
                      }
                      className="border-2 border-foreground font-black text-xs uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    >
                      <Trash2 className="mr-1.5 h-4 w-4" />
                      Xóa {selectedDashboardSourceIds.length} tài liệu
                    </Button>
                  )}
                </>
              )}
              <Button
                asChild
                className="bg-accent text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-accent/90"
              >
                <Link
                  href="/import"
                  onClick={(e) => {
                    if (!requireAuth()) e.preventDefault();
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Tải tài liệu mới
                </Link>
              </Button>
            </div>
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
                    Nhập file Excel (.xlsx, .xls), JSON hoặc CSV để tạo ngân
                    hàng câu hỏi.
                  </p>
                </div>
                <Button
                  asChild
                  className="bg-primary text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                >
                  <Link
                    href="/import"
                    onClick={(e) => {
                      if (!requireAuth()) e.preventDefault();
                    }}
                  >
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
                  className={`min-w-0 flex flex-col justify-between border-2 border-foreground p-4 rounded transition-all ${
                    selectedDashboardSourceIds.includes(s.id)
                      ? "border-primary bg-primary/10 shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                      : "bg-card shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedDashboardSourceIds.includes(s.id)}
                          onChange={() =>
                            requireAuth(() =>
                              handleToggleDashboardSourceSelect(s.id),
                            )
                          }
                          className="h-4 w-4 rounded border-2 border-foreground accent-primary cursor-pointer shrink-0"
                          title="Chọn tài liệu này"
                        />
                        <Badge
                          variant="secondary"
                          className="border border-foreground font-bold text-[10px] uppercase truncate max-w-[140px]"
                        >
                          {formatMimeBadge(s.mimeType, s.fileName)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          className={`text-[10px] font-black uppercase border border-foreground ${
                            s.status === "COMPLETED"
                              ? "bg-success text-black"
                              : s.status === "PROCESSING"
                                ? "bg-warning text-black animate-pulse"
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
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            requireAuth(() => setDeletingDashboardSource(s))
                          }
                          className="h-6 w-6 border border-foreground hover:bg-destructive hover:text-white shrink-0"
                          title="Xóa tài liệu này"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <h3
                      className="mt-2 min-w-0 flex items-center gap-1.5 text-base font-black uppercase"
                      title={s.fileName}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <span className="min-w-0 flex-1 truncate">
                        {s.fileName}
                      </span>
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
                      <Link
                        href={`/import/${s.id}`}
                        onClick={(e) => {
                          if (!requireAuth()) e.preventDefault();
                        }}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" /> Xem trước
                      </Link>
                    </Button>

                    {s.status === "COMPLETED" && (
                      <Button
                        size="sm"
                        onClick={() =>
                          requireAuth(() =>
                            openCreateWithSource(s.id, s.fileName),
                          )
                        }
                        className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90 text-xs"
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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b-2 border-foreground/20 pb-4">
            <div>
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
            {attempts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => requireAuth(handleSelectAllDashboardAttempts)}
                  className="border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  {selectedDashboardAttemptIds.length === attempts.length
                    ? "Bỏ chọn tất cả"
                    : "Chọn tất cả"}
                </Button>
                {selectedDashboardAttemptIds.length > 0 && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      requireAuth(() => setIsDeleteSelectedAttemptsOpen(true))
                    }
                    className="border-2 border-foreground font-black text-xs uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Xóa {selectedDashboardAttemptIds.length} bài thi đã chọn
                  </Button>
                )}
              </div>
            )}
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
                  className="bg-primary text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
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
                    className={`flex flex-col justify-between border-3 border-foreground transition-all ${
                      selectedDashboardAttemptIds.includes(a.id)
                        ? "border-primary bg-primary/10 shadow-[5px_5px_0px_hsl(var(--shadow-color))]"
                        : "bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                    }`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedDashboardAttemptIds.includes(a.id)}
                            onChange={() =>
                              requireAuth(() =>
                                handleToggleDashboardAttemptSelect(a.id),
                              )
                            }
                            className="h-4 w-4 rounded border-2 border-foreground accent-primary cursor-pointer shrink-0"
                            title="Chọn bài thi này"
                          />
                          <Badge
                            variant="secondary"
                            className="border border-foreground font-bold text-xs uppercase"
                          >
                            {a.library.topic || "Trắc nghiệm"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            className={`border border-foreground font-black text-xs uppercase ${
                              percentage >= 80
                                ? "bg-success text-black"
                                : percentage >= 50
                                  ? "bg-warning text-black"
                                  : "bg-destructive text-white"
                            }`}
                          >
                            {percentage}% Đúng
                          </Badge>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              requireAuth(() => setDeletingDashboardAttempt(a))
                            }
                            className="h-6 w-6 border border-foreground hover:bg-destructive hover:text-white shrink-0"
                            title="Xóa bài làm này"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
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
                        className="w-full bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                      >
                        <Link
                          href={`/quiz/results/${a.id}`}
                          onClick={(e) => {
                            if (!requireAuth()) e.preventDefault();
                          }}
                        >
                          <Eye className="mr-1.5 h-4 w-4" /> Xem lại kết quả
                          &amp; Giải thích
                        </Link>
                      </Button>
                      {(!a.exam ||
                        (a.exam.allowRetake !== false &&
                          a.exam.maxAttempts !== 1)) && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="w-full border-2 border-foreground font-bold uppercase shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-accent text-xs"
                        >
                          <Link
                            href={
                              a.exam?.shareCode
                                ? `/exam/${a.exam.shareCode}`
                                : `/quiz/take/${a.libraryId}`
                            }
                            onClick={(e) => {
                              if (!requireAuth()) e.preventDefault();
                            }}
                          >
                            <RotateCw className="mr-1.5 h-3.5 w-3.5" /> Thi lại
                            đề này
                          </Link>
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* -------------------- TAB 5: SETTINGS (CÀI ĐẶT) -------------------- */}
        <TabsContent value="settings" className="mt-6">
          {userProfile ? (
            <SettingsClient user={userProfile} embedded={true} />
          ) : (
            <div className="p-8 text-center border-2 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
              <p className="font-bold mb-4">
                Không tìm thấy thông tin hồ sơ tài khoản.
              </p>
              <Button asChild className="font-bold border-2 border-foreground">
                <Link href="/settings">Mở trang cài đặt</Link>
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* -------------------- CREATE LIBRARY MODAL -------------------- */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="flex flex-col gap-0 max-h-[90vh] overflow-hidden border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-xl p-0">
          <DialogHeader className="shrink-0 border-b border-foreground/15 px-4 pt-4 pb-3 pr-12 text-left sm:px-6 sm:pt-5">
            <DialogTitle className="text-xl font-black uppercase">
              Tạo thư viện câu hỏi mới
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Nhập thông tin thư viện đề thi và tùy chọn nhập câu hỏi từ tài
              liệu đã có.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleCreate}
            className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden"
          >
            <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden px-4 py-3.5 sm:px-6 sm:py-4">
              {errorMessage && (
                <div className="border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive break-words">
                  {errorMessage}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="create-library-name"
                  className="block text-xs font-black uppercase"
                >
                  Tên thư viện *
                </label>
                <Input
                  id="create-library-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Kiểm tra Toán 12 - Học kỳ 1"
                  className="h-10 min-w-0 w-full border-2 border-foreground font-medium"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-library-topic"
                  className="block text-xs font-black uppercase"
                >
                  Chủ đề / Môn học
                </label>
                <Input
                  id="create-library-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="VD: Toán học, Vật lý, Tiếng Anh..."
                  className="h-10 min-w-0 w-full border-2 border-foreground font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-library-description"
                  className="block text-xs font-black uppercase"
                >
                  Mô tả
                </label>
                <Textarea
                  id="create-library-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ghi chú về bộ đề, thời lượng gợi ý, nội dung ôn tập..."
                  className="min-h-[64px] min-w-0 w-full border-2 border-foreground py-2 font-medium"
                  rows={2}
                />
              </div>

              {/* Visibility Mode */}
              <div className="space-y-1.5">
                <label className="block text-xs font-black uppercase text-foreground">
                  Chế độ hiển thị
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPublic(false)}
                    className={`min-w-0 p-2.5 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                      !isPublic
                        ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                        : "bg-muted text-foreground/80 font-bold hover:bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>Riêng tư</span>
                    </div>
                    <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                      Chỉ bạn mới xem &amp; làm bài
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`min-w-0 p-2.5 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                      isPublic
                        ? "bg-emerald-300 text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                        : "bg-muted text-foreground/80 font-bold hover:bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-800" />
                      <span>Công khai</span>
                    </div>
                    <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                      Ai có link/kho đề đều làm được
                    </p>
                  </button>
                </div>
              </div>

              {/* Optional Source Import */}
              {completedSources.length > 0 && (
                <div className="min-w-0 w-full border-2 border-foreground bg-muted p-3 sm:p-3.5 rounded-lg space-y-2 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-foreground/15">
                    <label className="min-w-0 flex items-center gap-1.5 text-xs font-black uppercase text-foreground">
                      <Sparkles className="h-4 w-4 shrink-0 text-foreground" />
                      <span>
                        Nhập câu hỏi từ tài liệu ({selectedSourceIds.length}/
                        {completedSources.length})
                      </span>
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (
                          selectedSourceIds.length === completedSources.length
                        ) {
                          setSelectedSourceIds([]);
                        } else {
                          setSelectedSourceIds(
                            completedSources.map((s) => s.id),
                          );
                        }
                      }}
                      className="h-6 shrink-0 px-2 text-[11px] font-bold border border-foreground"
                    >
                      {selectedSourceIds.length === completedSources.length
                        ? "Bỏ chọn"
                        : "Chọn tất cả"}
                    </Button>
                  </div>
                  <div className="min-w-0 max-h-32 overflow-y-auto overflow-x-hidden space-y-1.5 pr-1">
                    {completedSources.map((s) => (
                      <label
                        key={s.id}
                        className="flex min-w-0 w-full items-center gap-2.5 p-2 border border-foreground/25 bg-card rounded text-xs cursor-pointer hover:bg-accent/20 transition-colors overflow-hidden"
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
                          className="h-4 w-4 shrink-0 rounded border-2 border-foreground accent-primary"
                        />
                        <span
                          className="min-w-0 flex-1 truncate font-bold text-foreground"
                          title={s.fileName}
                        >
                          {s.fileName}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="shrink-0 border-t border-foreground/15 bg-card px-4 py-3 sm:px-6">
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
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-lg p-4 sm:p-6">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-xl font-black uppercase">
              Chỉnh sửa thông tin thư viện
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Cập nhật tên, chủ đề và mô tả bộ đề thi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEdit} className="min-w-0 w-full space-y-4">
            {errorMessage && (
              <div className="border-2 border-destructive bg-destructive/10 p-3 text-xs font-bold text-destructive break-words">
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="edit-library-name"
                className="block text-xs font-black uppercase"
              >
                Tên thư viện *
              </label>
              <Input
                id="edit-library-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-w-0 w-full border-2 border-foreground font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-library-topic"
                className="block text-xs font-black uppercase"
              >
                Chủ đề / Môn học
              </label>
              <Input
                id="edit-library-topic"
                value={editTopic}
                onChange={(e) => setEditTopic(e.target.value)}
                className="min-w-0 w-full border-2 border-foreground font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-library-description"
                className="block text-xs font-black uppercase"
              >
                Mô tả
              </label>
              <Textarea
                id="edit-library-description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="min-w-0 w-full border-2 border-foreground font-medium"
                rows={2}
              />
            </div>

            {/* Visibility Mode */}
            <div className="space-y-1.5">
              <label className="block text-xs font-black uppercase text-foreground">
                Chế độ hiển thị
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditIsPublic(false)}
                  className={`min-w-0 p-2.5 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                    !editIsPublic
                      ? "bg-primary text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                      : "bg-muted text-foreground/80 font-bold hover:bg-card"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>Riêng tư</span>
                  </div>
                  <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                    Chỉ bạn mới xem &amp; làm bài
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setEditIsPublic(true)}
                  className={`min-w-0 p-2.5 rounded border-2 border-foreground text-left transition-all cursor-pointer ${
                    editIsPublic
                      ? "bg-emerald-300 text-black font-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                      : "bg-muted text-foreground/80 font-bold hover:bg-card"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-800" />
                    <span>Công khai</span>
                  </div>
                  <p className="text-[10px] text-foreground/70 font-medium mt-0.5">
                    Ai có link/kho đề đều làm được
                  </p>
                </button>
              </div>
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
                className="bg-primary text-black font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md p-4 sm:p-6">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-xl font-black uppercase text-destructive">
              Xác nhận xóa thư viện
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold break-words [overflow-wrap:anywhere]">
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

      {/* -------------------- BULK DELETE SOURCES MODAL -------------------- */}
      <Dialog
        open={isDeleteSelectedSourcesOpen}
        onOpenChange={setIsDeleteSelectedSourcesOpen}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Xóa tài liệu đã chọn
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Hành động này sẽ xóa {selectedDashboardSourceIds.length} tài liệu
              đã chọn. Các câu hỏi đã tạo vẫn được giữ lại. Không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingSources}
              onClick={() => setIsDeleteSelectedSourcesOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isDeletingSources}
              onClick={handleDeleteSelectedSources}
              className="bg-destructive text-white font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/90"
            >
              {isDeletingSources ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- SINGLE DELETE SOURCE MODAL -------------------- */}
      <Dialog
        open={!!deletingDashboardSource}
        onOpenChange={(open) => !open && setDeletingDashboardSource(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md p-4 sm:p-6">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-xl font-black uppercase text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5 shrink-0" />
              <span>Xác nhận xóa tài liệu</span>
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold break-words [overflow-wrap:anywhere]">
              Bạn có chắc chắn muốn xóa tài liệu &quot;
              {deletingDashboardSource?.fileName}&quot; khỏi hệ thống không?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingSources}
              onClick={() => setDeletingDashboardSource(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isDeletingSources}
              onClick={handleConfirmSingleDeleteSource}
              className="bg-destructive text-white font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/90"
            >
              {isDeletingSources ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- BULK DELETE ATTEMPTS MODAL -------------------- */}
      <Dialog
        open={isDeleteSelectedAttemptsOpen}
        onOpenChange={setIsDeleteSelectedAttemptsOpen}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Xóa lịch sử làm bài
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Bạn có chắc chắn muốn xóa {selectedDashboardAttemptIds.length} bài
              thi đã chọn khỏi lịch sử làm bài không? Điểm số và chi tiết câu
              trả lời sẽ bị xóa vĩnh viễn.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingAttempts}
              onClick={() => setIsDeleteSelectedAttemptsOpen(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isDeletingAttempts}
              onClick={handleDeleteSelectedAttempts}
              className="bg-destructive text-white font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/90"
            >
              {isDeletingAttempts ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- SINGLE DELETE ATTEMPT MODAL -------------------- */}
      <Dialog
        open={!!deletingDashboardAttempt}
        onOpenChange={(open) => !open && setDeletingDashboardAttempt(null)}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Xóa lượt làm bài
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Bạn có chắc chắn muốn xóa kết quả bài thi &quot;
              {deletingDashboardAttempt?.library.name}&quot; làm lúc{" "}
              {deletingDashboardAttempt &&
                formatDate(deletingDashboardAttempt.startedAt)}{" "}
              không?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingAttempts}
              onClick={() => setDeletingDashboardAttempt(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isDeletingAttempts}
              onClick={handleConfirmSingleDeleteAttempt}
              className="bg-destructive text-white font-black uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-destructive/90"
            >
              {isDeletingAttempts ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* -------------------- LOGIN REQUIRED MODAL -------------------- */}
      <Dialog open={isAuthModalOpen} onOpenChange={setIsAuthModalOpen}>
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive mb-1">
              <ShieldAlert className="h-6 w-6 text-destructive" />
              <span className="text-xs font-black uppercase tracking-wider text-destructive">
                Bảo mật &amp; Quyền truy cập
              </span>
            </div>
            <DialogTitle className="text-2xl font-black uppercase tracking-tight">
              Yêu cầu đăng nhập
            </DialogTitle>
            <DialogDescription className="text-sm font-medium text-foreground/80 leading-relaxed pt-2">
              Bạn phải đăng nhập để sử dụng tính năng này! Vui lòng đăng nhập
              với tài khoản của bạn để tạo đề, tải tài liệu hoặc tham gia kiểm
              tra.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6 flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAuthModalOpen(false)}
              className="w-full sm:w-auto border-2 border-foreground font-bold"
            >
              Để sau
            </Button>
            <Button
              asChild
              className="w-full sm:w-auto bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              <Link href="/login">
                <LogIn className="mr-2 h-4 w-4" />
                Đăng nhập ngay
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- SELECT LIBRARY MODAL FOR CREATING EXAM -------------------- */}
      <Dialog
        open={isSelectLibModalOpen}
        onOpenChange={setIsSelectLibModalOpen}
      >
        <DialogContent className="border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              Chọn thư viện để tạo bài kiểm tra
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Chọn một thư viện có sẵn câu hỏi để tạo bài kiểm tra riêng biệt có
              tính giờ và mã chia sẻ.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 max-h-72 overflow-y-auto py-2">
            {libraries.map((lib) => {
              const qCount = lib._count?.questions ?? 0;
              return (
                <div
                  key={lib.id}
                  onClick={() => {
                    if (qCount === 0) {
                      toast.error(
                        "Thư viện này chưa có câu hỏi. Hãy thêm câu hỏi trước!",
                      );
                      return;
                    }
                    setSelectedLibraryForExam(lib);
                    setIsSelectLibModalOpen(false);
                    setIsCreateExamOpen(true);
                  }}
                  className={`p-3 border-2 border-foreground bg-background rounded shadow-[2px_2px_0px_hsl(var(--shadow-color))] flex items-center justify-between transition-all ${
                    qCount > 0
                      ? "hover:bg-primary/10 cursor-pointer"
                      : "opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <h4 className="text-sm font-black uppercase text-foreground">
                      {lib.name}
                    </h4>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {lib.topic || "Chung"} • {qCount} câu hỏi
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={qCount === 0}
                    className="text-xs font-black uppercase border border-foreground bg-primary text-black"
                  >
                    Chọn
                  </Button>
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsSelectLibModalOpen(false)}
              className="border-2 border-foreground font-bold text-xs"
            >
              Hủy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------- CREATE EXAM DIALOG -------------------- */}
      {selectedLibraryForExam && (
        <CreateExamDialog
          open={isCreateExamOpen}
          onOpenChange={(open) => {
            setIsCreateExamOpen(open);
            if (!open) setSelectedLibraryForExam(null);
          }}
          libraryId={selectedLibraryForExam.id}
          libraryName={selectedLibraryForExam.name}
          totalQuestions={selectedLibraryForExam._count?.questions ?? 10}
          onExamCreated={fetchExams}
        />
      )}

      {/* -------------------- EDIT EXAM DIALOG -------------------- */}
      <EditExamDialog
        open={Boolean(editingExamId)}
        onOpenChange={(open) => {
          if (!open) setEditingExamId(null);
        }}
        examId={editingExamId}
        onExamUpdated={fetchExams}
      />
    </div>
  );
}
