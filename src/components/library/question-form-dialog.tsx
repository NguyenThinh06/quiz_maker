"use client";

import * as React from "react";
import { CheckCircle2, Trash2, XCircle } from "lucide-react";
import { QuestionType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QuestionImageUploader } from "@/components/question/question-image-uploader";
import { TsaBlankEditor } from "@/components/question/tsa-blank-editor";
import { MathText } from "@/components/math/math-text";
import {
  extractBlankIds,
  formatBlankAnswerMap,
  formatTrueFalseMap,
  parseBlankAnswerMap,
  parseTrueFalseMap,
} from "@/lib/quiz/scoring";
import type {
  QuestionItem,
  QuestionOptionItem,
} from "@/components/library/question-manager-client";

interface QuestionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  libraryId: string;
  editingQuestion: QuestionItem | null;
  onSaved: (
    saved: QuestionItem,
    isEdit: boolean,
    regradedCount?: number,
  ) => void;
}

const DEFAULT_MC_OPTIONS: QuestionOptionItem[] = [
  { id: "A", text: "" },
  { id: "B", text: "" },
  { id: "C", text: "" },
  { id: "D", text: "" },
];

const DEFAULT_TF_SUBITEMS = [
  { id: "a", text: "", isTrue: true },
  { id: "b", text: "", isTrue: false },
  { id: "c", text: "", isTrue: true },
  { id: "d", text: "", isTrue: false },
];

function getInitialTfSubitems(q: QuestionItem | null) {
  if (!q || q.type !== QuestionType.TRUE_FALSE) {
    return DEFAULT_TF_SUBITEMS;
  }
  const tfMap = parseTrueFalseMap(q.correctAnswer || "");
  const parsedOpts = Array.isArray(q.options)
    ? (q.options as QuestionOptionItem[])
    : [];
  if (parsedOpts.length >= 2 && parsedOpts[0].id.length === 1) {
    return parsedOpts.map((opt) => ({
      id: opt.id.toLowerCase(),
      text: opt.text,
      isTrue: tfMap[opt.id.toLowerCase()] ?? true,
    }));
  }
  return [
    { id: "a", text: parsedOpts[0]?.text || "", isTrue: tfMap["a"] ?? true },
    { id: "b", text: parsedOpts[1]?.text || "", isTrue: tfMap["b"] ?? false },
    { id: "c", text: parsedOpts[2]?.text || "", isTrue: tfMap["c"] ?? true },
    { id: "d", text: parsedOpts[3]?.text || "", isTrue: tfMap["d"] ?? false },
  ];
}

function getInitialOptions(q: QuestionItem | null): QuestionOptionItem[] {
  if (!q) return DEFAULT_MC_OPTIONS;
  if (
    q.type === QuestionType.SHORT_ANSWER ||
    q.type === QuestionType.FILL_IN_BLANK
  ) {
    return [];
  }
  return Array.isArray(q.options) ? (q.options as QuestionOptionItem[]) : [];
}

