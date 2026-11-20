import * as XLSX from "xlsx";
import {
  ImportValidationError,
  readQuestionsFromText,
  validateQuestions,
} from "./questions";

const HEADERS = [
  ["câu hỏi", "question", "text"],
  ["loại câu", "type"],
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
    if (columns[0] < 0 || columns[6] < 0) {
      throw new ImportValidationError(
        `Trang ${name}: Thiếu cột Câu hỏi hoặc Đáp án đúng. Vui lòng dùng tệp mẫu.`,
      );
    }
    for (const row of rows.slice(1)) {
      if (row.every((cell) => !String(cell).trim())) continue;
      const get = (index: number) =>
        columns[index] < 0 ? "" : String(row[columns[index]] ?? "").trim();
      const type = get(1) || "MULTIPLE_CHOICE";
      const answer = get(6);
      questions.push({
        text: get(0),
        type,
        options: ["A", "B", "C", "D"].flatMap((id, index) =>
          get(index + 2) ? [{ id, text: get(index + 2) }] : [],
        ),
        correctAnswer:
          type === "TRUE_FALSE"
            ? ({ đúng: "true", sai: "false", a: "true", b: "false" }[
                answer.toLowerCase()
              ] ?? answer.toLowerCase())
            : answer,
        explanation: get(7) || undefined,
      });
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
