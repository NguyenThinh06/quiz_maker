import { z } from "zod";

export const answerSubmissionSchema = z.object({
  questionId: z.string().min(1, "Thiếu mã câu hỏi"),
  selectedAnswer: z.string().min(1, "Vui lòng chọn đáp án"),
});

export const submitAttemptSchema = z.object({
  answers: z.array(answerSubmissionSchema),
  guestName: z
    .string()
    .trim()
    .max(100, "Tên không được quá 100 ký tự")
    .optional(),
  startedAt: z.string().optional(),
});

export type AnswerSubmissionInput = z.infer<typeof answerSubmissionSchema>;
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;
