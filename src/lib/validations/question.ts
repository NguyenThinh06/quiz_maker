import { z } from "zod";
import { QuestionType } from "@prisma/client";
import {
  extractBlankIds,
  parseBlankAnswerMap,
  parseTrueFalseMap,
} from "@/lib/quiz/scoring";

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1, "Mã lựa chọn không được trống"),
  text: z.string().trim().min(1, "Nội dung lựa chọn không được trống"),
});

export const imageUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val || val.trim() === "") return true;
      if (val.startsWith("data:image/") || val.startsWith("/")) return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Đường dẫn ảnh không hợp lệ" },
  );

export const createQuestionSchema = z
  .object({
    text: z.string().trim().min(1, "Nội dung câu hỏi không được để trống"),
    imageUrl: imageUrlSchema,
    type: z.enum(QuestionType).default(QuestionType.MULTIPLE_CHOICE),
    options: z.array(questionOptionSchema).max(26).default([]),
    correctAnswer: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn hoặc nhập đáp án đúng"),
    points: z
      .number()
      .min(0.05, "Điểm tối thiểu là 0.05 điểm")
      .max(10.0, "Điểm tối đa của một câu không được vượt quá 10.0 điểm")
      .default(1.0),
    explanation: z.string().trim().optional().nullable(),
    orderIndex: z.number().int().nonnegative().optional(),
  })
  .superRefine((data, ctx) => {
    // 1. SHORT_ANSWER
    if (data.type === QuestionType.SHORT_ANSWER) {
      if (!data.correctAnswer || !data.correctAnswer.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["correctAnswer"],
          message: "Vui lòng nhập đáp án đúng cho câu hỏi điền đáp án.",
        });
      }
      return;
    }

    // 2. MULTIPLE_CHOICE
    if (data.type === QuestionType.MULTIPLE_CHOICE) {
      if (data.options.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Câu hỏi trắc nghiệm cần có ít nhất 2 lựa chọn đáp án.",
        });
      }
      const match = data.options.some(
        (opt) =>
          opt.id.toLowerCase() === data.correctAnswer.trim().toLowerCase(),
      );
      if (!match) {
        ctx.addIssue({
          code: "custom",
          path: ["correctAnswer"],
          message: "Đáp án đúng phải trùng khớp với một trong các lựa chọn.",
        });
      }
      const ids = data.options.map((option) => option.id);
      if (new Set(ids.map((id) => id.toLowerCase())).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Mã lựa chọn bị trùng.",
        });
      }
      return;
    }

    // 3. TRUE_FALSE
    if (data.type === QuestionType.TRUE_FALSE) {
      const ids = data.options.map((opt) => opt.id.toLowerCase());
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Mã lựa chọn bị trùng.",
        });
      }

      // Supports either legacy 2-option (true/false) OR THPT QG 2-4 sub-items (a, b, c, d)
      const isLegacyTF =
        ids.length === 2 && ids.includes("true") && ids.includes("false");
      const isMultiSubitems = ids.length >= 2 && ids.length <= 4;

      if (!isLegacyTF && !isMultiSubitems) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message:
            "Câu đúng/sai cần có 2 lựa chọn (Đúng/Sai) hoặc từ 2-4 mệnh đề (a, b, c, d).",
        });
        return;
      }

      if (isLegacyTF) {
        const lowerAns = data.correctAnswer.toLowerCase();
        if (
          lowerAns !== "true" &&
          lowerAns !== "false" &&
          lowerAns !== "đúng" &&
          lowerAns !== "sai"
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message:
              "Đáp án đúng cho câu Đúng/Sai 2 lựa chọn phải là true hoặc false.",
          });
        }
      } else {
        const tfMap = parseTrueFalseMap(data.correctAnswer);
        const hasAllSubitems = ids.every((id) => tfMap[id] !== undefined);
        if (!hasAllSubitems) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message:
              "Đáp án đúng cho câu Đúng/Sai nhiều ý phải xác định Đúng hoặc Sai cho từng ý (a, b, c, d).",
          });
        }
      }
      return;
    }

    // 4. FILL_IN_BLANK
    if (data.type === QuestionType.FILL_IN_BLANK) {
      const blankIds = extractBlankIds(data.text);
      if (blankIds.length < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["text"],
          message:
            "Câu hỏi điền ô trống cần ít nhất 1 vị trí ô trống dạng {{1}}, {{2}}...",
        });
        return;
      }
      const ansMap = parseBlankAnswerMap(data.correctAnswer);
      const missingBlank = blankIds.find((id) => !ansMap[id]?.trim());
      if (missingBlank) {
        ctx.addIssue({
          code: "custom",
          path: ["correctAnswer"],
          message: `Vui lòng nhập đáp án đúng cho ô trống {{${missingBlank}}}.`,
        });
      }
      return;
    }

    // 5. DRAG_AND_DROP
    if (data.type === QuestionType.DRAG_AND_DROP) {
      const blankIds = extractBlankIds(data.text);
      if (blankIds.length < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["text"],
          message:
            "Câu hỏi kéo thả cần ít nhất 1 vị trí ô trống dạng {{1}}, {{2}}...",
        });
        return;
      }
      const ids = data.options.map((opt) => opt.id.toLowerCase());
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Mã thẻ kéo thả bị trùng.",
        });
        return;
      }
      if (data.options.length < blankIds.length) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message:
            "Số thẻ kéo thả phải lớn hơn hoặc bằng số ô trống trong câu.",
        });
        return;
      }
      const optionIdSet = new Set(ids);
      const ansMap = parseBlankAnswerMap(data.correctAnswer);
      const usedIds = new Set<string>();
      for (const blankId of blankIds) {
        const chosen = ansMap[blankId]?.trim().toLowerCase();
        if (!chosen) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message: `Vui lòng chọn thẻ đúng cho ô trống {{${blankId}}}.`,
          });
          return;
        }
        if (!optionIdSet.has(chosen)) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message: `Đáp án của ô trống {{${blankId}}} không khớp với thẻ nào trong danh sách.`,
          });
          return;
        }
        if (usedIds.has(chosen)) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message:
              "Mỗi thẻ kéo thả chỉ được gán làm đáp án đúng cho một ô trống.",
          });
          return;
        }
        usedIds.add(chosen);
      }
      return;
    }
  });

