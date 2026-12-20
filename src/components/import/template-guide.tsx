"use client";

import * as React from "react";
import { Download, Copy, Check, FileCode, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const JSON_TEMPLATE = `[
  {
    "text": "Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là thành phố nào?",
    "type": "MULTIPLE_CHOICE",
    "points": 0.25,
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
    "text": "Cho hàm số f(x) = x^3 - 3x + 2. Xét tính đúng sai của các mệnh đề sau:",
    "type": "TRUE_FALSE",
    "points": 1.0,
    "options": [
      { "id": "a", "text": "Hàm số đồng biến trên khoảng (1; +vô cùng)" },
      { "id": "b", "text": "Hàm số đạt cực đại tại x = 1" },
      { "id": "c", "text": "Giá trị cực tiểu của hàm số bằng 0" },
      { "id": "d", "text": "Đồ thị hàm số đi qua điểm M(0; 2)" }
    ],
    "correctAnswer": "a:true,b:false,c:true,d:true",
    "explanation": "f'(x) = 3x^2 - 3 = 0 <=> x = 1 hoặc x = -1. Đạt cực đại tại x = -1, cực tiểu tại x = 1 với f(1) = 0."
  },
  {
    "text": "Tìm số nghiệm nguyên dương của phương trình: 2^(x - 1) = 16.",
    "type": "SHORT_ANSWER",
    "points": 0.5,
    "options": [],
    "correctAnswer": "5",
    "explanation": "2^(x - 1) = 16 = 2^4 => x - 1 = 4 => x = 5 (nghiệm nguyên dương duy nhất)."
  },
  {
    "text": "Giá trị nhỏ nhất của hàm số $y = x^2 - 4x + 3$ là {{1}} đạt tại $x =$ {{2}}.",
    "type": "FILL_IN_BLANK",
    "points": 1.0,
    "options": [],
    "correctAnswer": "{\\"1\\":\\"-1\\",\\"2\\":\\"2|2,0\\"}",
    "explanation": "y = (x - 2)^2 - 1 >= -1, dấu bằng xảy ra khi x = 2."
  },
  {
    "text": "Trong không gian Oxyz, vectơ pháp tuyến của mặt phẳng có phương trình $2x - y + 3z - 5 = 0$ có hoành độ là {{1}} và tung độ là {{2}}.",
    "type": "DRAG_AND_DROP",
    "points": 1.0,
    "options": [
      { "id": "1", "text": "2" },
      { "id": "2", "text": "-1" },
      { "id": "3", "text": "3" },
      { "id": "4", "text": "-5" }
    ],
    "correctAnswer": "{\\"1\\":\\"1\\",\\"2\\":\\"2\\"}",
    "explanation": "Vectơ pháp tuyến là n = (2; -1; 3)."
  }
]`;

const CSV_TEMPLATE = `Câu hỏi,Loại câu,Điểm,Lựa chọn A,Lựa chọn B,Lựa chọn C,Lựa chọn D,Đáp án đúng,Lời giải thích
"Thủ đô của Việt Nam là gì?",MULTIPLE_CHOICE,0.25,"Hà Nội","TP. Hồ Chí Minh","Đà Nẵng","Cần Thơ",A,"Hà Nội là thủ đô của Việt Nam."
"Cho hàm số f(x) = x^3 - 3x + 2. Xét tính đúng sai:",TRUE_FALSE,1.0,"Đồng biến trên (1; +vô cùng)","Cực đại tại x = 1","Giá trị cực tiểu bằng 0","Đi qua M(0; 2)","Đ,S,Đ,Đ","Barem THPT QG: Đúng 1 ý = 0.1đ; 2 ý = 0.25đ; 3 ý = 0.5đ; 4 ý = 1.0đ."
"Tìm nghiệm nguyên dương của: 2^(x-1) = 16",SHORT_ANSWER,0.5,"","","","",5,"x - 1 = 4 suy ra x = 5."
"GTNN của $y = x^2 - 4x + 3$ là {{1}} đạt tại $x =$ {{2}}.",FILL_IN_BLANK,1.0,"","","","","1:-1; 2:2|2,0","y = (x - 2)^2 - 1."
"Điền các số thích hợp: $2x - y + 3z = 0$ có hệ số x là {{1}} và y là {{2}}.",DRAG_AND_DROP,1.0,"2","-1","3","-5","1:A; 2:B","Chọn thẻ theo mã A, B, C, D."`;

export function TemplateGuide() {
  const [activeTab, setActiveTab] = React.useState<"json" | "csv">("json");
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
          "Điểm",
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
          0.25,
          "Hà Nội",
          "TP. Hồ Chí Minh",
          "Đà Nẵng",
          "Cần Thơ",
          "A",
          "Hà Nội là thủ đô của Việt Nam.",
        ],
        [
          "Cho hàm số f(x) = x^3 - 3x + 2. Xét tính đúng sai:",
          "TRUE_FALSE",
          1.0,
          "Đồng biến trên (1; +vô cùng)",
          "Cực đại tại x = 1",
          "Giá trị cực tiểu bằng 0",
          "Đi qua M(0; 2)",
          "Đ,S,Đ,Đ",
          "Barem THPT QG: Đúng 1 ý = 0.1đ; 2 ý = 0.25đ; 3 ý = 0.5đ; 4 ý = 1.0đ.",
        ],
        [
          "Tìm nghiệm nguyên dương của: 2^(x-1) = 16",
          "SHORT_ANSWER",
          0.5,
          "",
          "",
          "",
          "",
          "5",
          "x - 1 = 4 suy ra x = 5.",
        ],
        [
          "GTNN của $y = x^2 - 4x + 3$ là {{1}} đạt tại $x =$ {{2}}.",
          "FILL_IN_BLANK",
          1.0,
          "",
          "",
          "",
          "",
          "1:-1; 2:2|2,0",
          "y = (x - 2)^2 - 1.",
        ],
        [
          "Điền các số thích hợp: $2x - y + 3z = 0$ có hệ số x là {{1}} và y là {{2}}.",
          "DRAG_AND_DROP",
          1.0,
          "2",
          "-1",
          "3",
          "-5",
          "1:A; 2:B",
          "Chọn thẻ theo mã A, B, C, D.",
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
            Hỗ trợ Excel, CSV và JSON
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
                    <th className="p-2.5">Điểm</th>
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
                    <td className="p-2.5 font-bold text-primary">0.25đ</td>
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
                      Cho hàm số f(x). Xét tính đúng sai:
                    </td>
                    <td className="p-2.5">
                      <Badge variant="outline" className="text-[10px]">
                        TRUE_FALSE
                      </Badge>
                    </td>
                    <td className="p-2.5 font-bold text-primary">1.0đ</td>
                    <td className="p-2.5">Đồng biến trên (1; +vô cùng)</td>
                    <td className="p-2.5">Cực đại tại x = 1</td>
                    <td className="p-2.5">Cực tiểu bằng 0</td>
                    <td className="p-2.5">Đi qua M(0; 2)</td>
                    <td className="p-2.5 font-black text-emerald-600">
                      Đ,S,Đ,Đ
                    </td>
                    <td className="p-2.5 text-muted-foreground">
                      Barem THPT QG 4 ý...
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="p-2.5 font-bold">
                      Tìm nghiệm của 2^(x-1) = 16
                    </td>
                    <td className="p-2.5">
                      <Badge variant="outline" className="text-[10px]">
                        SHORT_ANSWER
                      </Badge>
                    </td>
                    <td className="p-2.5 font-bold text-primary">0.5đ</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5">-</td>
                    <td className="p-2.5 font-black text-primary">5</td>
                    <td className="p-2.5 text-muted-foreground">
                      x - 1 = 4 suy ra x = 5...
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
      </CardContent>
    </Card>
  );
}
