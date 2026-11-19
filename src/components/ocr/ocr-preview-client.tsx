"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Play,
  RotateCw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  HelpCircle,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { parseQuestionsFromText, ParsedQuestion } from "@/services/ocr.service";

interface SourceItem {
  id: string;
  fileName: string;
  fileKey: string;
  fileSize: number;
  mimeType: string;
  rawText: string | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  errorMessage: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  libraryId?: string | null;
}

interface OcrPreviewClientProps {
  initialSource: SourceItem;
}

export function OcrPreviewClient({ initialSource }: OcrPreviewClientProps) {
  const router = useRouter();
  const [source, setSource] = React.useState<SourceItem>(initialSource);
  const [text, setText] = React.useState<string>(initialSource.rawText || "");
  const [isProcessing, setIsProcessing] = React.useState(
    initialSource.status === "PROCESSING",
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveMessage, setSaveMessage] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState(
    initialSource.errorMessage || "",
  );
  const [language, setLanguage] = React.useState("vie");

  // Create Library Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [libraryName, setLibraryName] = React.useState(
    `Bộ câu hỏi từ ${initialSource.fileName.replace(/\.[^/.]+$/, "")}`,
  );
  const [topic, setTopic] = React.useState("Tài liệu OCR");
  const [isCreatingLibrary, setIsCreatingLibrary] = React.useState(false);
  const [createLibError, setCreateLibError] = React.useState("");

  const parsedQuestions: ParsedQuestion[] = React.useMemo(() => {
    return parseQuestionsFromText(text);
  }, [text]);

  const handleRunOcr = async () => {
    setIsProcessing(true);
    setErrorMessage("");
    setSaveMessage("");

    try {
      const res = await fetch(`/api/sources/${source.id}/ocr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi xử lý OCR.");
      }

      setSource(data.source);
      setText(data.source.rawText || "");
      setSaveMessage("Nhận dạng OCR thành công!");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Không thể thực hiện OCR lúc này.";
      setErrorMessage(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveText = async () => {
    setIsSaving(true);
    setSaveMessage("");
    setErrorMessage("");

    try {
      const res = await fetch(`/api/sources/${source.id}/ocr`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text }),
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
          <Badge className="bg-warning text-black border-2 border-foreground font-black uppercase animate-pulse">
            <RotateCw className="mr-1 h-3.5 w-3.5 animate-spin" /> Đang xử lý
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
        <div className="flex items-center gap-3">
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
          <div>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              {source.fileName}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              Dung lượng: {(source.fileSize / 1024 / 1024).toFixed(2)} MB • Định
              dạng: {source.mimeType}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {renderStatusBadge()}
          {source.status === "COMPLETED" && (
            <Button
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
      {source.status === "PENDING" ||
      (source.status === "FAILED" && !text.trim()) ? (
        <Card className="border-3 border-foreground bg-card p-8 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
          <CardHeader>
            <CardTitle className="text-2xl font-black uppercase">
              Tài liệu chưa được nhận dạng OCR
            </CardTitle>
            <CardDescription className="text-base font-medium">
              Khởi động worker nhận dạng quang học DeepDoc + VietOCR AI để bóc
              tách chính xác toàn bộ văn bản và câu hỏi từ tài liệu PDF hoặc
              hình ảnh này.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 pt-4">
            <div className="flex items-center gap-3">
              <Label htmlFor="lang" className="font-bold">
                Ngôn ngữ OCR:
              </Label>
              <select
                id="lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="border-2 border-foreground bg-background px-3 py-1.5 font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <option value="vie">Tiếng Việt (DeepDoc + VietOCR AI)</option>
                <option value="vie+fra">Tiếng Việt &amp; Tiếng Pháp</option>
                <option value="fra">Tiếng Pháp (fra)</option>
                <option value="eng">Tiếng Anh (eng)</option>
              </select>
            </div>
            <Button
              size="lg"
              disabled={isProcessing}
              onClick={handleRunOcr}
              className="bg-primary text-black font-black uppercase text-base shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
            >
              {isProcessing ? (
                <>
                  <RotateCw className="mr-2 h-5 w-5 animate-spin" />
                  Đang nhận dạng tài liệu...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-5 w-5 fill-current" />
                  Bắt đầu nhận dạng OCR
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Tabs defaultValue="editor" className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-foreground pb-2">
              <TabsList className="bg-muted border-2 border-foreground">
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
                  variant="outline"
                  size="sm"
                  disabled={isProcessing}
                  onClick={handleRunOcr}
                  className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                >
                  <RotateCw
                    className={`mr-1.5 h-4 w-4 ${isProcessing ? "animate-spin" : ""}`}
                  />
                  Chạy lại OCR
                </Button>
                <Button
                  size="sm"
                  disabled={isSaving}
                  onClick={handleSaveText}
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
                        Văn bản bóc tách
                      </CardTitle>
                      <CardDescription className="font-medium text-xs">
                        Bạn có thể trực tiếp sửa các từ nhận dạng sai, thêm/bớt
                        câu hỏi hoặc đáp án trước khi bấm tạo bài kiểm tra.
                      </CardDescription>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground border-2 border-foreground px-2 py-1 bg-muted">
                      {text.length} ký tự • {text.split("\n").length} dòng
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={20}
                    className="w-full font-mono text-sm leading-relaxed border-2 border-foreground p-4 bg-background resize-y"
                    placeholder="Văn bản trích xuất từ tài liệu sẽ hiển thị ở đây..."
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
                    Hãy định dạng văn bản theo cú pháp: &quot;Câu 1: ... A. ...
                    B. ... Đáp án: A&quot; ở tab Soạn thảo văn bản.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {parsedQuestions.map((q, idx) => (
                    <Card
                      key={idx}
                      className="border-3 border-foreground bg-card p-5 shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
                    >
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <span className="font-black text-sm bg-primary text-black border-2 border-foreground px-2 py-0.5">
                          Câu {idx + 1}
                        </span>
                        <Badge
                          variant="outline"
                          className="border-2 border-foreground font-bold"
                        >
                          Đáp án đúng: {q.correctAnswer}
                        </Badge>
                      </div>
                      <p className="font-bold text-base mb-4">{q.text}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt) => {
                          const isCorrect = opt.id === q.correctAnswer;
                          return (
                            <div
                              key={opt.id}
                              className={`p-2.5 border-2 border-foreground text-sm font-semibold flex items-center gap-2 ${
                                isCorrect
                                  ? "bg-success/20 border-success"
                                  : "bg-background"
                              }`}
                            >
                              <span className="font-black px-1.5 py-0.5 border border-foreground bg-muted text-xs">
                                {opt.id}
                              </span>
                              <span>{opt.text}</span>
                            </div>
                          );
                        })}
                      </div>
                      {q.explanation && (
                        <p className="mt-3 text-xs font-medium text-muted-foreground italic border-t-2 border-foreground/20 pt-2">
                          Giải thích: {q.explanation}
                        </p>
                      )}
                    </Card>
                  ))}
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
                      Khóa lưu trữ S3:
                    </dt>
                    <dd className="font-mono text-xs break-all">
                      {source.fileKey}
                    </dd>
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

      {/* Modal Tạo bài kiểm tra từ OCR */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="border-3 border-foreground bg-background shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
          <form onSubmit={handleCreateLibrary}>
            <DialogHeader>
              <DialogTitle className="text-xl font-black uppercase">
                Tạo bài kiểm tra từ tài liệu OCR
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
