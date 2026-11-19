"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  HelpCircle,
  PlayCircle,
  FileQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { QuestionType } from "@prisma/client";

export interface QuestionOptionItem {
  id: string;
  text: string;
}

export interface QuestionItem {
  id: string;
  libraryId: string;
  text: string;
  type: QuestionType;
  options: QuestionOptionItem[] | unknown;
  correctAnswer: string;
  explanation: string | null;
  orderIndex: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface LibraryDetail {
  id: string;
  name: string;
  topic: string | null;
  description: string | null;
}

interface QuestionManagerClientProps {
  library: LibraryDetail;
  initialQuestions: QuestionItem[];
}

export function QuestionManagerClient({
  library,
  initialQuestions,
}: QuestionManagerClientProps) {
  const [questions, setQuestions] =
    React.useState<QuestionItem[]>(initialQuestions);

  // Create / Edit modal state
  const [isOpenModal, setIsOpenModal] = React.useState(false);
  const [editingQuestion, setEditingQuestion] =
    React.useState<QuestionItem | null>(null);

  const [questionText, setQuestionText] = React.useState("");
  const [questionType, setQuestionType] = React.useState<QuestionType>(
    QuestionType.MULTIPLE_CHOICE,
  );
  const [options, setOptions] = React.useState<QuestionOptionItem[]>([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [correctAnswer, setCorrectAnswer] = React.useState("A");
  const [explanation, setExplanation] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");

  // Delete modal state
  const [deletingQuestion, setDeletingQuestion] =
    React.useState<QuestionItem | null>(null);

  const openCreateModal = () => {
    setEditingQuestion(null);
    setQuestionText("");
    setQuestionType(QuestionType.MULTIPLE_CHOICE);
    setOptions([
      { id: "A", text: "" },
      { id: "B", text: "" },
      { id: "C", text: "" },
      { id: "D", text: "" },
    ]);
    setCorrectAnswer("A");
    setExplanation("");
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const openEditModal = (q: QuestionItem) => {
    setEditingQuestion(q);
    setQuestionText(q.text);
    setQuestionType(q.type);

    const parsedOptions = Array.isArray(q.options)
      ? (q.options as QuestionOptionItem[])
      : [];
    setOptions(parsedOptions);
    setCorrectAnswer(q.correctAnswer);
    setExplanation(q.explanation || "");
    setErrorMessage("");
    setIsOpenModal(true);
  };

  const handleTypeChange = (newType: QuestionType) => {
    setQuestionType(newType);
    if (newType === QuestionType.TRUE_FALSE) {
      setOptions([
        { id: "true", text: "Đúng" },
        { id: "false", text: "Sai" },
      ]);
      setCorrectAnswer("true");
    } else {
      setOptions([
        { id: "A", text: "" },
        { id: "B", text: "" },
        { id: "C", text: "" },
        { id: "D", text: "" },
      ]);
      setCorrectAnswer("A");
    }
  };

  const updateOptionText = (index: number, text: string) => {
    setOptions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], text };
      return next;
    });
  };

