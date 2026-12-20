import * as XLSX from "xlsx";
import {
  ImportValidationError,
  readQuestionsFromText,
  validateQuestions,
} from "./questions";

const HEADERS = [
  ["câu hỏi", "question", "text"],
  ["loại câu", "type"],
  ["điểm", "điểm số", "point", "points", "score"],
  ["lựa chọn a", "a", "option a"],
  ["lựa chọn b", "b", "option b"],
  ["lựa chọn c", "c", "option c"],
  ["lựa chọn d", "d", "option d"],
  ["đáp án đúng", "đáp án", "answer", "correctanswer"],
  ["lời giải thích", "giải thích", "explanation"],
];

export function readQuestionsFromFile(buffer: Buffer, mimeType: string) {
  if (mimeType === "application/json") {
    return readQuestionsFromText(buffer.toString("utf8"));
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(
      mimeType === "text/csv" ? buffer.toString("utf8") : buffer,
      { type: mimeType === "text/csv" ? "string" : "buffer", raw: true },
    );
  } catch {
    throw new ImportValidationError(
      "Không đọc được tệp Excel/CSV. Vui lòng kiểm tra tệp theo mẫu.",
    );
  }
  const questions: unknown[] = [];
  for (const name of workbook.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets[name], {
      header: 1,
      raw: false,
      defval: "",
      blankrows: false,
    });
    if (!rows.length) continue;
    const header = rows[0].map((cell) =>
      String(cell)
        .trim()
        .toLowerCase()
        .replace(/^\uFEFF/, ""),
    );
    const columns = HEADERS.map((aliases) =>
      header.findIndex((cell) => aliases.includes(cell)),
    );
    // Question (index 0) and Answer (index 7) are required
    if (columns[0] < 0 || columns[7] < 0) {
      throw new ImportValidationError(
        `Trang ${name}: Thiếu cột Câu hỏi hoặc Đáp án đúng. Vui lòng dùng tệp mẫu.`,
      );
    }
    for (const row of rows.slice(1)) {
      if (row.every((cell) => !String(cell).trim())) continue;
      const get = (index: number) =>
        columns[index] < 0 ? "" : String(row[columns[index]] ?? "").trim();

      const rawType = get(1).toUpperCase() || "MULTIPLE_CHOICE";
      const answer = get(7);
      const points =
        columns[2] >= 0 && get(2) && !isNaN(parseFloat(get(2)))
          ? parseFloat(get(2))
          : 1.0;

      if (
        rawType === "SHORT_ANSWER" ||
        rawType === "DIEN_DAP_AN" ||
        rawType === "TRA_LOI_NGAN" ||
        rawType === "FILL_IN"
      ) {
        questions.push({
          text: get(0),
          type: "SHORT_ANSWER",
          options: [],
          correctAnswer: answer,
          points,
          explanation: get(8) || undefined,
        });
      } else if (
        rawType === "FILL_IN_BLANK" ||
        rawType === "DIEN_O_TRONG" ||
        rawType === "CLOZE" ||
        rawType === "INLINE_FILL"
      ) {
        questions.push({
          text: get(0),
          type: "FILL_IN_BLANK",
          options: [],
          correctAnswer: answer,
          points,
          explanation: get(8) || undefined,
        });
      } else if (
        rawType === "DRAG_AND_DROP" ||
        rawType === "KEO_THA" ||
        rawType === "DRAG_DROP"
      ) {
        const rawChips: string[] = [];
        for (const index of [3, 4, 5, 6]) {
          const cell = get(index);
          if (!cell) continue;
          if (cell.includes(";;")) {
            rawChips.push(
              ...cell
                .split(";;")
                .map((s) => s.trim())
                .filter(Boolean),
            );
          } else {
            rawChips.push(cell);
          }
        }
        const dragOptions = rawChips.map((text, idx) => ({
          id: String.fromCharCode(65 + idx),
          text,
        }));
        questions.push({
          text: get(0),
          type: "DRAG_AND_DROP",
          options: dragOptions,
          correctAnswer: answer,
          points,
          explanation: get(8) || undefined,
        });
      } else if (rawType === "TRUE_FALSE") {
        const subOptions = ["a", "b", "c", "d"].flatMap((id, index) =>
          get(index + 3) ? [{ id, text: get(index + 3) }] : [],
        );
        const lowerAns = answer.toLowerCase().trim();
        const isLegacyTF =
          subOptions.length <= 2 &&
          (subOptions.length === 0 ||
            ((subOptions[0]?.text.toLowerCase() === "đúng" ||
              subOptions[0]?.text.toLowerCase() === "true") &&
              (subOptions[1]?.text.toLowerCase() === "sai" ||
                subOptions[1]?.text.toLowerCase() === "false")) ||
            lowerAns === "true" ||
            lowerAns === "false" ||
            lowerAns === "đúng" ||
            lowerAns === "sai");

        if (!isLegacyTF && subOptions.length >= 2) {
          questions.push({
            text: get(0),
            type: "TRUE_FALSE",
            options: subOptions,
            correctAnswer: answer,
            points,
            explanation: get(8) || undefined,
          });
        } else {
          // Legacy 2-item True/False
          questions.push({
            text: get(0),
            type: "TRUE_FALSE",
            options: [
              { id: "true", text: "Đúng" },
              { id: "false", text: "Sai" },
            ],
            correctAnswer:
              { đúng: "true", sai: "false", a: "true", b: "false" }[lowerAns] ??
              (lowerAns.includes("f") || lowerAns.includes("sai")
                ? "false"
                : "true"),
            points,
            explanation: get(8) || undefined,
          });
        }
      } else {
        // MULTIPLE_CHOICE
        questions.push({
          text: get(0),
          type: "MULTIPLE_CHOICE",
          options: ["A", "B", "C", "D"].flatMap((id, index) =>
            get(index + 3) ? [{ id, text: get(index + 3) }] : [],
          ),
          correctAnswer: answer,
          points,
          explanation: get(8) || undefined,
        });
      }
    }
  }
  return validateQuestions(questions);
}

// Older Excel/CSV imports stored CSV text; read them without fetching originals.
export function readStoredQuestions(rawText: string) {
  const trimmed = rawText.trim().replace(/^\uFEFF/, "");
  return trimmed.startsWith("[") || trimmed.startsWith("{")
    ? readQuestionsFromText(trimmed)
    : readQuestionsFromFile(Buffer.from(trimmed, "utf8"), "text/csv");
}
