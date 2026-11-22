import { describe, it, expect } from "vitest";
import { normalizeMath } from "./normalizer";

describe("normalizeMath", () => {
  it("returns empty string for null or undefined or empty input", () => {
    expect(normalizeMath("")).toBe("");
    expect(normalizeMath(null)).toBe("");
    expect(normalizeMath(undefined)).toBe("");
  });

  it("fixes OCR error \\pl to \\pi", () => {
    const input = "$S = \\pl \\int_{a}^{b} f(x)dx$";
    expect(normalizeMath(input)).toBe("$S = \\pi \\int_{a}^{b} f(x)dx$");
  });

  it("fixes \\inft to \\infty", () => {
    const input = "$\\lim_{x \\to \\inft} f(x)$";
    expect(normalizeMath(input)).toBe("$\\lim_{x \\to \\infty} f(x)$");
  });

  it("fixes whitespace after subscript / superscript", () => {
    const input = "$\\int_ {a}^ {b} f(x)dx$";
    expect(normalizeMath(input)).toBe("$\\int_{a}^{b} f(x)dx$");
  });

  it("auto-balances single unmatched dollar sign", () => {
    const input = "$S = \\int_{a}^{b} |f(x)|dx";
    expect(normalizeMath(input)).toBe("$S = \\int_{a}^{b} |f(x)|dx$");
  });

  it("keeps balanced dollar signs intact", () => {
    const input = "Hàm số $y = f(x)$ liên tục trên $[a; b]$.";
    expect(normalizeMath(input)).toBe(
      "Hàm số $y = f(x)$ liên tục trên $[a; b]$.",
    );
  });
});
