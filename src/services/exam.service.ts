import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@prisma/client";
import { NotFoundError, ForbiddenError, BadRequestError } from "@/lib/errors";
import {
  CreateExamInput,
  CreateExamPayload,
  UpdateExamInput,
  ReviewAttemptInput,
} from "@/lib/validations/exam";
import { QuizQuestionSafe } from "@/services/quiz.service";
import {
  applyPenaltyToScore,
  computeScaledScore,
  gradeQuestion,
  parseBlankAnswerMap,
} from "@/lib/quiz/scoring";

const CODE_CHARS = "23456789abcdefghjkmnpqrstuvwxyz";

function generateShareCode(): string {
  let code = "";
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) {
    code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return code;
}

export interface ExamDetailSafe {
  id: string;
  shareCode: string;
  title: string;
  description: string | null;
  questionCount: number;
  timeLimitMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode?: string;
  maxAttempts?: number | null;
  hasAccessCode?: boolean;
  showRanking?: boolean;
  allowRetake?: boolean;
  enableTabMonitoring?: boolean;
  maxTabSwitches?: number | null;
  isActive?: boolean;
  library: {
    id: string;
    name: string;
    topic: string | null;
    isPublic: boolean;
  };
  creator: {
    id: string;
    name: string | null;
    username: string | null;
  };
  questions: QuizQuestionSafe[];
}

export interface ExamRankingEntry {
  rank: number;
  attemptId: string;
  userId?: string | null;
  participantName: string;
  isGuest: boolean;
  score: number;
  originalScore?: number | null;
  penaltyPoints?: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: Date | null;
  tabSwitchCount?: number;
  reviewStatus?: string;
  reviewNote?: string | null;
}

export interface ExamRankingResult {
  exam: {
    id: string;
    shareCode: string;
    title: string;
    description: string | null;
    questionCount: number;
    timeLimitMinutes: number;
    showRanking?: boolean;
    isActive?: boolean;
    libraryName: string;
    creatorName: string;
    creatorId: string;
    enableTabMonitoring?: boolean;
    maxTabSwitches?: number | null;
  };
  stats: {
    totalAttempts: number;
    highestScore: number;
    averageScore: number;
    suspiciousCount?: number;
    invalidCount?: number;
  };
  rankings: ExamRankingEntry[];
  unrankedAttempts?: ExamRankingEntry[];
}

/**
 * Creates an Exam from a Library with configured question count, time limit, and shuffle options.
 */
