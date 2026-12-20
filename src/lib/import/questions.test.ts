import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { readQuestionsFromFile, readStoredQuestions } from "./files";
import {
  readQuestionsFromText,
  parseQuestionsFromText,
  MAX_IMPORT_QUESTIONS,
  MAX_IMPORT_TEXT_LENGTH,
  serializeQuestions,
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
  it("preserves custom option IDs and maps case variations to the actual ID", () => {
    const item = {
      ...question,
      options: [
        { id: "choice-one", text: "One" },
        { id: "choice-two", text: "Two" },
      ],
      correctAnswer: "CHOICE-TWO",
    };
    expect(readQuestionsFromText(JSON.stringify([item]))[0].correctAnswer).toBe(
      "choice-two",
    );
    expect(
      readQuestionsFromText(
        JSON.stringify([{ ...question, correctAnswer: "b" }]),
      )[0].correctAnswer,
    ).toBe("B");
  });

  it("normalizes math OCR glitches in imported question text and options", () => {
    const mathItem = {
      text: "Diện tích $S = \\pl \\int_{a}^{b} f(x)dx$",
      options: [
        { id: "A", text: "$S = \\pl \\int_{a}^{b} f(x)dx$" },
        { id: "B", text: "$S = \\int_{a}^{b} |f(x)|dx$" },
      ],
      correctAnswer: "B",
      explanation: "Giải thích: $S = \\int_{a}^{b} |f(x)|dx",
    };
    const parsed = readQuestionsFromText(JSON.stringify([mathItem]))[0];
    expect(parsed.text).toBe("Diện tích $S = \\pi \\int_{a}^{b} f(x)dx$");
    expect(parsed.options[0]).toEqual({
      id: "A",
      text: "$S = \\pi \\int_{a}^{b} f(x)dx$",
    });
    // Auto balanced dollar in explanation
    expect(parsed.explanation).toBe("Giải thích: $S = \\int_{a}^{b} |f(x)|dx$");
  });
  it("checks normalized output and multibyte input size before persisting", () => {
    const oversized = {
      ...question,
      text: "é".repeat(MAX_IMPORT_TEXT_LENGTH / 2),
    };
    expect(() => readQuestionsFromText(JSON.stringify([oversized]))).toThrow(
      /10MB/,
    );
    const valid = readQuestionsFromText(JSON.stringify([question]))[0];
    expect(() =>
      serializeQuestions([{ ...valid, text: oversized.text }]),
    ).toThrow(/10MB/);
  });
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

  it("reads SHORT_ANSWER and THPT QG 4-item TRUE_FALSE with points from text and spreadsheets", () => {
    const rawData = [
      {
        text: "2 + 2 bằng mấy?",
        type: "SHORT_ANSWER",
        correctAnswer: "4",
        points: 0.5,
      },
      {
        text: "Xét tính đúng sai của hàm số:",
        type: "TRUE_FALSE",
        options: [
          { id: "a", text: "Ý 1" },
          { id: "b", text: "Ý 2" },
          { id: "c", text: "Ý 3" },
          { id: "d", text: "Ý 4" },
        ],
        correctAnswer: "a:true,b:false,c:true,d:true",
        points: 1.0,
      },
    ];

    const result = readQuestionsFromText(JSON.stringify(rawData));
    expect(result).toHaveLength(2);
    expect(result[0].type).toBe("SHORT_ANSWER");
    expect(result[0].points).toBe(0.5);
    expect(result[1].type).toBe("TRUE_FALSE");
    expect(result[1].points).toBe(1.0);
  });

  it("rejects spreadsheets without required headers or question rows", () => {
    expect(() =>
      readQuestionsFromFile(Buffer.from("some,unrelated\n1,2"), "text/csv"),
    ).toThrow(/cột/);
    expect(() =>
      readQuestionsFromFile(Buffer.from(rows[0].join(",")), "text/csv"),
    ).toThrow();
  });

  it("imports FILL_IN_BLANK and DRAG_AND_DROP from JSON with Vietnamese aliases", () => {
    const tsaItems = [
      {
        text: "Giá trị là {{1}} tại $x =$ {{2}}.",
        type: "DIEN_O_TRONG",
        correctAnswer: "1:-1; 2:2|2,0",
        points: 1,
      },
      {
        text: "Kéo thả {{1}} và {{2}}.",
        type: "KEO_THA",
        options: ["2", "-1", "3"],
        correctAnswer: "1:1; 2:2",
        points: 1,
      },
    ];
    const parsed = readQuestionsFromText(JSON.stringify(tsaItems));
    expect(parsed).toHaveLength(2);
    expect(parsed[0].type).toBe("FILL_IN_BLANK");
    expect(parsed[0].correctAnswer).toBe('{"1":"-1","2":"2|2,0"}');
    expect(parsed[1].type).toBe("DRAG_AND_DROP");
    expect(parsed[1].options).toEqual([
      { id: "1", text: "2" },
      { id: "2", text: "-1" },
      { id: "3", text: "3" },
    ]);
    expect(parsed[1].correctAnswer).toBe('{"1":"1","2":"2"}');
  });

  it("imports FILL_IN_BLANK and DRAG_AND_DROP from CSV spreadsheets", () => {
    const tsaRows = [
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
        "Thủ đô là {{1}}, năm {{2}}.",
        "FILL_IN_BLANK",
        "",
        "",
        "",
        "",
        "1:Hà Nội; 2:1945",
        "",
      ],
      [
        "Hệ số x là {{1}}, y là {{2}}.",
        "DRAG_AND_DROP",
        "2",
        "-1",
        "3",
        "",
        "1:A; 2:B",
        "",
      ],
    ];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(tsaRows), "TSA");
    const csvBuffer = XLSX.write(book, { type: "buffer", bookType: "csv" });
    const parsed = readQuestionsFromFile(csvBuffer, "text/csv");
    expect(parsed).toHaveLength(2);
    expect(parsed[0].type).toBe("FILL_IN_BLANK");
    expect(parsed[1].type).toBe("DRAG_AND_DROP");
    expect(parsed[1].options).toHaveLength(3);
  });
});
