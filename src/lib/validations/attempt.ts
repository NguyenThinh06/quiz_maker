import { z } from "zod";

export const answerSubmissionSchema = z.object({
  questionId: z.string().min(1, "Thiếu mã câu hỏi"),
  selectedAnswer: z.string().min(1, "Vui lòng chọn đáp án"),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(answerSubmissionSchema)
    .max(2000)
    .refine(
      (answers) =>
        new Set(answers.map((answer) => answer.questionId)).size ===
        answers.length,
      "Không được gửi trùng câu hỏi.",
    ),
  guestName: z
    .string()
    .trim()
    .max(100, "Tên không được quá 100 ký tự")
    .optional(),
  startedAt: z.iso.datetime({ offset: true }).optional(),
});

export type AnswerSubmissionInput = z.infer<typeof answerSubmissionSchema>;
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;
