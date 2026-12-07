# HW06 — Kiểm thử API (CSC13003)

**Sinh viên:** Nguyễn Đoàn Xuân Thu — **MSSV:** 23120170

Repository: <https://github.com/thu2005/Software-testing> (`HW06/`) · SUT và issue: <https://github.com/thu2005/CSC13003_eshop> ·
Video demo: <https://youtu.be/saYfuxy3Ddc>

## Tự đánh giá

| STT | Tiêu chí | Điểm | Điểm tự đánh giá |
|---|---|---:|---:|
| 1 | API 1 (FR-01) — đủ quy trình: sinh, audit, bổ sung, thực thi, bug | 30 | PENDING HUMAN |
| 2 | API 2 (FR-09) — đủ quy trình | 30 | PENDING HUMAN |
| 3 | API 3 (FR-17) — đủ quy trình | 30 | PENDING HUMAN |
| 4 | Agent Skills (bộ sinh test dùng AI) | 10 | PENDING HUMAN |
| | **Tổng** | **100** | PENDING HUMAN |

## Tóm tắt kiểm thử

Số API: 3.

| API | AI sinh | Bổ sung | Đã chạy | Pass | Fail | Captured | Incomplete | Bug |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-01 `POST /api/register` | 50 | 5 | 55 | 26 | 29 | 0 | 0 | 4 |
| FR-09 `POST /api/apply-coupon` | 51 | 7 | 58 | 21 | 20 | 16 | 1 | 4 |
| FR-17 `POST /api/admin/coupons` | 59 | 6 | 65 | 19 | 28 | 17 | 1 | 3 |
| **Tổng** | **160** | **18** | **178** | **66** | **77** | **33** | **2** | **11** |

Số liệu trên là kết quả trên SUT gốc. Case thăm dò của FR-01 được tính là pass; cách đọc số liệu ở mục 3 báo cáo chính.

## Vị trí các nội dung

| Nội dung yêu cầu | Vị trí |
|---|---|
| Báo cáo chính (MD + PDF) | `reports/main-report.md`, `reports/main-report.pdf` |
| AI Audit Report, AI Critique (MD + PDF) | `reports/ai-audit-report.*`, `reports/ai-critique.*` |
| Prompt log | `reports/prompt-log.md` |
| Excel test case và tóm tắt | `test-cases/HW06-test-cases.xlsx`, `reports/test-summary.md` |
| Postman collection, environment, dữ liệu | `api-tests/` |
| Báo cáo Newman (HTML, console) | `newman/reports/` |
| Tính năng Postman đã dùng | `reports/postman-features.md` |
| Báo cáo CI/CD và workflow | `reports/cicd-report.md`, `ci/`, `../.github/workflows/hw06-api-tests.yml` |
| Bug report và ảnh chụp | `bug-reports/`, `reports/screenshots/` |
| Sơ đồ và pseudocode bộ sinh test | `diagrams/`, `reports/test-generator-design.md` |
| Git commit log | `git-log.txt` |

## Chạy lại

Cần Node.js, một bản checkout SUT tại revision `85af3ba875c88283615e22cb108f13e2fccaf0e9` đã cài dependency cho backend, và thư mục cài
`newman`, `newman-reporter-htmlextra`. Chạy từ thư mục gốc repository:

```bash
node HW06/api-tests/scripts/run-suite.js --sut <thư mục SUT> --scope full --out <thư mục kết quả> --newman <thư mục newman>
```

`--scope full` chạy trên SUT gốc (đỏ vì có lỗi); `--scope fixed` chạy trên bản sao đã vá. Runner luôn sao chép backend vào
`HW06/.runtime/` và không khởi động SUT từ thư mục gốc của nó.