export async function createExam(
  creatorId: string,
  input: CreateExamInput | CreateExamPayload,
) {
  const library = await prisma.library.findUnique({
    where: { id: input.libraryId },
    include: {
      questions: {
        select: { id: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!library) {
    throw new NotFoundError("Thư viện không tồn tại.");
  }

  if (library.userId !== creatorId) {
    throw new ForbiddenError(
      "Bạn không có quyền tạo bài kiểm tra từ thư viện này.",
    );
  }

  const allQuestionIds = library.questions.map((q) => q.id);
  if (allQuestionIds.length === 0) {
    throw new BadRequestError(
      "Thư viện này chưa có câu hỏi nào để tạo bài kiểm tra.",
    );
  }

  // Determine question count
  const requestedCount = Math.min(
    Math.max(1, input.questionCount),
    allQuestionIds.length,
  );

  let selectedQuestionIds: string[] = [];

  if (
    input.questionIds &&
    Array.isArray(input.questionIds) &&
    input.questionIds.length > 0
  ) {
    // Validate provided question IDs exist in this library
    const validSet = new Set(allQuestionIds);
    selectedQuestionIds = input.questionIds.filter((id) => validSet.has(id));
    if (selectedQuestionIds.length === 0) {
      throw new BadRequestError("Không có câu hỏi hợp lệ nào được chọn.");
    }
  } else {
    // If selecting all questions, preserve original library order
    if (requestedCount >= allQuestionIds.length) {
      selectedQuestionIds = [...allQuestionIds];
    } else {
      // Randomly sample requestedCount questions
      const shuffled = [...allQuestionIds].sort(() => 0.5 - Math.random());
      selectedQuestionIds = shuffled.slice(0, requestedCount);
    }
  }

  // Generate unique share code
  let shareCode = generateShareCode();
  let codeConflict = await prisma.exam.findUnique({ where: { shareCode } });
  while (codeConflict) {
    shareCode = generateShareCode();
    codeConflict = await prisma.exam.findUnique({ where: { shareCode } });
  }

  const exam = await prisma.exam.create({
    data: {
      libraryId: library.id,
      creatorId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      questionCount: selectedQuestionIds.length,
      questionIds: selectedQuestionIds,
      timeLimitMinutes: input.timeLimitMinutes ?? 15,
      shuffleQuestions: input.shuffleQuestions ?? true,
      shuffleOptions: input.shuffleOptions ?? false,
      showResultsMode: input.showResultsMode ?? "FULL",
      maxAttempts: input.maxAttempts ?? 0,
      accessCode: input.accessCode?.trim() || null,
      showRanking: input.showRanking ?? true,
      allowRetake: input.allowRetake ?? true,
      enableTabMonitoring: input.enableTabMonitoring ?? false,
      maxTabSwitches: input.maxTabSwitches ?? 0,
      shareCode,
      isActive: true,
    },
    include: {
      library: {
        select: { id: true, name: true, topic: true },
      },
    },
  });

  return exam;
}

/**
 * Retrieves exam info and safe questions for taking (accessible by guest even if library is private).
 */
export async function getExamForTaking(
  shareCode: string,
): Promise<ExamDetailSafe> {
  const exam = await prisma.exam.findUnique({
    where: { shareCode },
    include: {
      library: {
        select: { id: true, name: true, topic: true, isPublic: true },
      },
      creator: {
        select: { id: true, name: true, username: true },
      },
    },
  });

  if (!exam || !exam.isActive) {
    throw new NotFoundError(
      "Bài kiểm tra không tồn tại hoặc đã ngừng hoạt động.",
    );
  }

  // Load questions specified in questionIds
  const questionIds = Array.isArray(exam.questionIds)
    ? (exam.questionIds as string[])
    : [];

  const questions = await prisma.question.findMany({
    where: {
      id: { in: questionIds },
      libraryId: exam.libraryId,
    },
    orderBy: { orderIndex: "asc" },
  });

  if (questions.length === 0) {
    throw new NotFoundError("Không tìm thấy câu hỏi cho bài kiểm tra này.");
  }

  const safeQuestions: QuizQuestionSafe[] = questions.map((q) => ({
    id: q.id,
    text: q.text,
    imageUrl: q.imageUrl,
    type: q.type,
    options: q.options as Array<{ id: string; text: string }>,
    points: q.points,
    orderIndex: q.orderIndex,
  }));

  return {
    id: exam.id,
    shareCode: exam.shareCode,
    title: exam.title,
    description: exam.description,
    questionCount: exam.questionCount,
    timeLimitMinutes: exam.timeLimitMinutes,
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    showResultsMode: exam.showResultsMode,
    maxAttempts: exam.maxAttempts,
    hasAccessCode: Boolean(exam.accessCode),
    showRanking: exam.showRanking,
    allowRetake: exam.allowRetake,
    enableTabMonitoring: exam.enableTabMonitoring,
    maxTabSwitches: exam.maxTabSwitches,
    isActive: exam.isActive,
    library: exam.library,
    creator: exam.creator,
    questions: safeQuestions,
  };
}

/**
 * Gets exam details and all questions in its library for editing by creator.
 * Accepts either examId or shareCode.
 */
export async function getExamForEditing(idOrCode: string, userId: string) {
  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ id: idOrCode }, { shareCode: idOrCode }],
    },
    include: {
      library: {
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      _count: {
        select: { attempts: true },
      },
    },
  });

  if (!exam) {
    throw new NotFoundError("Bài kiểm tra không tồn tại.");
  }

  if (exam.creatorId !== userId) {
    throw new ForbiddenError("Bạn không có quyền chỉnh sửa bài kiểm tra này.");
  }

  return exam;
}

export async function getExamByIdForEditing(examId: string, userId: string) {
  return getExamForEditing(examId, userId);
}