export const updateQuestionSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Nội dung câu hỏi không được để trống")
      .optional(),
    imageUrl: imageUrlSchema,
    type: z.enum(QuestionType).optional(),
    options: z.array(questionOptionSchema).max(26).optional(),
    correctAnswer: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn đáp án đúng")
      .optional(),
    points: z
      .number()
      .min(0.05, "Điểm tối thiểu là 0.05 điểm")
      .max(10.0, "Điểm tối đa của một câu không được vượt quá 10.0 điểm")
      .optional(),
    explanation: z.string().trim().optional().nullable(),
    orderIndex: z.number().int().nonnegative().optional(),
  })
  .superRefine((data, ctx) => {
    // 1. SHORT_ANSWER
    if (data.type === QuestionType.SHORT_ANSWER) {
      if (data.correctAnswer !== undefined && !data.correctAnswer.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["correctAnswer"],
          message: "Vui lòng nhập đáp án đúng cho câu hỏi điền đáp án.",
        });
      }
      return;
    }

    // 4. FILL_IN_BLANK
    if (data.type === QuestionType.FILL_IN_BLANK) {
      if (data.text !== undefined) {
        const blankIds = extractBlankIds(data.text);
        if (blankIds.length < 1) {
          ctx.addIssue({
            code: "custom",
            path: ["text"],
            message:
              "Câu hỏi điền ô trống cần ít nhất 1 vị trí ô trống dạng {{1}}, {{2}}...",
          });
          return;
        }
        if (data.correctAnswer !== undefined) {
          const ansMap = parseBlankAnswerMap(data.correctAnswer);
          const missingBlank = blankIds.find((id) => !ansMap[id]?.trim());
          if (missingBlank) {
            ctx.addIssue({
              code: "custom",
              path: ["correctAnswer"],
              message: `Vui lòng nhập đáp án đúng cho ô trống {{${missingBlank}}}.`,
            });
          }
        }
      }
      return;
    }

    // 5. DRAG_AND_DROP
    if (data.type === QuestionType.DRAG_AND_DROP) {
      const blankIds =
        data.text !== undefined ? extractBlankIds(data.text) : undefined;
      if (blankIds !== undefined && blankIds.length < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["text"],
          message:
            "Câu hỏi kéo thả cần ít nhất 1 vị trí ô trống dạng {{1}}, {{2}}...",
        });
        return;
      }
      if (data.options !== undefined) {
        const ids = data.options.map((opt) => opt.id.toLowerCase());
        if (new Set(ids).size !== ids.length) {
          ctx.addIssue({
            code: "custom",
            path: ["options"],
            message: "Mã thẻ kéo thả bị trùng.",
          });
          return;
        }
        if (blankIds && data.options.length < blankIds.length) {
          ctx.addIssue({
            code: "custom",
            path: ["options"],
            message:
              "Số thẻ kéo thả phải lớn hơn hoặc bằng số ô trống trong câu.",
          });
          return;
        }
        if (data.correctAnswer !== undefined && blankIds) {
          const optionIdSet = new Set(ids);
          const ansMap = parseBlankAnswerMap(data.correctAnswer);
          const usedIds = new Set<string>();
          for (const blankId of blankIds) {
            const chosen = ansMap[blankId]?.trim().toLowerCase();
            if (!chosen) {
              ctx.addIssue({
                code: "custom",
                path: ["correctAnswer"],
                message: `Vui lòng chọn thẻ đúng cho ô trống {{${blankId}}}.`,
              });
              return;
            }
            if (!optionIdSet.has(chosen)) {
              ctx.addIssue({
                code: "custom",
                path: ["correctAnswer"],
                message: `Đáp án của ô trống {{${blankId}}} không khớp với thẻ nào trong danh sách.`,
              });
              return;
            }
            if (usedIds.has(chosen)) {
              ctx.addIssue({
                code: "custom",
                path: ["correctAnswer"],
                message:
                  "Mỗi thẻ kéo thả chỉ được gán làm đáp án đúng cho một ô trống.",
              });
              return;
            }
            usedIds.add(chosen);
          }
        }
      }
      return;
    }

    // 2. MULTIPLE_CHOICE
    if (
      data.type === QuestionType.MULTIPLE_CHOICE ||
      (!data.type &&
        data.options &&
        data.options.length >= 2 &&
        !data.correctAnswer?.trim().startsWith("{") &&
        !data.correctAnswer?.includes(":") &&
        data.correctAnswer !== "true" &&
        data.correctAnswer !== "false")
    ) {
      if (data.options !== undefined && data.options.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Câu hỏi trắc nghiệm cần có ít nhất 2 lựa chọn đáp án.",
        });
      }
      if (data.options && data.correctAnswer) {
        const match = data.options.some(
          (opt) =>
            opt.id.toLowerCase() === data.correctAnswer!.trim().toLowerCase(),
        );
        if (!match) {
          ctx.addIssue({
            code: "custom",
            path: ["correctAnswer"],
            message: "Đáp án đúng phải trùng khớp với một trong các lựa chọn.",
          });
        }
      }
      if (data.options) {
        const ids = data.options.map((option) => option.id);
        if (new Set(ids.map((id) => id.toLowerCase())).size !== ids.length) {
          ctx.addIssue({
            code: "custom",
            path: ["options"],
            message: "Mã lựa chọn bị trùng.",
          });
        }
      }
      return;
    }

    // 3. TRUE_FALSE
    if (data.type === QuestionType.TRUE_FALSE) {
      if (data.options) {
        const ids = data.options.map((opt) => opt.id.toLowerCase());
        if (new Set(ids).size !== ids.length) {
          ctx.addIssue({
            code: "custom",
            path: ["options"],
            message: "Mã lựa chọn bị trùng.",
          });
        }

        const isLegacyTF =
          ids.length === 2 && ids.includes("true") && ids.includes("false");
        const isMultiSubitems = ids.length >= 2 && ids.length <= 4;

        if (!isLegacyTF && !isMultiSubitems) {
          ctx.addIssue({
            code: "custom",
            path: ["options"],
            message:
              "Câu đúng/sai cần có 2 lựa chọn (Đúng/Sai) hoặc từ 2-4 mệnh đề (a, b, c, d).",
          });
          return;
        }

        if (data.correctAnswer) {
          if (isLegacyTF) {
            const lowerAns = data.correctAnswer.toLowerCase();
            if (
              lowerAns !== "true" &&
              lowerAns !== "false" &&
              lowerAns !== "đúng" &&
              lowerAns !== "sai"
            ) {
              ctx.addIssue({
                code: "custom",
                path: ["correctAnswer"],
                message:
                  "Đáp án đúng cho câu Đúng/Sai 2 lựa chọn phải là true hoặc false.",
              });
            }
          } else {
            const tfMap = parseTrueFalseMap(data.correctAnswer);
            const hasAllSubitems = ids.every((id) => tfMap[id] !== undefined);
            if (!hasAllSubitems) {
              ctx.addIssue({
                code: "custom",
                path: ["correctAnswer"],
                message:
                  "Đáp án đúng cho câu Đúng/Sai nhiều ý phải xác định Đúng hoặc Sai cho từng ý (a, b, c, d).",
              });
            }
          }
        }
      }
    }
  });

export type QuestionOption = z.infer<typeof questionOptionSchema>;
export type CreateQuestionInput = z.input<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.input<typeof updateQuestionSchema>;
