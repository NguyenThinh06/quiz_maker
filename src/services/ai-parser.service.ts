import { BadRequestError } from "@/lib/errors";
import {
  MAX_IMPORT_TEXT_LENGTH,
  ParsedQuestion,
  validateQuestions,
} from "@/lib/import/questions";

const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
];

const QUIZ_EXTRACTION_PROMPT = `Bạn là chuyên gia số hóa đề thi Việt Nam và chuẩn hóa công thức Toán/Lý/Hóa.
Hãy trích xuất TOÀN BỘ câu hỏi từ nội dung tài liệu được cung cấp sang cấu trúc JSON chuẩn.

Quy tắc bắt buộc:
1. Sửa các lỗi nhận dạng chữ (OCR) rõ ràng về dấu thanh tiếng Việt, khoảng trắng hoặc ngắt dòng bị gãy giữa câu/phương án, nhưng tuyệt đối KHÔNG bịa thêm câu hỏi không có trong tài liệu.
2. Công thức Toán, Vật lý, Hóa học (phân số, căn bậc hai, tích phân, mũ, chỉ số dưới, ký hiệu Hy Lạp) phải viết theo chuẩn LaTeX/KaTeX bọc trong $...$ (nội dòng) hoặc $$...$$ (công thức riêng dòng).
3. Phân loại đúng 5 dạng câu hỏi:
   - "MULTIPLE_CHOICE": Trắc nghiệm nhiều lựa chọn (A, B, C, D...). Đặt id phương án là "A", "B", "C", "D"... và correctAnswer là id của phương án đúng (ví dụ "A"). Bỏ tiền tố "A.", "B." khỏi trường text của phương án.
   - "TRUE_FALSE":
     * Dạng 4 ý Đúng/Sai (THPT 2025): options gồm các mục id "a", "b", "c", "d" (bỏ tiền tố "a)", "b)" khỏi text) và correctAnswer là chuỗi JSON dạng '{"a":true,"b":false,"c":true,"d":false}'.
     * Dạng 1 mệnh đề Đúng/Sai đơn giản: options là [{"id":"true","text":"Đúng"},{"id":"false","text":"Sai"}], correctAnswer là "true" hoặc "false".
   - "SHORT_ANSWER": Câu trả lời ngắn (1 ô đáp án riêng dưới câu hỏi, không có lựa chọn A/B/C/D): đặt options là [] và correctAnswer là đáp án ngắn gọn.
   - "FILL_IN_BLANK": Câu điền vào ô trống trực tiếp trong câu (thường gặp trong đề TSA): thay các vị trí ô trống trong text bằng {{1}}, {{2}}, {{3}}... (đặt bên ngoài $...$ của LaTeX). Đặt options là [] và correctAnswer là chuỗi JSON dạng '{"1":"đáp án 1","2":"đáp án 2"}' (một ô có thể có nhiều đáp án tương đương ngăn cách bằng dấu |).
   - "DRAG_AND_DROP": Câu kéo thả từ/số/biểu thức vào ô trống (thường gặp trong đề TSA): thay các vị trí ô trống trong text bằng {{1}}, {{2}}... (ngoài $...$). Đặt options gồm toàn bộ các thẻ cho trước (bao gồm cả thẻ nhiễu) với id "1", "2", "3"...; correctAnswer là chuỗi JSON ánh xạ số ô trống sang id thẻ đúng dạng '{"1":"1","2":"3"}'.
4. Nếu tài liệu có bảng đáp án hoặc lời giải ở cuối đề, hãy đối chiếu chính xác vào từng câu. Nếu đề không kèm đáp án, hãy tự giải để chọn correctAnswer hợp lý nhất và thêm ghi chú "(AI gợi ý đáp án - vui lòng kiểm tra lại)" vào explanation.
5. Nếu câu hỏi không có điểm riêng, đặt points = 1.`;

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    topic: {
      type: "STRING",
      description: "Chủ đề hoặc môn học ngắn gọn của đề thi",
    },
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          type: {
            type: "STRING",
            enum: [
              "MULTIPLE_CHOICE",
              "TRUE_FALSE",
              "SHORT_ANSWER",
              "FILL_IN_BLANK",
              "DRAG_AND_DROP",
            ],
          },
          text: {
            type: "STRING",
            description: "Nội dung câu hỏi (bỏ tiền tố 'Câu 1:', 'Bài 1:')",
          },
          options: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                id: { type: "STRING" },
                text: { type: "STRING" },
              },
              required: ["id", "text"],
            },
          },
          correctAnswer: {
            type: "STRING",
            description:
              "Đáp án đúng khớp với định dạng của loại câu hỏi tương ứng",
          },
          points: { type: "NUMBER" },
          explanation: { type: "STRING" },
        },
        required: ["type", "text", "options", "correctAnswer"],
      },
    },
  },
  required: ["questions"],
} as const;

