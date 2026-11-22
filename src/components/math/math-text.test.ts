import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { MathText } from "./math-text";

describe("MathText component", () => {
  it("renders empty when content is empty or null", () => {
    const html = renderToString(React.createElement(MathText, { content: "" }));
    expect(html).toBe("");
  });

  it("renders plain text without math formulas", () => {
    const html = renderToString(
      React.createElement(MathText, { content: "Đây là câu hỏi thông thường" }),
    );
    expect(html).toContain("Đây là câu hỏi thông thường");
  });

  it("renders inline math formula to KaTeX HTML", () => {
    const html = renderToString(
      React.createElement(MathText, {
        content: "Diện tích $S = \\int_{a}^{b} f(x)dx$",
      }),
    );
    expect(html).toContain("Diện tích");
    expect(html).toContain("katex");
    expect(html).toContain("int");
  });

  it("auto-fixes OCR error \\pl to \\pi and renders KaTeX", () => {
    const html = renderToString(
      React.createElement(MathText, {
        content: "$S = \\pl \\int_{a}^{b} f(x)dx$",
      }),
    );
    expect(html).toContain("katex");
    // Should render \pi (pi)
    expect(html).toContain("pi");
  });

  it("handles malformed math gracefully without throwing", () => {
    expect(() => {
      renderToString(
        React.createElement(MathText, {
          content: "$\\invalidCommand{something$",
        }),
      );
    }).not.toThrow();
  });
});