/**
 * Updates an existing exam (settings and question pool).
 */
export async function updateExam(
  examId: string,
  userId: string,
  input: UpdateExamInput,
) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
  });

  if (!exam) {
    throw new NotFoundError("Bài kiểm tra không tồn tại.");
  }

  if (exam.creatorId !== userId) {
    throw new ForbiddenError("Bạn không có quyền chỉnh sửa bài kiểm tra này.");
  }

  let questionCount = exam.questionCount;
  let finalQuestionIds = exam.questionIds;

  if (input.questionIds && Array.isArray(input.questionIds)) {
    const validQuestions = await prisma.question.findMany({
      where: {
        id: { in: input.questionIds },
        libraryId: exam.libraryId,
      },
      select: { id: true },
      orderBy: { orderIndex: "asc" },
    });
    finalQuestionIds = validQuestions.map((q) => q.id);
    questionCount = validQuestions.length;
  }

  const updated = await prisma.exam.update({
    where: { id: examId },
    data: {
      title: input.title !== undefined ? input.title.trim() : undefined,
      description:
        input.description !== undefined
          ? input.description?.trim() || null
          : undefined,
      timeLimitMinutes: input.timeLimitMinutes,
      shuffleQuestions: input.shuffleQuestions,
      shuffleOptions: input.shuffleOptions,
      showResultsMode: input.showResultsMode,
      maxAttempts: input.maxAttempts,
      accessCode:
        input.accessCode !== undefined
          ? input.accessCode?.trim() || null
          : undefined,
      showRanking: input.showRanking,
      allowRetake: input.allowRetake,
      enableTabMonitoring: input.enableTabMonitoring,
      maxTabSwitches: input.maxTabSwitches,
      isActive: input.isActive,
      questionIds: finalQuestionIds ?? undefined,
      questionCount,
    },
    include: {
      library: {
        select: { id: true, name: true, topic: true },
      },
      _count: {
        select: { attempts: true },
      },
    },
  });

  return updated;
}

/**
 * Lists all exams created by a specific user across all libraries.
 */
export async function getExamsByUser(userId: string) {
  return prisma.exam.findMany({
    where: { creatorId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      library: {
        select: { id: true, name: true, topic: true },
      },
      _count: {
        select: { attempts: true },
      },
    },
  });
}

/**
 * Lists exams created from a specific library.
 */
export async function getExamsByLibraryId(libraryId: string, userId: string) {
  const library = await prisma.library.findUnique({
    where: { id: libraryId },
    select: { userId: true },
  });

  if (!library) {
    throw new NotFoundError("Thư viện không tồn tại.");
  }

  if (library.userId !== userId) {
    throw new ForbiddenError(
      "Bạn không có quyền truy cập bài kiểm tra của thư viện này.",
    );
  }

  const exams = await prisma.exam.findMany({
    where: { libraryId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { attempts: true },
      },
    },
  });

  return exams;
}

/**
 * Deletes an exam created by the user.
 */
export async function deleteExam(examId: string, userId: string) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: { creatorId: true },
  });

  if (!exam) {
    throw new NotFoundError("Bài kiểm tra không tồn tại.");
  }

  if (exam.creatorId !== userId) {
    throw new ForbiddenError("Bạn không có quyền xóa bài kiểm tra này.");
  }

  return prisma.exam.delete({
    where: { id: examId },
  });
}

/**
 * Submits an attempt for an exam. Works for guests as well as logged-in users.
 */