  const addOption = () => {
    if (options.length >= 6) return;
    const nextChar = String.fromCharCode(65 + options.length);
    setOptions((prev) => [...prev, { id: nextChar, text: "" }]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    const removedId = options[index].id;
    const next = options.filter((_, i) => i !== index);
    setOptions(next);
    if (correctAnswer === removedId && next.length > 0) {
      setCorrectAnswer(next[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      setErrorMessage("Nội dung câu hỏi không được để trống");
      return;
    }

    // Verify option texts
    for (const opt of options) {
      if (!opt.text.trim()) {
        setErrorMessage(`Lựa chọn (${opt.id}) không được để trống`);
        return;
      }
    }

    if (!correctAnswer) {
      setErrorMessage("Vui lòng chọn đáp án đúng");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const payload = {
      text: questionText,
      type: questionType,
      options,
      correctAnswer,
      explanation: explanation.trim() || undefined,
    };

    try {
      if (editingQuestion) {
        const res = await fetch(`/api/questions/${editingQuestion.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Không thể cập nhật câu hỏi");
        }

        const { data } = await res.json();
        setQuestions((prev) =>
          prev.map((q) => (q.id === editingQuestion.id ? data : q)),
        );
      } else {
        const res = await fetch(`/api/libraries/${library.id}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Không thể tạo câu hỏi");
        }

        const { data } = await res.json();
        setQuestions((prev) => [...prev, data]);
      }

      setIsOpenModal(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingQuestion) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/questions/${deletingQuestion.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xóa câu hỏi");
      }

      setQuestions((prev) => prev.filter((q) => q.id !== deletingQuestion.id));
      setDeletingQuestion(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Không thể xóa câu hỏi");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top back navigation */}
      <div className="mb-6">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
        >
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Quay lại Dashboard
          </Link>
        </Button>
      </div>

      {/* Library info banner */}
      <header className="border-3 border-foreground bg-white p-6 shadow-[4px_4px_0px_hsl(var(--shadow-color))] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Badge className="bg-primary text-foreground border-2 border-foreground font-bold uppercase">
                {library.topic || "Chung"}
              </Badge>
              <span className="text-sm font-bold text-foreground/80">
                {questions.length} câu hỏi
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-black uppercase tracking-tight sm:text-4xl">
              {library.name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm font-medium text-foreground/80">
              {library.description || "Chưa có mô tả cho thư viện này."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={openCreateModal}
              className="bg-primary text-foreground border-2 border-foreground font-bold uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
            >
              <Plus className="mr-2 h-5 w-5" />
              Thêm câu hỏi
            </Button>
            {questions.length > 0 && (
              <Button
                asChild
                className="bg-success text-foreground border-2 border-foreground font-bold uppercase shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
              >
                <Link href={`/quiz/take/${library.id}`}>
                  <PlayCircle className="mr-2 h-5 w-5" />
                  Làm bài thi
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Questions List */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black uppercase tracking-tight">
            Danh sách câu hỏi ({questions.length})
          </h2>
        </div>

        {questions.length === 0 ? (
          <Card className="border-3 border-dashed border-foreground bg-white p-12 text-center shadow-[4px_4px_0px_hsl(var(--shadow-color))]">
            <FileQuestion className="mx-auto h-12 w-12 text-foreground/60" />
            <h3 className="mt-4 text-xl font-bold uppercase">
              Thư viện chưa có câu hỏi
            </h3>
            <p className="mt-2 text-foreground/80">
              Nhấn &quot;Thêm câu hỏi&quot; để bắt đầu soạn câu hỏi trắc nghiệm
              hoặc đúng/sai cho đề thi này.
            </p>
            <Button
              onClick={openCreateModal}
              className="mt-6 bg-primary text-foreground font-bold uppercase shadow-[3px_3px_0px_hsl(var(--shadow-color))]"
            >
              <Plus className="mr-2 h-4 w-4" />
              Soạn câu hỏi ngay
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {questions.map((q, index) => {
              const opts = Array.isArray(q.options)
                ? (q.options as QuestionOptionItem[])
                : [];

              return (
                <Card
                  key={q.id}
                  className="border-3 border-foreground bg-white shadow-[4px_4px_0px_hsl(var(--shadow-color))]"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-2 border-foreground font-black"
                        >
                          Câu {index + 1}
                        </Badge>
                        <Badge className="bg-info text-foreground border-2 border-foreground font-bold">
                          {q.type === QuestionType.MULTIPLE_CHOICE
                            ? "Trắc nghiệm"
                            : "Đúng / Sai"}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => openEditModal(q)}
                          className="h-8 w-8 border-2 border-foreground hover:bg-accent"
                          title="Sửa câu hỏi"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setDeletingQuestion(q)}
                          className="h-8 w-8 border-2 border-foreground hover:bg-destructive hover:text-white"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <CardTitle className="mt-3 text-lg font-bold">
                      {q.text}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="pt-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {opts.map((opt) => {
                        const isCorrect = opt.id === q.correctAnswer;
                        return (
                          <div
                            key={opt.id}
                            className={`flex items-center justify-between rounded border-2 border-foreground p-3 font-medium transition ${
                              isCorrect
                                ? "bg-success/20 border-foreground font-bold"
                                : "bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded border border-foreground bg-foreground text-xs font-black text-white">
                                {opt.id.toUpperCase()}
                              </span>
                              <span>{opt.text}</span>
                            </div>
                            {isCorrect && (
                              <CheckCircle2 className="h-5 w-5 text-foreground shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-4 flex items-start gap-2 rounded border-2 border-foreground bg-accent/30 p-3 text-sm">
                        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <strong className="block font-bold">
                            Giải thích:
                          </strong>
                          <span>{q.explanation}</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Question Dialog */}
      <Dialog open={isOpenModal} onOpenChange={setIsOpenModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-3 border-foreground bg-white shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase">
                {editingQuestion ? "Sửa câu hỏi" : "Thêm câu hỏi mới"}
              </DialogTitle>
              <DialogDescription className="font-medium text-foreground/80">
                Soạn câu hỏi, các phương án lựa chọn và đánh dấu đáp án chính
                xác.
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="mt-4 rounded border-2 border-destructive bg-destructive/10 p-3 text-sm font-bold text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {/* Type selector */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Loại câu hỏi
                </Label>
                <div className="mt-2 flex gap-4">
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.MULTIPLE_CHOICE
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      handleTypeChange(QuestionType.MULTIPLE_CHOICE)
                    }
                    className="border-2 border-foreground font-bold"
                  >
                    Nhiều lựa chọn (Trắc nghiệm)
                  </Button>
                  <Button
                    type="button"
                    variant={
                      questionType === QuestionType.TRUE_FALSE
                        ? "default"
                        : "outline"
                    }
                    onClick={() => handleTypeChange(QuestionType.TRUE_FALSE)}
                    className="border-2 border-foreground font-bold"
                  >
                    Đúng / Sai
                  </Button>
                </div>
              </div>

              {/* Question Text */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Nội dung câu hỏi *
                </Label>
                <Textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={3}
                  required
                />
              </div>

              {/* Options */}
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    Các lựa chọn &amp; Đáp án đúng *
                  </Label>
                  {questionType === QuestionType.MULTIPLE_CHOICE &&
                    options.length < 6 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addOption}
                        className="h-7 border-2 border-foreground text-xs font-bold"
                      >
                        + Thêm lựa chọn
                      </Button>
                    )}
                </div>

                <RadioGroup
                  value={correctAnswer}
                  onValueChange={setCorrectAnswer}
                  className="mt-2 space-y-2"
                >
                  {options.map((opt, idx) => (
                    <div
                      key={opt.id}
                      className="flex items-center gap-2 rounded border-2 border-foreground bg-white p-2"
                    >
                      <RadioGroupItem
                        value={opt.id}
                        id={`opt-${opt.id}`}
                        className="border-2 border-foreground"
                      />
                      <span className="w-6 font-black uppercase text-center">
                        {opt.id}
                      </span>
                      <Input
                        value={opt.text}
                        onChange={(e) => updateOptionText(idx, e.target.value)}
                        placeholder={`Nội dung phương án ${opt.id}...`}
                        className="flex-1 border border-foreground"
                        required
                      />
                      {questionType === QuestionType.MULTIPLE_CHOICE &&
                        options.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeOption(idx)}
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Xóa lựa chọn này"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                    </div>
                  ))}
                </RadioGroup>
                <p className="mt-1 text-xs font-medium text-foreground/70">
                  * Tích chọn radio tròn phía trước để đánh dấu đáp án ĐÚNG.
                </p>
              </div>

              {/* Explanation */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider">
                  Lời giải thích chi tiết (Tùy chọn)
                </Label>
                <Textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Giải thích lý do tại sao đáp án này đúng để hỗ trợ người học..."
                  className="mt-1 border-2 border-foreground font-medium"
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpenModal(false)}
                className="border-2 border-foreground font-bold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingQuestion
                    ? "Lưu thay đổi"
                    : "Tạo câu hỏi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Question Dialog */}
      <Dialog
        open={!!deletingQuestion}
        onOpenChange={(open) => !open && setDeletingQuestion(null)}
      >
        <DialogContent className="border-3 border-foreground bg-white shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase text-destructive">
              Xác nhận xóa câu hỏi
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground">
              Bạn có chắc chắn muốn xóa câu hỏi này khỏi thư viện? Hành động này
              không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingQuestion(null)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
            >
              {isSubmitting ? "Đang xóa..." : "Xóa vĩnh viễn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
