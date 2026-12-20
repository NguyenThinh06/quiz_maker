"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Save,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  HelpCircle,
  RotateCw,
  ScanText,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MathText } from "@/components/math/math-text";
import { InlineBlankQuestion } from "@/components/question/inline-blank-question";
import { DragDropQuestion } from "@/components/question/drag-drop-question";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { parseQuestionsFromText, ParsedQuestion } from "@/lib/import/questions";
import { isOcrMimeType } from "@/lib/validations/source";
import { parseTrueFalseMap } from "@/lib/quiz/scoring";

interface SourceItem {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  rawText: string | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  errorMessage: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  libraryId?: string | null;
}

interface SourcePreviewClientProps {
  initialSource: SourceItem;
  autoStart?: boolean;
}

type OcrMode = "auto" | "worker" | "gemini";

export function SourcePreviewClient({
  initialSource,
  autoStart = false,
}: SourcePreviewClientProps) {
  const router = useRouter();
  const [source, setSource] = React.useState<SourceItem>(initialSource);
  const [text, setText] = React.useState<string>(initialSource.rawText || "");
  const [activeTab, setActiveTab] = React.useState<string>("editor");
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveMessage, setSaveMessage] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState(
    initialSource.errorMessage || "",
  );

  // OCR & Gemini AI states
  const isOcrDoc = isOcrMimeType(source.mimeType);
  const [ocrMode, setOcrMode] = React.useState<OcrMode>("auto");
  const [isRunningOcr, setIsRunningOcr] = React.useState(false);
  const [isParsingAi, setIsParsingAi] = React.useState(false);
  const [ocrEngineLabel, setOcrEngineLabel] = React.useState<string | null>(
    null,
  );
  const autoTriggeredRef = React.useRef(false);

  // Create Library Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [libraryName, setLibraryName] = React.useState(
    `Bộ câu hỏi từ ${initialSource.fileName.replace(/\.[^/.]+$/, "")}`,
  );
  const [topic, setTopic] = React.useState("Tài liệu tải lên");
  const [isCreatingLibrary, setIsCreatingLibrary] = React.useState(false);
  const [createLibError, setCreateLibError] = React.useState("");

  const parsedQuestions: ParsedQuestion[] = React.useMemo(() => {
    if (source.status !== "COMPLETED") return [];
    return parseQuestionsFromText(text);
  }, [source.status, text]);

  const handleRunOcr = React.useCallback(
    async (modeOverride?: OcrMode) => {
      setIsRunningOcr(true);
      setErrorMessage("");
      setSaveMessage("");
      setSource((prev) => ({ ...prev, status: "PROCESSING" }));

      try {
        const res = await fetch(`/api/sources/${source.id}/ocr`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: modeOverride ?? ocrMode,
            language: "vie",
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Bóc tách văn bản OCR thất bại.");
        }

        setSource(data.source);
        setText(data.source.rawText || "");
        setOcrEngineLabel(
          data.ocrEngine === "gemini-vision"
            ? "Gemini Vision"
            : "DeepDoc + VietOCR",
        );
        setSaveMessage(
          "Đã bóc tách văn bản tiếng Việt xong! Kiểm tra nhanh rồi bấm Phân tích bằng Gemini AI.",
        );
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Lỗi bóc tách văn bản OCR.";
        setErrorMessage(msg);
        setSource((prev) => ({ ...prev, status: "FAILED", errorMessage: msg }));
      } finally {
        setIsRunningOcr(false);
      }
    },
    [ocrMode, source.id],
  );

  React.useEffect(() => {
    if (
      autoStart &&
      isOcrDoc &&
      source.status === "PENDING" &&
      !autoTriggeredRef.current
    ) {
      autoTriggeredRef.current = true;
      void handleRunOcr("auto");
    }
  }, [autoStart, handleRunOcr, isOcrDoc, source.status]);

  const handleParseWithGemini = async () => {
    if (!text.trim()) {
      setErrorMessage("Chưa có văn bản OCR để phân tích.");
      return;
    }

    setIsParsingAi(true);
    setErrorMessage("");
    setSaveMessage("");

    try {
      const res = await fetch(`/api/sources/${source.id}/parse-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gemini AI không thể phân tích đề thi.");
      }

      setSource(data.source);
      setText(data.source.rawText || "");
      if (data.topic) {
        setTopic(data.topic);
      }
      setActiveTab("preview");
      toast.success(
        `Gemini AI đã trích xuất thành công ${data.questionsCount} câu hỏi!`,
      );
      setSaveMessage(
        `Gemini AI đã trích xuất ${data.questionsCount} câu hỏi chuẩn KaTeX. Hãy rà soát lại trước khi tạo bài kiểm tra.`,
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Lỗi phân tích đề thi với Gemini AI.";
      setErrorMessage(msg);
    } finally {
      setIsParsingAi(false);
    }
  };

  const handleSaveText = async (stage: "ocr" | "json" = "json") => {
    setIsSaving(true);
    setSaveMessage("");
    setErrorMessage("");

    try {
      const res = await fetch(`/api/sources/${source.id}/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text, stage }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi lưu văn bản.");
      }

      setSource(data.source);
      setSaveMessage("Đã lưu bản chỉnh sửa văn bản thành công!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lỗi lưu văn bản.";
      setErrorMessage(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryName.trim()) {
      setCreateLibError("Vui lòng nhập tên thư viện đề thi.");
      return;
    }

    if (parsedQuestions.length === 0) {
      setCreateLibError("Nội dung JSON chưa có câu hỏi hợp lệ.");
      return;
    }
    setIsCreatingLibrary(true);
    setCreateLibError("");

    try {
      const res = await fetch(`/api/sources/${source.id}/create-library`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: libraryName.trim(),
          topic: topic.trim() || undefined,
          customText: text,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi tạo bài kiểm tra từ văn bản.");
      }

      router.push(`/library/${data.library.id}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Lỗi tạo bài kiểm tra.";
      setCreateLibError(message);
      setIsCreatingLibrary(false);
    }
  };

  const renderStatusBadge = () => {
    switch (source.status) {
      case "COMPLETED":
        return (
          <Badge className="bg-success text-black border-2 border-foreground font-black uppercase">
            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Hoàn thành
          </Badge>
        );
      case "PROCESSING":
        return (
          <Badge className="bg-warning text-black border-2 border-foreground font-black uppercase">
            <RotateCw
              className={`mr-1 h-3.5 w-3.5 ${
                isRunningOcr || isParsingAi ? "animate-spin" : ""
              }`}
            />
            {isRunningOcr
              ? "Đang OCR..."
              : isParsingAi
                ? "Đang phân tích AI..."
                : "Chờ phân tích AI"}
          </Badge>
        );
      case "FAILED":
        return (
          <Badge className="bg-destructive text-white border-2 border-foreground font-black uppercase">
            <AlertCircle className="mr-1 h-3.5 w-3.5" /> Thất bại
          </Badge>
        );
      default:
        return (
          <Badge className="bg-secondary text-secondary-foreground border-2 border-foreground font-black uppercase">
            <Clock className="mr-1 h-3.5 w-3.5" /> Chờ xử lý
          </Badge>
        );
    }
  };

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4 py-8 sm:px-8">
      {/* Navigation Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-3 border-foreground pb-4">
        <div className="flex min-w-0 w-full flex-col items-start gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
          >
            <Link href="/import">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Quay lại danh sách
            </Link>
          </Button>
          <div className="min-w-0 max-w-full">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              <FileText className="h-6 w-6 shrink-0 text-primary" />
              <span className="min-w-0 break-words">{source.fileName}</span>
            </h1>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              Dung lượng: {(source.fileSize / 1024 / 1024).toFixed(2)} MB • Định
              dạng: {source.mimeType}
            </p>
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          {renderStatusBadge()}
          {source.status === "COMPLETED" && (
            <Button
              disabled={parsedQuestions.length === 0}
              onClick={() => {
                setCreateLibError("");
                setIsCreateModalOpen(true);
              }}
              className="bg-primary text-black font-black uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Tạo bài kiểm tra ({parsedQuestions.length} câu)
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      {errorMessage && (
        <div className="mb-6 border-3 border-destructive bg-destructive/10 p-4 font-bold text-destructive shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {errorMessage}
        </div>
      )}
      {saveMessage && (
        <div className="mb-6 border-3 border-success bg-success/15 p-4 font-bold text-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
          {saveMessage}
        </div>
      )}

      {/* Main Content */}
      {isOcrDoc &&
      (source.status === "PENDING" ||
        (source.status === "FAILED" && !text.trim()) ||
        (source.status === "PROCESSING" && !text.trim())) ? (
        <Card className="border-3 border-foreground bg-card p-8 shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded border-2 border-foreground bg-primary shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
              <ScanText
                className={`h-7 w-7 text-black ${
                  isRunningOcr ? "animate-pulse" : ""
                }`}
              />
            </div>
            <CardTitle className="text-2xl font-black uppercase">
              {isRunningOcr
                ? "Đang nhận dạng văn bản tiếng Việt..."
                : "Bước 1: Bóc tách văn bản đề thi (OCR)"}
            </CardTitle>
            <CardDescription className="mx-auto max-w-xl text-sm font-medium">
              Hệ thống sử dụng <strong>DeepDoc + VietOCR</strong> để bóc tách
              chữ tiếng Việt có dấu, sau đó chuyển cho{" "}
              <strong>Google Gemini AI</strong> chuẩn hóa câu hỏi và công thức
              KaTeX.
            </CardDescription>
          </CardHeader>
          <CardContent className="mx-auto max-w-lg space-y-5 pt-4">
            <div className="space-y-2">
              <Label
                htmlFor="ocr-mode-select"
                className="text-xs font-black uppercase"
              >
                Chế độ nhận dạng OCR
              </Label>
              <select
                id="ocr-mode-select"
                value={ocrMode}
                disabled={isRunningOcr}
                onChange={(e) => setOcrMode(e.target.value as OcrMode)}
                className="w-full rounded border-2 border-foreground bg-background px-3 py-2.5 text-sm font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <option value="auto">
                  Tự động (DeepDoc + VietOCR, dự phòng Gemini)
                </option>
                <option value="worker">Chỉ dùng DeepDoc + VietOCR</option>
                <option value="gemini">
                  Dùng Gemini Vision (Tốt cho nhiều sơ đồ/ảnh)
                </option>
              </select>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                disabled={isRunningOcr}
                onClick={() => handleRunOcr()}
                className="w-full sm:w-auto bg-primary text-black font-black uppercase border-2 border-foreground px-6 py-5 shadow-[4px_4px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
              >
                {isRunningOcr ? (
                  <>
                    <RotateCw className="mr-2 h-4 w-4 animate-spin" />
                    Đang bóc tách OCR...
                  </>
                ) : (
                  <>
                    <ScanText className="mr-2 h-4 w-4" />
                    Bắt đầu bóc tách văn bản (OCR)
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : isOcrDoc && source.status === "PROCESSING" && text.trim() ? (
        <div className="space-y-5">
          {/* Two-step progress card */}
          <Card className="border-3 border-foreground bg-primary/15 p-4 shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-success text-black border-2 border-foreground font-black uppercase">
                    Bước 1: Đã bóc tách OCR
                  </Badge>
                  {ocrEngineLabel && (
                    <Badge
                      variant="outline"
                      className="border-2 border-foreground bg-background font-bold"
                    >
                      Engine: {ocrEngineLabel}
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-bold">
                  Kiểm tra nhanh văn bản OCR bên dưới, sau đó bấm nút phân tích
                  để Gemini AI chuyển sang bộ câu hỏi JSON.
                </p>
              </div>
              <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isRunningOcr || isParsingAi}
                  onClick={() => handleRunOcr()}
                  className="border-2 border-foreground bg-background font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <RotateCw
                    className={`mr-1.5 h-4 w-4 shrink-0 ${isRunningOcr ? "animate-spin" : ""}`}
                  />
                  Chạy lại OCR
                </Button>
                <Button
                  type="button"
                  disabled={isParsingAi || isRunningOcr || !text.trim()}
                  onClick={handleParseWithGemini}
                  className="w-full sm:w-auto h-auto min-h-9 whitespace-normal text-center py-2 bg-primary text-black font-black uppercase border-2 border-foreground shadow-[3px_3px_0px_hsl(var(--shadow-color))] hover:bg-primary/90"
                >
                  {isParsingAi ? (
                    <>
                      <RotateCw className="mr-2 h-4 w-4 shrink-0 animate-spin" />
                      Gemini AI đang phân tích...
                    </>
                  ) : (
                    <>
                      <Wand2 className="mr-2 h-4 w-4 shrink-0" />
                      Phân tích câu hỏi bằng Gemini AI
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>

          <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg font-bold uppercase">
                    Văn bản OCR thô (Chỉnh sửa nếu cần)
                  </CardTitle>
                  <CardDescription className="text-xs font-medium">
                    Sửa lỗi chính tả OCR nếu cần thiết, rồi bấm &quot;Phân tích
                    câu hỏi bằng Gemini AI&quot;.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSaving || isParsingAi}
                  onClick={() => handleSaveText("ocr")}
                  className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? "Đang lưu..." : "Lưu bản nháp OCR"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Label htmlFor="ocr-raw-text" className="sr-only">
                Văn bản OCR thô
              </Label>
              <Textarea
                id="ocr-raw-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={18}
                className="w-full font-mono text-sm leading-relaxed border-2 border-foreground p-4 bg-background resize-y"
                placeholder="Văn bản tiếng Việt trích xuất từ OCR..."
              />
            </CardContent>
          </Card>
        </div>
      ) : source.status === "PENDING" ||
        (source.status === "FAILED" && !text.trim()) ? (
        <Card className="border-3 border-foreground bg-card p-8 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader>
            <CardTitle className="text-2xl font-black uppercase">
              Tài liệu chưa có nội dung
            </CardTitle>
            <CardDescription className="text-base font-medium">
              Tài liệu chưa có văn bản bóc tách. Vui lòng tải lên tệp Excel
              (.xlsx, .xls), JSON, CSV, PDF hoặc Ảnh.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 pt-4">
            <Button
              asChild
              className="bg-primary text-black font-black uppercase text-base shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
            >
              <Link href="/import">Tải lại tệp khác</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-foreground pb-2">
              <TabsList className="bg-muted border-2 border-foreground flex-wrap h-auto">
                <TabsTrigger
                  value="editor"
                  className="font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <FileText className="mr-1.5 h-4 w-4" /> Soạn thảo văn bản
                </TabsTrigger>
                <TabsTrigger
                  value="preview"
                  className="font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <HelpCircle className="mr-1.5 h-4 w-4" /> Xem trước câu hỏi (
                  {parsedQuestions.length})
                </TabsTrigger>
                <TabsTrigger
                  value="info"
                  className="font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Layers className="mr-1.5 h-4 w-4" /> Thông tin tệp
                </TabsTrigger>
              </TabsList>

              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  disabled={isSaving}
                  onClick={() => handleSaveText("json")}
                  className="bg-secondary text-secondary-foreground font-bold border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? "Đang lưu..." : "Lưu văn bản"}
                </Button>
              </div>
            </div>

            {/* Tab 1: Text Editor */}
            <TabsContent value="editor" className="mt-4">
              <Card className="border-3 border-foreground bg-card shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg font-bold uppercase">
                        Nội dung câu hỏi (JSON)
                      </CardTitle>
                      <CardDescription className="font-medium text-xs">
                        Bạn có thể chỉnh sửa nội dung JSON, thêm/bớt câu hỏi
                        hoặc đáp án trước khi bấm tạo bài kiểm tra.
                      </CardDescription>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground border-2 border-foreground px-2 py-1 bg-muted">
                      {text.length} ký tự • {text.split("\n").length} dòng
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <Label htmlFor="source-content" className="sr-only">
                    Nội dung câu hỏi JSON
                  </Label>
                  <Textarea
                    id="source-content"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={20}
                    className="w-full font-mono text-sm leading-relaxed border-2 border-foreground p-4 bg-background resize-y"
                    placeholder="Nội dung câu hỏi ở định dạng JSON..."
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Question Preview */}
            <TabsContent value="preview" className="mt-4">
              {parsedQuestions.length === 0 ? (
                <Card className="border-3 border-foreground p-8 text-center bg-card shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
                  <p className="font-bold text-muted-foreground">
                    Chưa nhận diện được cấu trúc câu hỏi nào.
                  </p>
                  <p className="text-sm mt-1">
                    Hãy kiểm tra nội dung JSON và đáp án theo mẫu trong trang
                    Nhập tài liệu.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {parsedQuestions.map((q, idx) => {
                    const tfMap =
                      q.type === "TRUE_FALSE"
                        ? parseTrueFalseMap(q.correctAnswer)
                        : {};
                    return (
                      <Card
                        key={idx}
                        className="border-3 border-foreground bg-card p-5 shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm bg-primary text-black border-2 border-foreground px-2 py-0.5">
                              Câu {idx + 1}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-2 border-foreground text-xs font-bold"
                            >
                              {q.type === "TRUE_FALSE"
                                ? "Đúng / Sai"
                                : q.type === "SHORT_ANSWER"
                                  ? "Trả lời ngắn"
                                  : q.type === "FILL_IN_BLANK"
                                    ? "Điền ô trống"
                                    : q.type === "DRAG_AND_DROP"
                                      ? "Kéo thả"
                                      : "Trắc nghiệm"}
                            </Badge>
                          </div>
                          {q.type !== "TRUE_FALSE" &&
                          q.type !== "FILL_IN_BLANK" &&
                          q.type !== "DRAG_AND_DROP" ? (
                            <Badge
                              variant="outline"
                              className="border-2 border-foreground font-bold"
                            >
                              Đáp án đúng: {q.correctAnswer}
                            </Badge>
                          ) : q.type === "TRUE_FALSE" &&
                            Object.keys(tfMap).length <= 1 ? (
                            <Badge
                              variant="outline"
                              className="border-2 border-foreground font-bold"
                            >
                              Đáp án đúng: {q.correctAnswer}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="font-bold text-base mb-4">
                          {q.type === "FILL_IN_BLANK" ? (
                            <InlineBlankQuestion
                              text={q.text}
                              mode="preview"
                              correctAnswer={q.correctAnswer}
                              className="text-base"
                            />
                          ) : q.type === "DRAG_AND_DROP" ? (
                            <DragDropQuestion
                              text={q.text}
                              options={q.options}
                              mode="preview"
                              correctAnswer={q.correctAnswer}
                              className="text-base"
                            />
                          ) : (
                            <MathText content={q.text} />
                          )}
                        </div>
                        {q.options.length > 0 && q.type !== "DRAG_AND_DROP" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt) => {
                              const isTfSubitem =
                                q.type === "TRUE_FALSE" &&
                                Object.keys(tfMap).length > 0 &&
                                opt.id.toLowerCase() in tfMap;
                              const subValue = isTfSubitem
                                ? tfMap[opt.id.toLowerCase()]
                                : false;
                              const isCorrect = isTfSubitem
                                ? subValue
                                : opt.id.toLowerCase() ===
                                  q.correctAnswer.toLowerCase();

                              return (
                                <div
                                  key={opt.id}
                                  className={`p-2.5 border-2 border-foreground text-sm font-semibold flex items-center justify-between gap-2 ${
                                    isCorrect
                                      ? "bg-success/20 border-success"
                                      : "bg-background"
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-black px-1.5 py-0.5 border border-foreground bg-muted text-xs">
                                      {opt.id}
                                    </span>
                                    <span>
                                      <MathText content={opt.text} />
                                    </span>
                                  </div>
                                  {isTfSubitem && (
                                    <Badge
                                      className={`border border-foreground text-[11px] font-black ${
                                        subValue
                                          ? "bg-success text-black"
                                          : "bg-destructive/20 text-destructive"
                                      }`}
                                    >
                                      {subValue ? "Đúng" : "Sai"}
                                    </Badge>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {q.explanation && (
                          <div className="mt-3 text-xs font-medium text-muted-foreground italic border-t-2 border-foreground/20 pt-2">
                            <span className="font-bold">Giải thích: </span>
                            <MathText content={q.explanation} />
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* Tab 3: File Info */}
            <TabsContent value="info" className="mt-4">
              <Card className="border-3 border-foreground bg-card p-6 shadow-[3px_3px_0px_hsl(var(--shadow-color))]">
                <h3 className="font-black uppercase text-base mb-4 border-b-2 border-foreground pb-2">
                  Chi tiết nguồn dữ liệu
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="font-bold text-muted-foreground">
                      Tên tệp gốc:
                    </dt>
                    <dd className="font-bold">{source.fileName}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-muted-foreground">
                      Thời gian tải lên:
                    </dt>
                    <dd className="font-medium">
                      {new Date(source.createdAt).toLocaleString("vi-VN")}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-muted-foreground">
                      Cập nhật lần cuối:
                    </dt>
                    <dd className="font-medium">
                      {new Date(source.updatedAt).toLocaleString("vi-VN")}
                    </dd>
                  </div>
                </dl>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Modal tạo bài kiểm tra từ tài liệu */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="border-3 border-foreground bg-background shadow-[5px_5px_0px_hsl(var(--shadow-color))] p-4 sm:p-6">
          <form onSubmit={handleCreateLibrary} className="min-w-0 w-full">
            <DialogHeader className="pr-8 text-left">
              <DialogTitle className="text-xl font-black uppercase">
                Tạo bài kiểm tra từ tài liệu
              </DialogTitle>
              <DialogDescription className="font-medium text-sm">
                Hệ thống sẽ tự động bóc tách các câu hỏi và đáp án từ văn bản
                hiện tại ({parsedQuestions.length} câu) và tạo một thư viện mới.
              </DialogDescription>
            </DialogHeader>

            {createLibError && (
              <div className="my-3 border-2 border-destructive bg-destructive/10 p-2 text-sm font-bold text-destructive">
                {createLibError}
              </div>
            )}

            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="libName" className="font-bold">
                  Tên thư viện bài kiểm tra:
                </Label>
                <Input
                  id="libName"
                  value={libraryName}
                  onChange={(e) => setLibraryName(e.target.value)}
                  className="mt-1 border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  required
                />
              </div>
              <div>
                <Label htmlFor="libTopic" className="font-bold">
                  Chủ đề / Môn học:
                </Label>
                <Input
                  id="libTopic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                  placeholder="Ví dụ: Lịch sử, Toán, Ngoại ngữ..."
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isCreatingLibrary}
                className="bg-primary text-black font-bold uppercase border-2 border-foreground shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isCreatingLibrary ? "Đang tạo..." : "Xác nhận tạo thư viện"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