export async function submitExamAttempt(
  shareCode: string,
  userId: string | null | undefined,
  submissions: Array<{ questionId: string; selectedAnswer: string }>,
  startedAt?: Date,
  guestName?: string,
  accessCode?: string,
  tabSwitchCount?: number,
  tabSwitchLogs?: Array<{
    at: string;
    durationSeconds: number;
    reason?: string;
  }>,
) {
  const exam = await prisma.exam.findUnique({
    where: { shareCode },
    include: {
      library: true,
    },
  });

  if (!exam || !exam.isActive) {
    throw new NotFoundError(
      "Bài kiểm tra không tồn tại hoặc đã ngừng hoạt động.",
    );
  }

  if (exam.accessCode && exam.accessCode.trim()) {
    if (
      !accessCode ||
      accessCode.trim().toLowerCase() !== exam.accessCode.trim().toLowerCase()
    ) {
      throw new BadRequestError("Mật mã truy cập bài thi không chính xác.");
    }
  }

  if (userId && exam.allowRetake === false) {
    const priorAttemptsCount = await prisma.attempt.count({
      where: {
        examId: exam.id,
        userId,
      },
    });
    if (priorAttemptsCount >= 1) {
      throw new BadRequestError(
        "Người tạo đề đã tắt quyền làm lại cho bài kiểm tra này.",
      );
    }
  }

  if (userId && exam.maxAttempts && exam.maxAttempts > 0) {
    const priorAttemptsCount = await prisma.attempt.count({
      where: {
        examId: exam.id,
        userId,
      },
    });
    if (priorAttemptsCount >= exam.maxAttempts) {
      throw new BadRequestError(
        `Bạn đã sử dụng hết số lượt làm bài cho phép (${exam.maxAttempts} lượt) của bài kiểm tra này.`,
      );
    }
  }

  const questionIds = Array.isArray(exam.questionIds)
    ? (exam.questionIds as string[])
    : [];

  const questions = await prisma.question.findMany({
    where: {
      id: { in: questionIds },
      libraryId: exam.libraryId,
    },
  });

  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    throw new BadRequestError("Bài kiểm tra này không có câu hỏi hợp lệ.");
  }

  const now = new Date();
  if (startedAt && (!Number.isFinite(startedAt.getTime()) || startedAt > now)) {
    throw new BadRequestError("Thời gian bắt đầu không hợp lệ.");
  }

  const submissionMap = new Map<string, string>();
  for (const s of submissions) {
    const question = questions.find((q) => q.id === s.questionId);
    if (!question || submissionMap.has(s.questionId)) {
      throw new BadRequestError(
        "Bài nộp chứa câu hỏi không hợp lệ hoặc bị trùng.",
      );
    }
    const options = question.options as Array<{ id: string }>;
    if (question.type === "DRAG_AND_DROP" && Array.isArray(options)) {
      const optionIds = new Set(options.map((option) => option.id));
      const answerMap = parseBlankAnswerMap(s.selectedAnswer);
      const invalidChip = Object.values(answerMap).some(
        (val) => val && !optionIds.has(val),
      );
      if (invalidChip) {
        throw new BadRequestError("Đáp án kéo thả không hợp lệ.");
      }
    } else if (
      question.type !== "SHORT_ANSWER" &&
      question.type !== "TRUE_FALSE" &&
      question.type !== "FILL_IN_BLANK" &&
      Array.isArray(options) &&
      options.length > 0 &&
      !options.some((option) => option.id === s.selectedAnswer)
    ) {
      throw new BadRequestError("Đáp án đã chọn không thuộc câu hỏi.");
    }
    submissionMap.set(s.questionId, s.selectedAnswer);
  }

  let correctCount = 0;
  let totalEarnedPoints = 0;
  let totalMaxPoints = 0;
  const answerRecords: Array<{
    questionId: string;
    selectedAnswer: string;
    isCorrect: boolean;
    earnedPoints: number;
  }> = [];

  for (const q of questions) {
    const userSelected = submissionMap.get(q.id) || "";
    const qPoints = q.points ?? 1.0;
    totalMaxPoints += qPoints;
    const optionsCount = Array.isArray(q.options) ? q.options.length : 0;

    const grade = gradeQuestion(
      q.type,
      q.correctAnswer,
      userSelected,
      qPoints,
      optionsCount,
    );
    totalEarnedPoints += grade.earnedPoints;

    if (grade.isCorrect) {
      correctCount++;
    }

    answerRecords.push({
      questionId: q.id,
      selectedAnswer: userSelected,
      isCorrect: grade.isCorrect,
      earnedPoints: grade.earnedPoints,
    });
  }

  const score = computeScaledScore(totalEarnedPoints, totalMaxPoints);
  const completedAt = new Date();

  const attempt = await prisma.$transaction(
    async (tx) => {
      const switchCount = tabSwitchCount ?? 0;
      const initialReviewStatus =
        exam.enableTabMonitoring && switchCount > 0 ? "SUSPICIOUS" : "VALID";

      const createdAttempt = await tx.attempt.create({
        data: {
          userId: userId || null,
          guestName: !userId ? guestName?.trim() || "Thí sinh tự do" : null,
          libraryId: exam.libraryId,
          examId: exam.id,
          score,
          originalScore: score,
          totalQuestions,
          correctCount,
          startedAt: startedAt || new Date(),
          completedAt,
          tabSwitchCount: switchCount,
          tabSwitchLogs: tabSwitchLogs
            ? (tabSwitchLogs as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          reviewStatus: initialReviewStatus,
        },
      });

      if (answerRecords.length > 0) {
        if (typeof tx.attemptAnswer.createMany === "function") {
          await tx.attemptAnswer.createMany({
            data: answerRecords.map((record) => ({
              attemptId: createdAttempt.id,
              questionId: record.questionId,
              selectedAnswer: record.selectedAnswer,
              isCorrect: record.isCorrect,
              earnedPoints: record.earnedPoints,
            })),
          });
        } else {
          for (const record of answerRecords) {
            await tx.attemptAnswer.create({
              data: {
                attemptId: createdAttempt.id,
                questionId: record.questionId,
                selectedAnswer: record.selectedAnswer,
                isCorrect: record.isCorrect,
                earnedPoints: record.earnedPoints,
              },
            });
          }
        }
      }

      return createdAttempt;
    },
    { timeout: 15000, maxWait: 5000 },
  );

  return {
    attemptId: attempt.id,
    examId: exam.id,
    shareCode: exam.shareCode,
    score,
    totalQuestions,
    correctCount,
    completedAt,
    guestName: attempt.guestName,
  };
}

