"use client";

import * as React from "react";
import {
  Download,
  Copy,
  Check,
  FileCode,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const JSON_TEMPLATE = `[
  {
    "text": "Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là thành phố nào?",
    "type": "MULTIPLE_CHOICE",
    "options": [
      { "id": "A", "text": "Hà Nội" },
      { "id": "B", "text": "TP. Hồ Chí Minh" },
      { "id": "C", "text": "Đà Nẵng" },
      { "id": "D", "text": "Cần Thơ" }
    ],
    "correctAnswer": "A",
    "explanation": "Hà Nội là thủ đô của nước CHXHCN Việt Nam từ năm 1945 đến nay."
  },
  {
    "text": "Mặt trời mọc ở hướng Đông và lặn ở hướng Tây do Trái Đất tự quay quanh trục từ Tây sang Đông.",
    "type": "TRUE_FALSE",
    "options": [
      { "id": "true", "text": "Đúng" },
      { "id": "false", "text": "Sai" }
    ],
    "correctAnswer": "true",
    "explanation": "Trái Đất quay ngược chiều kim đồng hồ nhìn từ cực Bắc nên ta thấy các thiên thể mọc ở hướng Đông."
  }
]`;

const CSV_TEMPLATE = `Câu hỏi,Loại câu,Lựa chọn A,Lựa chọn B,Lựa chọn C,Lựa chọn D,Đáp án đúng,Lời giải thích
"Thủ đô của Việt Nam là gì?",MULTIPLE_CHOICE,"Hà Nội","TP. Hồ Chí Minh","Đà Nẵng","Cần Thơ",A,"Hà Nội là thủ đô của Việt Nam."
"Mặt trời mọc ở hướng Tây đúng hay sai?",TRUE_FALSE,"Đúng","Sai","","",false,"Mặt trời mọc ở hướng Đông."
"H2O là công thức hóa học của nước nguyên chất.",TRUE_FALSE,"Đúng","Sai","","",true,"H2O gồm 2 nguyên tử H và 1 nguyên tử O."`;

const MARKDOWN_TEMPLATE = `Câu 1: Thủ đô của Việt Nam là thành phố nào?
A. Hà Nội
B. Đà Nẵng
C. TP. Hồ Chí Minh
D. Cần Thơ
Đáp án: A
Giải thích: Hà Nội là thủ đô của nước CHXHCN Việt Nam.

Câu 2: Mặt trời mọc ở hướng Tây đúng hay sai?
A. Đúng
B. Sai
Đáp án: B
Giải thích: Mặt trời mọc ở hướng Đông do Trái Đất tự quay từ Tây sang Đông.

Câu 3: Đơn vị đo cường độ dòng điện trong hệ SI là gì?
A. Vôn (V)
B. Ampe (A)
C. Ôm (Ω)
D. Oát (W)
Đáp án: B
Giải thích: Ký hiệu của ampe là A, đặt theo tên nhà vật lý André-Marie Ampère.`;

export function TemplateGuide() {
  const [activeTab, setActiveTab] = React.useState<"json" | "csv" | "markdown">(
    "json",
  );
  const [copied, setCopied] = React.useState(false);

  const handleCopy = (text: string, typeName: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(`Đã sao chép mẫu ${typeName} vào bộ nhớ tạm!`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Đã tải xuống file mẫu: ${filename}`);
  };

  const handleDownloadExcel = async () => {
    try {
      const XLSX = await import("xlsx");
      const data = [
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
          "Thủ đô của Việt Nam là gì?",
          "MULTIPLE_CHOICE",
          "Hà Nội",
          "TP. Hồ Chí Minh",
          "Đà Nẵng",
          "Cần Thơ",
          "A",
          "Hà Nội là thủ đô của Việt Nam.",
        ],
        [
          "Mặt trời mọc ở hướng Tây đúng hay sai?",
          "TRUE_FALSE",
          "Đúng",
          "Sai",
          "",
          "",
          "false",
          "Mặt trời mọc ở hướng Đông.",
        ],
        [
          "H2O là công thức hóa học của nước nguyên chất.",
          "TRUE_FALSE",
          "Đúng",
          "Sai",
          "",
          "",
          "true",
          "H2O gồm 2 nguyên tử H và 1 nguyên tử O.",
        ],
      ];
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Câu hỏi mẫu");
      XLSX.writeFile(wb, "quiz_template.xlsx");
      toast.success("Đã tải xuống file Excel (.xlsx) mẫu!");
    } catch (err) {
      console.error("Lỗi xuất file Excel:", err);
      toast.error("Không thể tạo file Excel mẫu.");
    }
  };

  return (
    <Card className="border-3 border-foreground bg-card shadow-[5px_5px_0px_hsl(var(--shadow-color))]">
      {/* Header */}
      <div className="border-b-2 border-foreground p-4 sm:p-6 bg-muted/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              <FileCode className="h-6 w-6 text-primary" />
              Hướng dẫn &amp; Mẫu tệp tin chuẩn
            </h2>
            <p className="text-xs sm:text-sm font-medium text-foreground/80 mt-1">
              Tải các tệp tin mẫu về máy, chỉnh sửa nội dung bài thi và tải lên
              để hệ thống tự động bóc tách.
            </p>
          </div>
          <Badge className="border-2 border-foreground bg-secondary font-black text-xs uppercase">
            Hỗ trợ Excel, CSV, JSON &amp; Markdown
          </Badge>
        </div>

        {/* Tab Buttons */}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant={activeTab === "json" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("json")}
            className={`border-2 border-foreground font-black text-xs ${
              activeTab === "json"
                ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                : ""
            }`}
          >
            <FileCode className="mr-1.5 h-4 w-4" />
            Tệp JSON (.json)
            <span className="ml-1.5 rounded bg-foreground px-1.5 py-0.2 text-[10px] text-background font-bold">
              Khuyên dùng
            </span>
          </Button>

          <Button
            type="button"
            variant={activeTab === "csv" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("csv")}
            className={`border-2 border-foreground font-black text-xs ${
              activeTab === "csv"
                ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                : ""
            }`}
          >
            <FileSpreadsheet className="mr-1.5 h-4 w-4" />
            Excel / CSV (.xlsx, .csv)
          </Button>

          <Button
            type="button"
            variant={activeTab === "markdown" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("markdown")}
            className={`border-2 border-foreground font-black text-xs ${
              activeTab === "markdown"
                ? "bg-primary text-black shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
                : ""
            }`}
          >
            <FileText className="mr-1.5 h-4 w-4" />
            Markdown / OCR (.md, .txt)
          </Button>
        </div>
      </div>

      <CardContent className="p-4 sm:p-6">
        {/* TAB 1: JSON */}
        {activeTab === "json" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(JSON_TEMPLATE, "JSON")}
                className="border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                {copied ? (
                  <Check className="mr-1.5 h-4 w-4 text-success" />
                ) : (
                  <Copy className="mr-1.5 h-4 w-4" />
                )}
                Sao chép JSON
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  handleDownload(
                    "quiz_template.json",
                    JSON_TEMPLATE,
                    "application/json",
                  )
                }
                className="bg-primary text-black border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Download className="mr-1.5 h-4 w-4" />
                Tải file JSON mẫu
              </Button>
            </div>

            <pre className="max-h-72 overflow-y-auto rounded border-2 border-foreground bg-muted p-4 font-mono text-xs font-bold leading-relaxed">
              {JSON_TEMPLATE}
            </pre>
          </div>
        )}

        {/* TAB 2: CSV / Excel */}
        {activeTab === "csv" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(CSV_TEMPLATE, "CSV Excel")}
                className="border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Copy className="mr-1.5 h-4 w-4" />
                Sao chép CSV
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadExcel}
                className="bg-success text-black border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))] hover:bg-success/90"
              >
                <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                Tải file Excel (.xlsx) mẫu
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  handleDownload(
                    "quiz_template.csv",
                    CSV_TEMPLATE,
                    "text/csv;charset=utf-8;",
                  )
                }
                className="bg-primary text-black border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Download className="mr-1.5 h-4 w-4" />
                Tải file CSV mẫu
              </Button>
            </div>

            {/* Visual Table Preview */}
            <div className="overflow-x-auto border-2 border-foreground rounded">
              <table className="w-full text-left text-xs">
                <thead className="border-b-2 border-foreground bg-foreground text-background font-black uppercase">
                  <tr>
                    <th className="p-2.5">Câu hỏi</th>
                    <th className="p-2.5">Loại</th>
                    <th className="p-2.5">Lựa chọn A</th>
                    <th className="p-2.5">Lựa chọn B</th>
                    <th className="p-2.5">Lựa chọn C</th>
                    <th className="p-2.5">Lựa chọn D</th>
                    <th className="p-2.5">Đáp án đúng</th>
                    <th className="p-2.5">Giải thích</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/20 font-medium">
                  <tr className="bg-card">
                    <td className="p-2.5 font-bold">
                      Thủ đô của Việt Nam là gì?
                    </td>
                    <td className="p-2.5">
                      <Badge variant="outline" className="text-[10px]">
                        MULTIPLE_CHOICE
                      </Badge>
                    </td>
                    <td className="p-2.5">Hà Nội</td>
                    <td className="p-2.5">TP. Hồ Chí Minh</td>
                    <td className="p-2.5">Đà Nẵng</td>
                    <td className="p-2.5">Cần Thơ</td>
                    <td className="p-2.5 font-black text-primary">A</td>
                    <td className="p-2.5 text-muted-foreground">
                      Hà Nội là thủ đô...
                    </td>
                  </tr>
                  <tr className="bg-muted/40">
                    <td className="p-2.5 font-bold">
                      Mặt trời mọc ở hướng Tây đúng hay sai?
                    </td>
                    <td className="p-2.5">
                      <Badge variant="outline" className="text-[10px]">
                        TRUE_FALSE
                      </Badge>
                    </td>
                    <td className="p-2.5">Đúng</td>
                    <td className="p-2.5">Sai</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5 font-black text-destructive">false</td>
                    <td className="p-2.5 text-muted-foreground">
                      Mặt trời mọc ở hướng Đông...
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <pre className="max-h-48 overflow-y-auto rounded border-2 border-foreground bg-muted p-4 font-mono text-xs font-bold leading-relaxed">
              {CSV_TEMPLATE}
            </pre>
          </div>
        )}

        {/* TAB 3: Markdown / OCR */}
        {activeTab === "markdown" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(MARKDOWN_TEMPLATE, "Markdown")}
                className="border-2 border-foreground font-bold text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Copy className="mr-1.5 h-4 w-4" />
                Sao chép Markdown
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  handleDownload(
                    "quiz_template.md",
                    MARKDOWN_TEMPLATE,
                    "text/markdown",
                  )
                }
                className="bg-primary text-black border-2 border-foreground font-black text-xs shadow-[2px_2px_0px_hsl(var(--shadow-color))]"
              >
                <Download className="mr-1.5 h-4 w-4" />
                Tải file Markdown mẫu
              </Button>
            </div>

            <pre className="max-h-72 overflow-y-auto rounded border-2 border-foreground bg-muted p-4 font-mono text-xs font-bold leading-relaxed">
              {MARKDOWN_TEMPLATE}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
