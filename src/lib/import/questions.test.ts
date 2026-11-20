import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { readQuestionsFromFile, readStoredQuestions } from "./files";
import {
  readQuestionsFromText,
  parseQuestionsFromText,
  MAX_IMPORT_QUESTIONS,
} from "./questions";

const question = { text: "2 + 2?", options: ["3", "4"], correctAnswer: "B" };
const rows = [
  [
    "Câu hỏi",
    "Loại câu",
    "Lựa chọn A",
    "Lựa chọn B",
    "Lựa chọn C",
    "Lựa chọn D",
    "Đáp án đúng",
    "Lời giải thích",
  ],
  [
    "Câu hỏi, có dấu phẩy\nvà xuống dòng",
    "MULTIPLE_CHOICE",
    "3",
    "4",
    "",
    "",
    "B",
    'Dấu "nháy"',
  ],
  ["Trái Đất phẳng?", "TRUE_FALSE", "Đúng", "Sai", "", "", "false", ""],
];

describe("structured question import", () => {
  it("accepts JSON arrays and question envelopes, normalizes string options", () => {
    const result = readQuestionsFromText(JSON.stringify([question]));
    expect(result[0].options[1]).toEqual({ id: "B", text: "4" });
    expect(
      readQuestionsFromText(JSON.stringify({ questions: [question] })),
    ).toEqual(result);
  });

  it("preserves false answers instead of uppercasing them or defaulting to true", () => {
    expect(
      readQuestionsFromText(
        JSON.stringify([
          { text: "Đúng?", type: "TRUE_FALSE", correctAnswer: false },
        ]),
      )[0].correctAnswer,
    ).toBe("false");
  });

  it.each(["", "[]", "{}", "[null]", "invalid", '[{"text":"missing answer"}]'])(
    "rejects malformed/empty input without fabricating questions: %s",
    (input) => {
      expect(() => readQuestionsFromText(input)).toThrow();
      expect(parseQuestionsFromText(input)).toEqual([]);
    },
  );

  it("rejects missing answers, unknown options, duplicate IDs and excessive counts", () => {
    for (const invalid of [
      { ...question, correctAnswer: undefined },
      { ...question, correctAnswer: "D" },
      {
        ...question,
        options: [
          { id: "B", text: "one" },
          { id: "B", text: "two" },
        ],
      },
    ]) {
      expect(() => readQuestionsFromText(JSON.stringify([invalid]))).toThrow();
    }
    expect(() =>
      readQuestionsFromText(
        JSON.stringify(
          Array.from({ length: MAX_IMPORT_QUESTIONS + 1 }, () => question),
        ),
      ),
    ).toThrow(/2000/);
  });

  it.each(["xlsx", "xls", "csv"] as const)(
    "reads %s files, including quoted newlines and false answers",
    (bookType) => {
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.aoa_to_sheet(rows),
        "Questions",
      );
      const buffer = XLSX.write(book, { type: "buffer", bookType });
      const result = readQuestionsFromFile(
        buffer,
        bookType === "csv" ? "text/csv" : "application/vnd.ms-excel",
      );
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe(rows[1][0]);
      expect(result[0].explanation).toBe(rows[1][7]);
      expect(result[1].correctAnswer).toBe("false");
    },
  );

  it("combines workbook sheets and preserves original sheet/row order", () => {
    const book = XLSX.utils.book_new();
    for (const name of ["First", "Second"])
      XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
    expect(
      readQuestionsFromFile(
        XLSX.write(book, { type: "buffer", bookType: "xlsx" }),
        "application/vnd.ms-excel",
      ),
    ).toHaveLength(4);
  });

  it("reads legacy CSV stored in PostgreSQL without object storage", () => {
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(rows));
    expect(readStoredQuestions(csv)).toHaveLength(2);
    expect(() => readStoredQuestions("unstructured image text")).toThrow();
  });

  it("rejects spreadsheets without required headers or question rows", () => {
    expect(() =>
      readQuestionsFromFile(Buffer.from("some,unrelated\n1,2"), "text/csv"),
    ).toThrow(/cột/);
    expect(() =>
      readQuestionsFromFile(Buffer.from(rows[0].join(",")), "text/csv"),
    ).toThrow();
  });
});