/**
 * Retrieves the ranking/leaderboard for an exam.
 */
export async function getExamRanking(
  shareCode: string,
): Promise<ExamRankingResult> {
  const exam = await prisma.exam.findUnique({
    where: { shareCode },
    include: {
      library: {
        select: { name: true },
      },
      creator: {
        select: { name: true, username: true },
      },
      attempts: {
        where: { completedAt: { not: null } },
        include: {
          user: {
            select: { name: true, username: true },
          },
        },
        orderBy: [{ score: "desc" }, { completedAt: "asc" }],
      },
    },
  });

  if (!exam) {
    throw new NotFoundError("Bài kiểm tra không tồn tại.");
  }

  const attempts = exam.attempts;

  // Separate valid/penalized attempts from disqualified/invalid attempts
  // (INVALID attempts are excluded from public leaderboard per exam rules)
  const rankedAttempts = attempts.filter(
    (att) => att.reviewStatus !== "INVALID",
  );
  const invalidAttempts = attempts.filter(
    (att) => att.reviewStatus === "INVALID",
  );

  let totalScoreSum = 0;
  let highestScore = 0;
  let suspiciousCount = 0;

  attempts.forEach((att) => {
    if (
      att.reviewStatus === "SUSPICIOUS" ||
      (att.tabSwitchCount > 0 &&
        att.reviewStatus !== "INVALID" &&
        att.reviewStatus !== "PENALIZED")
    ) {
      suspiciousCount++;
    }
  });

  const rawRankings = rankedAttempts.map((att) => {
    totalScoreSum += att.score;
    if (att.score > highestScore) highestScore = att.score;

    const durationSeconds = att.completedAt
      ? Math.max(
          0,
          Math.round(
            (att.completedAt.getTime() - att.startedAt.getTime()) / 1000,
          ),
        )
      : 0;

    const participantName =
      att.user?.username || att.user?.name || att.guestName || "Thí sinh tự do";

    return {
      attemptId: att.id,
      userId: att.userId,
      participantName,
      isGuest: !att.userId,
      score: att.score,
      originalScore: att.originalScore,
      penaltyPoints: att.penaltyPoints,
      correctCount: att.correctCount,
      totalQuestions: att.totalQuestions,
      durationSeconds,
      completedAt: att.completedAt,
      tabSwitchCount: att.tabSwitchCount,
      reviewStatus: att.reviewStatus,
      reviewNote: att.reviewNote,
    };
  });

  // Sort by Score DESC, then DurationSeconds ASC, then CompletedAt ASC
  rawRankings.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.durationSeconds !== b.durationSeconds)
      return a.durationSeconds - b.durationSeconds;
    const aTime = a.completedAt ? a.completedAt.getTime() : 0;
    const bTime = b.completedAt ? b.completedAt.getTime() : 0;
    return aTime - bTime;
  });

  const rankings: ExamRankingEntry[] = rawRankings.map((entry, index) => ({
    rank: index + 1,
    ...entry,
  }));

  const unrankedAttempts: ExamRankingEntry[] = invalidAttempts.map((att) => {
    const durationSeconds = att.completedAt
      ? Math.max(
          0,
          Math.round(
            (att.completedAt.getTime() - att.startedAt.getTime()) / 1000,
          ),
        )
      : 0;
    const participantName =
      att.user?.username || att.user?.name || att.guestName || "Thí sinh tự do";
    return {
      rank: 0,
      attemptId: att.id,
      userId: att.userId,
      participantName,
      isGuest: !att.userId,
      score: att.score,
      originalScore: att.originalScore,
      penaltyPoints: att.penaltyPoints,
      correctCount: att.correctCount,
      totalQuestions: att.totalQuestions,
      durationSeconds,
      completedAt: att.completedAt,
      tabSwitchCount: att.tabSwitchCount,
      reviewStatus: att.reviewStatus,
      reviewNote: att.reviewNote,
    };
  });

  const totalAttempts = rankedAttempts.length;
  const averageScore =
    totalAttempts > 0
      ? Math.round((totalScoreSum / totalAttempts) * 10) / 10
      : 0;

  return {
    exam: {
      id: exam.id,
      shareCode: exam.shareCode,
      title: exam.title,
      description: exam.description,
      questionCount: exam.questionCount,
      timeLimitMinutes: exam.timeLimitMinutes,
      showRanking: exam.showRanking,
      isActive: exam.isActive,
      libraryName: exam.library.name,
      creatorName: exam.creator.username || exam.creator.name || "Giáo viên",
      creatorId: exam.creatorId,
      enableTabMonitoring: exam.enableTabMonitoring,
      maxTabSwitches: exam.maxTabSwitches,
    },
    stats: {
      totalAttempts,
      highestScore,
      averageScore,
      suspiciousCount,
      invalidCount: invalidAttempts.length,
    },
    rankings,
    unrankedAttempts,
  };
}

