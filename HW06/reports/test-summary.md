# Tóm tắt kiểm thử HW06

MSSV 23120170. Số API: 3. Sinh từ `test-cases/HW06-test-cases.xlsx` (kết quả trên SUT gốc).

| API | AI-generated | Student-added | Executed | PASS | FAIL | CAPTURED | INCOMPLETE | Bugs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FR-01 | 50 | 5 | 55 | 26 | 29 | 0 | 0 | 4 |
| FR-09 | 51 | 7 | 58 | 21 | 20 | 16 | 1 | 4 |
| FR-17 | 59 | 6 | 65 | 19 | 28 | 17 | 1 | 3 |
| Total | 160 | 18 | 178 | 66 | 77 | 33 | 2 | 11 |

- Case thăm dò của FR-01 được tính là PASS (FR-01 không có kết quả CAPTURED).
- `TC-FR01-041` là FAIL sau kiểm tra UI thủ công; lần chạy tự động ghi INCOMPLETE.
