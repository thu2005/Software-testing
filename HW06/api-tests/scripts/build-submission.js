// Builds the submission documents from existing evidence: workbook Summary sheet, test-summary.md, PDFs and git-log.txt.
// Usage: node build-submission.js [--pdf] [--gitlog]
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "../..");
const p = (...a) => path.join(root, ...a);
const xlsx = require(p(".runtime/newman/node_modules/xlsx"));

const book = p("test-cases/HW06-test-cases.xlsx");
const wb = xlsx.readFile(book);
const bugs = { "FR-01": 4, "FR-09": 4, "FR-17": 3 };
const head = ["API", "AI-generated", "Student-added", "Executed", "PASS", "FAIL", "CAPTURED", "INCOMPLETE", "Bugs"];
const rows = Object.keys(bugs).map((name) => {
  const r = xlsx.utils.sheet_to_json(wb.Sheets[name]);
  const n = (key, value) => r.filter((x) => x[key] === value).length;
  return [name, n("Source", "AI"), n("Source", "Student"), r.length, ...["PASS", "FAIL", "CAPTURED", "INCOMPLETE"].map((o) => n("Execution outcome", o)), bugs[name]];
});
rows.push(["Total", ...head.slice(1).map((_, i) => rows.reduce((a, r) => a + r[i + 1], 0))]);
const sheet = xlsx.utils.aoa_to_sheet([head, ...rows, [], ["FR-01 exploratory cases are counted as PASS (no CAPTURED outcome)."]]);
sheet["!cols"] = head.map(() => ({ wch: 16 }));
if (!wb.SheetNames.includes("Summary")) wb.SheetNames.unshift("Summary");
wb.Sheets.Summary = sheet;
xlsx.writeFile(wb, book);

const table = [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
const summaryText = [
  "# Tóm tắt kiểm thử HW06", "",
  "MSSV 23120170. Số API: 3. Sinh từ `test-cases/HW06-test-cases.xlsx` (kết quả trên SUT gốc).", "",
  table, "",
  "- Case thăm dò của FR-01 được tính là PASS (FR-01 không có kết quả CAPTURED).",
  "- `TC-FR01-041` là FAIL sau kiểm tra UI thủ công; lần chạy tự động ghi INCOMPLETE.",
  "- `TC-FR09-047` và `TC-FR17-052` là PASS sau kiểm tra UI thủ công; lần chạy tự động ghi INCOMPLETE.", "",
].join("\n");
fs.writeFileSync(p("reports/test-summary.md"), summaryText, "utf8");
console.log(table);

if (process.argv.includes("--pdf")) {
  const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const css = "<style>body{font-family:'Segoe UI',Arial,sans-serif;font-size:11px;line-height:1.45;max-width:none;margin:0;padding:0;color:#111}h1{font-size:20px}h2{font-size:15px;border-bottom:1px solid #ccc}h3{font-size:12.5px}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #bbb;padding:3px 5px;vertical-align:top;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f5f5;padding:6px;font-size:9.5px}code{font-family:Consolas,monospace;overflow-wrap:anywhere}img{max-width:100%;max-height:240mm}@page{size:A4;margin:14mm}</style>";
  fs.writeFileSync(p(".runtime/pdf.css.html"), css, "utf8");
  const read = (f) => fs.readFileSync(p("reports", f), "utf8");
  const demote = (md) => {
    let fence = null;
    return md.split(/\r?\n/).map((line) => {
      const m = line.match(/^(`{3,})/);
      if (m) { if (!fence) fence = m[1]; else if (m[1].length >= fence.length) fence = null; }
      return !fence && !m && line.startsWith("#") ? `#${line}` : line;
    }).join("\n");
  };
  const pdf = (name, md) => {
    const src = p("reports", `.${name}.build.md`);
    const html = p("reports", `.${name}.build.html`);
    fs.writeFileSync(src, md, "utf8");
    execFileSync("pandoc", [src, "-f", "gfm", "-t", "html5", "-s", "--metadata", `pagetitle=${name}`, "-H", p(".runtime/pdf.css.html"), "-o", html]);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${p(".runtime/headless-profile")}`, `--print-to-pdf=${p("reports", `${name}.pdf`)}`, `file:///${html.replace(/\\/g, "/")}`], { stdio: "ignore" });
    fs.unlinkSync(src);
    fs.unlinkSync(html);
    console.log(`${name}.pdf`, fs.statSync(p("reports", `${name}.pdf`)).size);
  };
  const audit = `${read("ai-audit-report.md")}\n\n## Phụ lục — Prompt log (các lượt đã ghi)\n\n${demote(demote(read("prompt-log.md")))}`;
  pdf("ai-audit-report", audit);
  pdf("main-report", `${read("main-report.md")}\n\n## Phụ lục — AI Audit Report\n\n${demote(demote(audit))}`);
  pdf("ai-critique", read("ai-critique.md"));
}

if (process.argv.includes("--gitlog")) {
  const log = execFileSync("git", ["-C", root, "log", "--date=iso-strict", "--format=%h | %ad | %an | %s", "--", ".", "../.github"], { encoding: "utf8" });
  fs.writeFileSync(p("git-log.txt"), log, "utf8");
  console.log("git-log.txt lines", log.trim().split("\n").length);
}