export interface AiParsedQuizResult {
  topic?: string;
  questions: ParsedQuestion[];
}

function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new BadRequestError(
      "Chưa cấu hình GEMINI_API_KEY trên hệ thống. Vui lòng kiểm tra biến môi trường.",
    );
  }
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  return { apiKey, model };
}

function extractGeminiCandidateText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    throw new BadRequestError("Phản hồi từ Gemini API không hợp lệ.");
  }
  const data = payload as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
    error?: { message?: string };
  };

  if (data.error?.message) {
    throw new BadRequestError(`Gemini API lỗi: ${data.error.message}`);
  }

  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new BadRequestError(
      "Gemini không trích xuất được nội dung từ tài liệu này.",
    );
  }
  return text;
}

function sanitizeAiQuestionItems(rawQuestions: unknown[]): unknown[] {
  return rawQuestions.map((item) => {
    if (!item || typeof item !== "object") return item;
    const obj = { ...(item as Record<string, unknown>) };

    // Clean leading "Câu N:" / "Bài N:" if the model still left it inside text
    if (typeof obj.text === "string") {
      obj.text = obj.text
        .replace(/^(?:Câu|Bài|Question)\s*\d+\s*[:.]\s*/i, "")
        .trim();
    }

    const type = String(obj.type ?? "MULTIPLE_CHOICE").toUpperCase();
    obj.type = type;
    if (type === "TRUE_FALSE" && Array.isArray(obj.options)) {
      // Ensure sub-item IDs are lowercase a, b, c, d when using multi-item THPT format
      const cleaned = obj.options.map((opt, idx) => {
        if (!opt || typeof opt !== "object") return opt;
        const optObj = { ...(opt as Record<string, unknown>) };
        const rawId = String(optObj.id ?? "")
          .trim()
          .toLowerCase();
        if (["a", "b", "c", "d"].includes(rawId)) {
          optObj.id = rawId;
        } else if (rawId !== "true" && rawId !== "false" && idx < 4) {
          optObj.id = ["a", "b", "c", "d"][idx];
        }
        return optObj;
      });
      obj.options = cleaned;
    }

    if (type === "FILL_IN_BLANK") {
      obj.options = [];
    }

    if (type === "DRAG_AND_DROP" && Array.isArray(obj.options)) {
      obj.options = obj.options.map((opt, idx) => {
        if (!opt || typeof opt !== "object") {
          return { id: String(idx + 1), text: String(opt ?? "").trim() };
        }
        const optObj = { ...(opt as Record<string, unknown>) };
        const rawId = String(optObj.id ?? "").trim();
        if (!rawId) {
          optObj.id = String(idx + 1);
        }
        return optObj;
      });
    }

    if (type === "MULTIPLE_CHOICE" && Array.isArray(obj.options)) {
      obj.options = obj.options.map((opt, idx) => {
        if (!opt || typeof opt !== "object") return opt;
        const optObj = { ...(opt as Record<string, unknown>) };
        const rawId = String(optObj.id ?? "").trim();
        if (!rawId) {
          optObj.id = String.fromCharCode(65 + idx);
        }
        if (typeof optObj.text === "string") {
          optObj.text = optObj.text
            .replace(/^(?:[A-Za-z][.):]|\([A-Za-z]\))\s+/, "")
            .trim();
        }
        return optObj;
      });
    }

    if (!obj.points || typeof obj.points !== "number" || obj.points <= 0) {
      obj.points = 1.0;
    }

    return obj;
  });
}

