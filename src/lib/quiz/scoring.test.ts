import { describe, it, expect } from "vitest";
import {
  extractBlankIds,
  formatBlankAnswerMap,
  formatTrueFalseMap,
  gradeQuestion,
  parseBlankAnswerMap,
  parseTrueFalseMap,
} from "./scoring";
import { QuestionType } from "@prisma/client";

describe("Scoring Engine & THPT Quốc Gia Barem", () => {
  describe("parseTrueFalseMap & formatTrueFalseMap", () => {
    it("parses key-value string with colon or equals", () => {
      const parsed = parseTrueFalseMap("a:true,b:false,c:T,d:F");
      expect(parsed).toEqual({
        a: true,
        b: false,
        c: true,
        d: false,
      });
    });

    it("parses pipe-separated key-value string 'a:true|b:false|c:true|d:false'", () => {
      const parsed = parseTrueFalseMap("a:true|b:false|c:true|d:false");
      expect(parsed).toEqual({
        a: true,
        b: false,
        c: true,
        d: false,
      });
    });

    it("parses Vietnamese Đ/S string 'Đ,S,Đ,Đ'", () => {
      const parsed = parseTrueFalseMap("Đ, S, Đ, Đ");
      expect(parsed).toEqual({
        a: true,
        b: false,
        c: true,
        d: true,
      });
    });

    it("parses JSON object string", () => {
      const parsed = parseTrueFalseMap(
        JSON.stringify({ a: true, b: false, c: false, d: true }),
      );
      expect(parsed).toEqual({
        a: true,
        b: false,
        c: false,
        d: true,
      });
    });

    it("formats map back to normalized key-value string", () => {
      const str = formatTrueFalseMap({ b: false, a: true });
      expect(str).toBe("a:true,b:false");
    });
  });

  describe("gradeQuestion - MULTIPLE_CHOICE", () => {
    it("awards full points on exact match", () => {
      const res = gradeQuestion(QuestionType.MULTIPLE_CHOICE, "B", "B", 0.25);
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(0.25);
    });

    it("awards 0 points on mismatch", () => {
      const res = gradeQuestion(QuestionType.MULTIPLE_CHOICE, "B", "A", 0.25);
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0);
    });
  });

  describe("gradeQuestion - SHORT_ANSWER", () => {
    it("awards full points on exact match (case-insensitive)", () => {
      const res = gradeQuestion(
        QuestionType.SHORT_ANSWER,
        "Hà Nội",
        "hà nội",
        0.5,
      );
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(0.5);
    });

    it("supports multiple accepted variants with pipe separator '|'", () => {
      const res1 = gradeQuestion(
        QuestionType.SHORT_ANSWER,
        "4 | 4.0 | bốn",
        "4.0",
        0.5,
      );
      expect(res1.isCorrect).toBe(true);
      expect(res1.earnedPoints).toBe(0.5);

      const res2 = gradeQuestion(
        QuestionType.SHORT_ANSWER,
        "4 | 4.0 | bốn",
        "bốn",
        0.5,
      );
      expect(res2.isCorrect).toBe(true);

      const res3 = gradeQuestion(
        QuestionType.SHORT_ANSWER,
        "4 | 4.0 | bốn",
        "5",
        0.5,
      );
      expect(res3.isCorrect).toBe(false);
      expect(res3.earnedPoints).toBe(0);
    });
  });

  describe("gradeQuestion - TRUE_FALSE (4-subitems Barem THPT Quốc Gia)", () => {
    const correctAns = "a:true,b:false,c:true,d:true";

    it("awards 1.0 point when all 4 items match", () => {
      const userAns = "a:true,b:false,c:true,d:true";
      const res = gradeQuestion(
        QuestionType.TRUE_FALSE,
        correctAns,
        userAns,
        1.0,
        4,
      );
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(1.0);
    });

    it("awards 0.5 points when 3/4 items match", () => {
      // a: correct (true), b: correct (false), c: correct (true), d: wrong (false)
      const userAns = "a:true,b:false,c:true,d:false";
      const res = gradeQuestion(
        QuestionType.TRUE_FALSE,
        correctAns,
        userAns,
        1.0,
        4,
      );
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0.5);
    });

    it("awards 0.25 points when 2/4 items match", () => {
      // a: correct (true), b: correct (false), c: wrong (false), d: wrong (false)
      const userAns = "a:true,b:false,c:false,d:false";
      const res = gradeQuestion(
        QuestionType.TRUE_FALSE,
        correctAns,
        userAns,
        1.0,
        4,
      );
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0.25);
    });

    it("awards 0.1 points when 1/4 items match", () => {
      // a: correct (true), b: wrong (true), c: wrong (false), d: wrong (false)
      const userAns = "a:true,b:true,c:false,d:false";
      const res = gradeQuestion(
        QuestionType.TRUE_FALSE,
        correctAns,
        userAns,
        1.0,
        4,
      );
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0.1);
    });

    it("awards 0 points when 0/4 items match", () => {
      const userAns = "a:false,b:true,c:false,d:false";
      const res = gradeQuestion(
        QuestionType.TRUE_FALSE,
        correctAns,
        userAns,
        1.0,
        4,
      );
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0);
    });
  });

  describe("TSA Blank Helpers & Proportional Scoring (FILL_IN_BLANK & DRAG_AND_DROP)", () => {
    it("extracts unique blank IDs in order of appearance", () => {
      expect(
        extractBlankIds("Giá trị là {{1}}, tại x={{2}}, lặp {{1}} và {{3}}."),
      ).toEqual(["1", "2", "3"]);
      expect(extractBlankIds("Không có ô trống nào.")).toEqual([]);
    });

    it("parses and formats blank answer maps in JSON, key-value, and semicolon formats", () => {
      expect(parseBlankAnswerMap('{"1":"-1","2":"2|2,0"}')).toEqual({
        "1": "-1",
        "2": "2|2,0",
      });
      expect(parseBlankAnswerMap("1:-1; 2:2|2,0")).toEqual({
        "1": "-1",
        "2": "2|2,0",
      });
      expect(parseBlankAnswerMap("Hà Nội; TP.HCM")).toEqual({
        "1": "Hà Nội",
        "2": "TP.HCM",
      });
      expect(formatBlankAnswerMap({ "2": " b ", "1": "a", "3": "  " })).toBe(
        '{"1":"a","2":"b"}',
      );
      expect(formatBlankAnswerMap({ "1": "", "2": "   " })).toBe("");
    });

    it("grades FILL_IN_BLANK with proportional partial credit and '|' variants", () => {
      const key = '{"1":"-1","2":"2|2,0","3":"Hà Nội","4":"10"}';

      const allRight = gradeQuestion(
        QuestionType.FILL_IN_BLANK,
        key,
        '{"1":"-1","2":"2,0","3":"hà nội","4":"10"}',
        2.0,
      );
      expect(allRight.isCorrect).toBe(true);
      expect(allRight.earnedPoints).toBe(2.0);
      expect(allRight.feedback).toBe("Đúng 4/4 ô (+2đ)");

      const partial = gradeQuestion(
        QuestionType.FILL_IN_BLANK,
        key,
        '{"1":"-1","2":"2","3":"Đà Nẵng","4":"10"}',
        1.0,
      );
      expect(partial.isCorrect).toBe(false);
      expect(partial.earnedPoints).toBe(0.75);
      expect(partial.feedback).toBe("Đúng 3/4 ô (+0.75đ)");

      const empty = gradeQuestion(QuestionType.FILL_IN_BLANK, key, "", 1.0);
      expect(empty.isCorrect).toBe(false);
      expect(empty.earnedPoints).toBe(0);
    });

    it("grades DRAG_AND_DROP with proportional partial credit", () => {
      const key = '{"1":"opt1","2":"opt3","3":"opt2"}';

      const twoOfThree = gradeQuestion(
        QuestionType.DRAG_AND_DROP,
        key,
        '{"1":"opt1","2":"opt4","3":"opt2"}',
        1.0,
        4,
      );
      expect(twoOfThree.isCorrect).toBe(false);
      expect(twoOfThree.earnedPoints).toBe(0.67);
      expect(twoOfThree.feedback).toBe("Đúng 2/3 ô (+0.67đ)");

      const perfect = gradeQuestion(
        QuestionType.DRAG_AND_DROP,
        key,
        '{"1":"opt1","2":"opt3","3":"opt2"}',
        1.5,
        4,
      );
      expect(perfect.isCorrect).toBe(true);
      expect(perfect.earnedPoints).toBe(1.5);
    });
  });
});
