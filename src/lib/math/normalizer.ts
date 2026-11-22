/**
 * Chuẩn hóa chuỗi văn bản chứa công thức toán học và sửa các lỗi OCR thường gặp.
 */
export function normalizeMath(rawText: string | null | undefined): string {
  if (!rawText) return "";

  let text = String(rawText);

  // 1. Sửa lỗi OCR phổ biến: \pl -> \pi (ví dụ: \pl \int hoặc \pl R^2)
  text = text.replace(/\\pl\b/g, "\\pi");

  // 2. Sửa lỗi OCR: \inft -> \infty
  text = text.replace(/\\inft\b/g, "\\infty");

  // 3. Chuẩn hóa khoảng trắng sau dấu gạch dưới / mũ trong LaTeX (ví dụ: \int_ {a} -> \int_{a})
  text = text.replace(/([_^])\s+\{/g, "$1{");

  // 4. Chuẩn hóa khoảng cách quanh dấu phân cách công thức nếu cần
  text = text.replace(/(\$)\s+(\$)/g, "$1$2");

  // 5. Kiểm tra cân bằng cặp dấu $
  // Nếu có lẻ số lượng dấu $ đơn (không tính $$), tự động đóng dấu $ ở cuối nếu chuỗi bắt đầu mở $
  const singleDollarCount = (text.match(/(?<!\$)\$(?!\$)/g) || []).length;
  if (singleDollarCount % 2 !== 0) {
    text = text + "$";
  }

  return text;
}
