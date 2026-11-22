import { describe, it, expect } from "vitest";
import {
  parseTrueFalseMap,
  formatTrueFalseMap,
  gradeQuestion,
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
});