/**
 * Reviews an attempt by teacher/creator: mark valid, penalize points, or mark invalid.
 */
export async function reviewExamAttempt(
  attemptId: string,
  teacherUserId: string,
  input: ReviewAttemptInput,
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
      library: true,
    },
  });

  if (!attempt) {
    throw new NotFoundError("Không tìm thấy bài làm.");
  }

  const isCreator =
    attempt.exam?.creatorId === teacherUserId ||
    attempt.library?.userId === teacherUserId;

  if (!isCreator) {
    const user = await prisma.user.findUnique({
      where: { id: teacherUserId },
      select: { role: true },
    });
    if (user?.role !== "ADMIN") {
      throw new ForbiddenError("Bạn không có quyền xét duyệt bài làm này.");
    }
  }

  const originalScore = attempt.originalScore ?? attempt.score;
  const penaltyPoints =
    input.reviewStatus === "PENALIZED"
      ? Math.max(0, input.penaltyPoints || 0)
      : 0;
  const finalScore = applyPenaltyToScore(
    originalScore,
    input.reviewStatus,
    penaltyPoints,
  );

  const updated = await prisma.attempt.update({
    where: { id: attemptId },
    data: {
      score: finalScore,
      originalScore,
      penaltyPoints,
      reviewStatus: input.reviewStatus,
      reviewNote:
        input.reviewNote !== undefined
          ? input.reviewNote?.trim() || null
          : undefined,
      reviewedAt: new Date(),
      reviewedBy: teacherUserId,
    },
  });

  return updated;
}