export function QuestionFormDialog({
  open,
  onOpenChange,
  libraryId,
  editingQuestion,
  onSaved,
}: QuestionFormDialogProps) {
  const [questionText, setQuestionText] = React.useState(
    editingQuestion?.text ?? "",
  );
  const [imageUrl, setImageUrl] = React.useState<string | null>(
    editingQuestion?.imageUrl ?? null,
  );
  const [questionType, setQuestionType] = React.useState<QuestionType>(
    editingQuestion?.type ?? QuestionType.MULTIPLE_CHOICE,
  );
  const [pointsInput, setPointsInput] = React.useState<string>(
    String(editingQuestion?.points ?? 1.0),
  );
  const [shortAnswerCorrect, setShortAnswerCorrect] = React.useState<string>(
    editingQuestion?.type === QuestionType.SHORT_ANSWER
      ? editingQuestion.correctAnswer || ""
      : "",
  );
  const [blankAnswerMap, setBlankAnswerMap] = React.useState<string>(
    editingQuestion?.type === QuestionType.FILL_IN_BLANK ||
      editingQuestion?.type === QuestionType.DRAG_AND_DROP
      ? editingQuestion.correctAnswer || ""
      : "",
  );
  const [tfSubitems, setTfSubitems] = React.useState(() =>
    getInitialTfSubitems(editingQuestion),
  );
  const [options, setOptions] = React.useState<QuestionOptionItem[]>(() =>
    getInitialOptions(editingQuestion),
  );
  const [correctAnswer, setCorrectAnswer] = React.useState(
    editingQuestion?.type === QuestionType.MULTIPLE_CHOICE
      ? editingQuestion.correctAnswer
      : "A",
  );
  const [explanation, setExplanation] = React.useState(
    editingQuestion?.explanation ?? "",
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const questionTextRef = React.useRef<HTMLTextAreaElement | null>(null);

  const handleTypeChange = (newType: QuestionType) => {
    setQuestionType(newType);
    if (newType === QuestionType.MULTIPLE_CHOICE) {
      if (options.length === 0) {
        setOptions(DEFAULT_MC_OPTIONS);
      }
      if (!correctAnswer) setCorrectAnswer("A");
    } else if (newType === QuestionType.FILL_IN_BLANK) {
      setOptions([]);
    } else if (newType === QuestionType.DRAG_AND_DROP) {
      if (options.length === 0) {
        setOptions([
          { id: "1", text: "" },
          { id: "2", text: "" },
          { id: "3", text: "" },
        ]);
      }
    } else if (newType === QuestionType.TRUE_FALSE) {
      if (tfSubitems.length === 0) {
        setTfSubitems(DEFAULT_TF_SUBITEMS);
      }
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

    let finalOptions: QuestionOptionItem[] = [];
    let finalCorrectAnswer = "";

    if (questionType === QuestionType.SHORT_ANSWER) {
      if (!shortAnswerCorrect.trim()) {
        setErrorMessage("Vui lòng nhập đáp án đúng cho câu hỏi điền từ/số");
        return;
      }
      finalOptions = [];
      finalCorrectAnswer = shortAnswerCorrect.trim();
    } else if (questionType === QuestionType.FILL_IN_BLANK) {
      const blankIds = extractBlankIds(questionText);
      if (blankIds.length === 0) {
        setErrorMessage(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const map = parseBlankAnswerMap(blankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setErrorMessage(
          `Vui lòng nhập đáp án đúng cho ô trống {{${missing}}}.`,
        );
        return;
      }
      finalOptions = [];
      finalCorrectAnswer = formatBlankAnswerMap(map);
    } else if (questionType === QuestionType.DRAG_AND_DROP) {
      const blankIds = extractBlankIds(questionText);
      if (blankIds.length === 0) {
        setErrorMessage(
          "Vui lòng chèn ít nhất 1 ô trống dạng {{1}}, {{2}}... vào nội dung câu hỏi.",
        );
        return;
      }
      const cleanedOpts = options.map((opt) => ({
        id: opt.id.trim(),
        text: opt.text.trim(),
      }));
      if (cleanedOpts.some((opt) => !opt.text)) {
        setErrorMessage("Vui lòng nhập nội dung cho tất cả các thẻ kéo thả.");
        return;
      }
      if (cleanedOpts.length < blankIds.length) {
        setErrorMessage(
          "Số thẻ kéo thả phải lớn hơn hoặc bằng số ô trống trong câu.",
        );
        return;
      }
      const map = parseBlankAnswerMap(blankAnswerMap);
      const missing = blankIds.find((id) => !map[id]?.trim());
      if (missing) {
        setErrorMessage(`Vui lòng chọn thẻ đúng cho ô trống {{${missing}}}.`);
        return;
      }
      finalOptions = cleanedOpts;
      finalCorrectAnswer = formatBlankAnswerMap(map);
    } else if (questionType === QuestionType.TRUE_FALSE) {
      for (const sub of tfSubitems) {
        if (!sub.text.trim()) {
          setErrorMessage(
            `Nội dung nhận định ý (${sub.id.toUpperCase()}) không được để trống`,
          );
          return;
        }
      }
      finalOptions = tfSubitems.map((s) => ({
        id: s.id,
        text: s.text.trim(),
      }));
      finalCorrectAnswer = formatTrueFalseMap(
        tfSubitems.reduce(
          (acc, cur) => {
            acc[cur.id] = cur.isTrue;
            return acc;
          },
          {} as Record<string, boolean>,
        ),
      );
    } else {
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
      finalOptions = options;
      finalCorrectAnswer = correctAnswer;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const parsedPoints = parseFloat(pointsInput);
    const finalPoints =
      !isNaN(parsedPoints) && parsedPoints >= 0.05
        ? Math.min(10.0, Math.round(parsedPoints * 100) / 100)
        : 1.0;

    const payload = {
      text: questionText,
      imageUrl: imageUrl || null,
      type: questionType,
      options: finalOptions,
      correctAnswer: finalCorrectAnswer,
      points: finalPoints,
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

        const { data, regradedAttemptsCount } = await res.json();
        onSaved(data, true, regradedAttemptsCount);
      } else {
        const res = await fetch(`/api/libraries/${libraryId}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Không thể tạo câu hỏi");
        }

        const { data } = await res.json();
        onSaved(data, false);
      }

      onOpenChange(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-3 border-foreground bg-card shadow-[6px_6px_0px_hsl(var(--shadow-color))] sm:max-w-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase">
              {editingQuestion ? "Sửa câu hỏi" : "Thêm câu hỏi mới"}
            </DialogTitle>
            <DialogDescription className="font-medium text-foreground/80">
              Soạn câu hỏi, các phương án lựa chọn và đánh dấu đáp án chính xác.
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
                Loại câu hỏi *
              </Label>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={
                    questionType === QuestionType.MULTIPLE_CHOICE
                      ? "default"
                      : "outline"
                  }
                  onClick={() => handleTypeChange(QuestionType.MULTIPLE_CHOICE)}
                  className="border-2 border-foreground font-bold text-xs sm:text-sm"
                >
                  Trắc nghiệm (4 lựa chọn)
                </Button>
                <Button
                  type="button"
                  variant={
                    questionType === QuestionType.TRUE_FALSE
                      ? "default"
                      : "outline"
                  }
                  onClick={() => handleTypeChange(QuestionType.TRUE_FALSE)}
                  className="border-2 border-foreground font-bold text-xs sm:text-sm"
                >
                  Đúng / Sai (4 ý chuẩn THPT)
                </Button>
                <Button
                  type="button"
                  variant={
                    questionType === QuestionType.SHORT_ANSWER
                      ? "default"
                      : "outline"
                  }
                  onClick={() => handleTypeChange(QuestionType.SHORT_ANSWER)}
                  className="border-2 border-foreground font-bold text-xs sm:text-sm"
                >
                  Điền đáp án ngắn
                </Button>
                <Button
                  type="button"
                  variant={
                    questionType === QuestionType.FILL_IN_BLANK
                      ? "default"
                      : "outline"
                  }
                  onClick={() => handleTypeChange(QuestionType.FILL_IN_BLANK)}
                  className="border-2 border-foreground font-bold text-xs sm:text-sm"
                >
                  Điền ô trống trong câu
                </Button>
                <Button
                  type="button"
                  variant={
                    questionType === QuestionType.DRAG_AND_DROP
                      ? "default"
                      : "outline"
                  }
                  onClick={() => handleTypeChange(QuestionType.DRAG_AND_DROP)}
                  className="border-2 border-foreground font-bold text-xs sm:text-sm"
                >
                  Kéo thả
                </Button>
              </div>
            </div>

            {/* Points per question */}
            <div className="rounded-lg border-2 border-foreground bg-muted/40 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-black uppercase tracking-wider">
                  Điểm số của câu hỏi *
                </Label>
                <span className="text-[11px] font-bold text-primary bg-primary/20 px-2 py-0.5 border border-foreground rounded">
                  Barem chấm chuẩn THPT Quốc Gia
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[0.25, 0.5, 1.0, 2.0, 2.5].map((preset) => {
                  const isSelected = parseFloat(pointsInput) === preset;
                  return (
                    <Button
                      key={preset}
                      type="button"
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      onClick={() => setPointsInput(String(preset))}
                      className={`h-8 border-2 border-foreground font-black text-xs ${
                        isSelected ? "bg-primary text-black" : ""
                      }`}
                    >
                      {preset} điểm
                    </Button>
                  );
                })}
                <div className="flex items-center gap-1.5 ml-auto">
                  <Input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="10"
                    value={pointsInput}
                    onChange={(e) => setPointsInput(e.target.value)}
                    onBlur={() => {
                      const val = parseFloat(pointsInput);
                      if (isNaN(val) || val < 0.05) {
                        setPointsInput("1.0");
                      } else if (val > 10.0) {
                        setPointsInput("10.0");
                      }
                    }}
                    className="h-8 w-24 border-2 border-foreground text-xs font-black bg-background text-center"
                    placeholder="0.25 - 10"
                  />
                  <span className="text-xs font-bold text-foreground">
                    điểm
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {questionType === QuestionType.TRUE_FALSE
                  ? "💡 Barem Đúng/Sai 4 ý BGD&ĐT: 1 ý đúng = 10% điểm (0.1đ), 2 ý = 25% (0.25đ), 3 ý = 50% (0.5đ), 4 ý = 100% điểm câu."
                  : questionType === QuestionType.SHORT_ANSWER
                    ? "💡 Điền đáp án: Thí sinh điền đúng chính xác sẽ nhận trọn vẹn điểm câu (hỗ trợ nhiều biến thể cách nhau bằng '|')."
                    : questionType === QuestionType.FILL_IN_BLANK
                      ? "💡 Điền ô trống (TSA): Chèn {{1}}, {{2}}... vào câu hỏi. Điểm được chia đều theo số ô điền đúng."
                      : questionType === QuestionType.DRAG_AND_DROP
                        ? "💡 Kéo thả (TSA): Chèn {{1}}, {{2}}... vào câu hỏi và tạo ngân hàng thẻ (có thể thêm thẻ nhiễu). Điểm được chia đều theo số ô đúng."
                        : "💡 Trắc nghiệm 4 lựa chọn: Chọn đáp án đúng duy nhất nhận trọn vẹn điểm câu."}
              </p>
            </div>

            {/* Question Text */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wider">
                Nội dung câu hỏi *
              </Label>
              <Textarea
                ref={questionTextRef}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Nhập nội dung câu hỏi..."
                className="mt-1 border-2 border-foreground font-medium"
                rows={3}
                required
              />
              {questionText.includes("$") && (
                <div className="mt-2 p-2.5 rounded border border-foreground/30 bg-muted/40 text-sm">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">
                    Xem trước công thức câu hỏi:
                  </span>
                  <MathText content={questionText} />
                </div>
              )}
            </div>

            {/* Question Image */}
            <div>
              <QuestionImageUploader
                imageUrl={imageUrl}
                onImageChange={setImageUrl}
                disabled={isSubmitting}
              />
            </div>

            {/* Dynamic Answer Section based on Question Type */}
            {questionType === QuestionType.FILL_IN_BLANK ||
            questionType === QuestionType.DRAG_AND_DROP ? (
              <TsaBlankEditor
                type={questionType}
                questionText={questionText}
                options={options}
                correctAnswer={blankAnswerMap}
                onOptionsChange={setOptions}
                onCorrectAnswerChange={setBlankAnswerMap}
                onInsertPlaceholder={(placeholder) => {
                  const el = questionTextRef.current;
                  if (!el) {
                    setQuestionText((prev) =>
                      prev ? `${prev} ${placeholder}` : placeholder,
                    );
                    return;
                  }
                  const start = el.selectionStart ?? questionText.length;
                  const end = el.selectionEnd ?? questionText.length;
                  const nextText =
                    questionText.slice(0, start) +
                    placeholder +
                    questionText.slice(end);
                  setQuestionText(nextText);
                  requestAnimationFrame(() => {
                    el.focus();
                    const pos = start + placeholder.length;
                    el.setSelectionRange(pos, pos);
                  });
                }}
              />
            ) : questionType === QuestionType.SHORT_ANSWER ? (
              <div className="space-y-2 rounded-lg border-2 border-foreground bg-primary/10 p-3.5">
                <Label className="text-xs font-black uppercase tracking-wider text-foreground">
                  Đáp án đúng (chuỗi văn bản hoặc số) *
                </Label>
                <Input
                  value={shortAnswerCorrect}
                  onChange={(e) => setShortAnswerCorrect(e.target.value)}
                  placeholder="Ví dụ: Hà Nội hoặc 3.14 hoặc 12|mười hai"
                  className="border-2 border-foreground bg-background font-bold text-sm"
                  required
                />
                <p className="text-[11px] text-muted-foreground font-medium">
                  * Hệ thống không phân biệt chữ hoa/chữ thường khi chấm. Nếu có
                  nhiều cách viết đúng khác nhau, ngăn cách bằng dấu gạch đứng (
                  <code>|</code>), ví dụ: <code>10|mười</code> hoặc{" "}
                  <code>3.14|3,14|pi</code>.
                </p>
              </div>
            ) : questionType === QuestionType.TRUE_FALSE ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    4 Nhận định &amp; Đáp án Đúng / Sai tương ứng *
                  </Label>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    4 ý (a, b, c, d)
                  </span>
                </div>
                <p className="text-xs font-semibold text-muted-foreground">
                  Nhập nội dung 4 mệnh đề và bấm chọn <strong>ĐÚNG</strong> hoặc{" "}
                  <strong>SAI</strong> cho từng ý:
                </p>
                <div className="space-y-2.5">
                  {tfSubitems.map((sub, idx) => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-lg border-2 border-foreground bg-card shadow-[2px_2px_0px_hsl(var(--shadow-color))] flex flex-col sm:flex-row sm:items-center gap-2.5"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-foreground bg-foreground font-black text-background text-xs uppercase">
                          {sub.id}
                        </span>
                        <Input
                          value={sub.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTfSubitems((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, text: val } : s,
                              ),
                            );
                          }}
                          placeholder={`Nội dung nhận định ý ${sub.id.toUpperCase()}...`}
                          className="flex-1 border-2 border-foreground font-medium text-xs sm:text-sm"
                          required
                        />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            setTfSubitems((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, isTrue: true } : s,
                              ),
                            )
                          }
                          className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
                            sub.isTrue
                              ? "bg-emerald-400 text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                              : "bg-muted text-foreground hover:bg-emerald-200"
                          }`}
                        >
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Đúng
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            setTfSubitems((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, isTrue: false } : s,
                              ),
                            )
                          }
                          className={`h-8 border-2 border-foreground font-black text-xs uppercase transition-all ${
                            !sub.isTrue
                              ? "bg-rose-400 text-white shadow-[2px_2px_0px_hsl(var(--shadow-color))] -translate-y-0.5"
                              : "bg-muted text-foreground hover:bg-rose-200"
                          }`}
                        >
                          <XCircle className="mr-1 h-3.5 w-3.5" /> Sai
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider">
                    Các lựa chọn &amp; Đáp án đúng *
                  </Label>
                  {options.length < 6 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addOption}
                      className="h-7 border-2 border-foreground text-xs font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                    >
                      + Thêm lựa chọn
                    </Button>
                  )}
                </div>

                <div>
                  <RadioGroup
                    value={correctAnswer}
                    onValueChange={setCorrectAnswer}
                    className="mt-2 space-y-2"
                  >
                    {options.map((opt, idx) => (
                      <div
                        key={opt.id}
                        className="flex items-center gap-3 rounded border-2 border-foreground bg-card p-2.5 shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                      >
                        <RadioGroupItem
                          value={opt.id}
                          id={`opt-${opt.id}`}
                          className="border-2 border-foreground h-5 w-5"
                        />
                        <span className="flex min-w-8 h-8 px-2 shrink-0 items-center justify-center rounded border-2 border-foreground bg-foreground font-black text-background text-sm">
                          {opt.id}
                        </span>
                        <Input
                          value={opt.text}
                          onChange={(e) =>
                            updateOptionText(idx, e.target.value)
                          }
                          placeholder={`Nội dung phương án ${opt.id}...`}
                          className="flex-1 border-2 border-foreground font-medium"
                          required
                        />
                        {options.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeOption(idx)}
                            className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                            title="Xóa lựa chọn này"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </RadioGroup>
                  <p className="mt-1.5 text-xs font-medium text-foreground/70">
                    * Tích chọn radio tròn phía trước để đánh dấu đáp án ĐÚNG.
                  </p>
                </div>
              </div>
            )}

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
              {explanation.includes("$") && (
                <div className="mt-2 p-2.5 rounded border border-foreground/30 bg-muted/40 text-sm">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">
                    Xem trước công thức giải thích:
                  </span>
                  <MathText content={explanation} />
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="mt-6 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-2 border-foreground font-bold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary text-black border-2 border-foreground font-bold shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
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
  );
}
