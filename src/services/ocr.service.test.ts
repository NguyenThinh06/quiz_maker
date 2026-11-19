import { describe, it, expect } from "vitest";
import { parseQuestionsFromText } from "./ocr.service";

describe("ocr.service parseQuestionsFromText", () => {
  it("parses multiple choice questions with A, B, C, D options and explicit answer", () => {
    const sampleText = `
Câu 1: Thủ đô của Việt Nam là gì?
A. Hà Nội
B. TP. Hồ Chí Minh
C. Đà Nẵng
D. Cần Thơ
Đáp án: A

Câu 2: 2 + 2 bằng mấy?
A. 3
B. 4
C. 5
D. 6
Đáp án: B
`;

    const questions = parseQuestionsFromText(sampleText);
    expect(questions.length).toBe(2);

    expect(questions[0].text).toContain("Thủ đô của Việt Nam là gì?");
    expect(questions[0].options.length).toBe(4);
    expect(questions[0].correctAnswer).toBe("A");

    expect(questions[1].text).toContain("2 + 2 bằng mấy?");
    expect(questions[1].options.length).toBe(4);
    expect(questions[1].correctAnswer).toBe("B");
  });

  it("handles empty or whitespace text gracefully", () => {
    expect(parseQuestionsFromText("")).toEqual([]);
    expect(parseQuestionsFromText("   \n\n  ")).toEqual([]);
  });

  it("parses structured JSON format questions", () => {
    const jsonStr = JSON.stringify([
      {
        text: "Mặt trời mọc ở hướng nào?",
        type: "MULTIPLE_CHOICE",
        options: [
          { id: "A", text: "Đông" },
          { id: "B", text: "Tây" },
        ],
        correctAnswer: "A",
        explanation: "Hiện tượng tự nhiên",
      },
    ]);

    const questions = parseQuestionsFromText(jsonStr);
    expect(questions.length).toBe(1);
    expect(questions[0].text).toBe("Mặt trời mọc ở hướng nào?");
    expect(questions[0].correctAnswer).toBe("A");
    expect(questions[0].explanation).toBe("Hiện tượng tự nhiên");
  });

  it("parses CSV format questions including True/False questions", () => {
    const csvStr = `Câu hỏi,Loại câu,Lựa chọn A,Lựa chọn B,Lựa chọn C,Lựa chọn D,Đáp án đúng,Lời giải thích
"Thủ đô của Việt Nam là gì?",MULTIPLE_CHOICE,"Hà Nội","TP. Hồ Chí Minh","Đà Nẵng","Cần Thơ",A,"Hà Nội là thủ đô."
"Mặt trời mọc ở hướng Tây đúng hay sai?",TRUE_FALSE,"Đúng","Sai","","",false,"Mặt trời mọc ở hướng Đông."`;

    const questions = parseQuestionsFromText(csvStr);
    expect(questions.length).toBe(2);

    expect(questions[0].text).toBe("Thủ đô của Việt Nam là gì?");
    expect(questions[0].type).toBe("MULTIPLE_CHOICE");
    expect(questions[0].correctAnswer).toBe("A");

    expect(questions[1].text).toBe("Mặt trời mọc ở hướng Tây đúng hay sai?");
    expect(questions[1].type).toBe("TRUE_FALSE");
    expect(questions[1].correctAnswer).toBe("false");
    expect(questions[1].options.length).toBe(2);
  });

  it("parses True/False questions from text format", () => {
    const text = `
Câu 1: Trái Đất quay xung quanh Mặt Trời đúng hay sai?
A. Đúng
B. Sai
Đáp án: Đúng
Giải thích: Chuyển động quay quanh Mặt Trời.
`;
    const questions = parseQuestionsFromText(text);
    expect(questions.length).toBe(1);
    expect(questions[0].type).toBe("TRUE_FALSE");
    expect(questions[0].correctAnswer).toBe("true");
  });
});