async function callGeminiGenerateContent(
  contents: unknown[],
  generationConfig: Record<string, unknown>,
): Promise<string> {
  const { apiKey, model } = getGeminiConfig();
  const modelChain = process.env.GEMINI_MODEL?.trim()
    ? [model]
    : [model, ...FALLBACK_GEMINI_MODELS.filter((m) => m !== model)];

  let lastErrorMessage = "Không thể kết nối tới Google Gemini API.";

  for (const candidateModel of modelChain) {
    const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(candidateModel)}:generateContent`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents,
          generationConfig,
        }),
        signal: AbortSignal.timeout(45_000),
      });
    } catch (error) {
      console.error("[Gemini API Network Error]", candidateModel, error);
      lastErrorMessage =
        "Không thể kết nối tới Google Gemini API. Vui lòng thử lại sau.";
      continue;
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      lastErrorMessage = `Gemini API trả về dữ liệu không hợp lệ (HTTP ${response.status}).`;
      if (response.status >= 500 || response.status === 429) continue;
      throw new BadRequestError(lastErrorMessage);
    }

    if (!response.ok) {
      const errMsg =
        body &&
        typeof body === "object" &&
        "error" in body &&
        body.error &&
        typeof body.error === "object" &&
        "message" in body.error
          ? String((body.error as { message: unknown }).message)
          : `HTTP ${response.status}`;
      console.warn(
        "[Gemini API Error]",
        candidateModel,
        response.status,
        errMsg,
      );
      lastErrorMessage = `Lỗi từ Google Gemini API: ${errMsg}`;
      if (
        response.status === 404 ||
        response.status === 429 ||
        response.status >= 500
      ) {
        continue;
      }
      throw new BadRequestError(lastErrorMessage);
    }

    return extractGeminiCandidateText(body);
  }

  throw new BadRequestError(lastErrorMessage);
}

function parseAiStructuredJson(rawJsonText: string): AiParsedQuizResult {
  const cleaned = rawJsonText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new BadRequestError(
      "AI trả về định dạng JSON chưa hợp lệ. Vui lòng thử phân tích lại.",
    );
  }

  const rawQuestions = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        "questions" in parsed &&
        Array.isArray((parsed as { questions: unknown }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : null;

  if (!rawQuestions || rawQuestions.length === 0) {
    throw new BadRequestError(
      "AI không tìm thấy câu hỏi nào hợp lệ trong nội dung tài liệu.",
    );
  }

  const questions = validateQuestions(sanitizeAiQuestionItems(rawQuestions));
  const topic =
    parsed &&
    typeof parsed === "object" &&
    "topic" in parsed &&
    typeof (parsed as { topic: unknown }).topic === "string"
      ? (parsed as { topic: string }).topic.trim() || undefined
      : undefined;

  return { topic, questions };
}

/**
 * Parses raw Vietnamese OCR text into validated Quiz Maker questions via Google Gemini.
 */
export async function parseQuestionsWithGemini(
  rawText: string,
): Promise<AiParsedQuizResult> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new BadRequestError("Nội dung văn bản trống, không thể phân tích.");
  }
  if (new TextEncoder().encode(trimmed).byteLength > MAX_IMPORT_TEXT_LENGTH) {
    throw new BadRequestError("Văn bản quá lớn để phân tích.");
  }

  const jsonText = await callGeminiGenerateContent(
    [
      {
        role: "user",
        parts: [
          {
            text: `${QUIZ_EXTRACTION_PROMPT}\n\n--- NỘI DUNG VĂN BẢN OCR ---\n${trimmed}`,
          },
        ],
      },
    ],
    {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  );

  return parseAiStructuredJson(jsonText);
}

/**
 * Hybrid Multimodal fallback: extracts raw text directly from an image or PDF via Gemini
 * when the external DeepDoc + VietOCR worker is unavailable.
 */
export async function extractRawTextWithGeminiMedia(
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestError("Tệp tài liệu trống.");
  }

  const text = await callGeminiGenerateContent(
    [
      {
        role: "user",
        parts: [
          {
            text: "Hãy chép lại chính xác toàn bộ nội dung văn bản tiếng Việt và công thức (bọc trong LaTeX $...$) có trong tài liệu này theo đúng thứ tự đọc tự nhiên (nếu có 2 cột thì đọc hết cột trái rồi sang cột phải). Chỉ trả về văn bản thuần, không thêm bình luận.",
          },
          {
            inlineData: {
              mimeType,
              data: buffer.toString("base64"),
            },
          },
        ],
      },
    ],
    { temperature: 0.0 },
  );

  return text;
}

/**
 * Direct multimodal extraction of structured questions from an image/PDF via Gemini.
 */
export async function parseQuestionsWithGeminiFromMedia(
  buffer: Buffer,
  mimeType: string,
): Promise<AiParsedQuizResult> {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestError("Tệp tài liệu trống.");
  }

  const jsonText = await callGeminiGenerateContent(
    [
      {
        role: "user",
        parts: [
          { text: QUIZ_EXTRACTION_PROMPT },
          {
            inlineData: {
              mimeType,
              data: buffer.toString("base64"),
            },
          },
        ],
      },
    ],
    {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  );

  return parseAiStructuredJson(jsonText);
}
