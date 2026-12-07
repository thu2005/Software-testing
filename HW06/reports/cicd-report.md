# Báo cáo CI/CD — Kiểm thử API HW06 trên GitHub Actions

**Trạng thái:** hai commit mẫu đã tạo và chạy thử cục bộ đúng kỳ vọng; hai run chính thức trên GitHub **đang chờ push**.

## 1. Cấu hình pipeline

- Workflow: `.github/workflows/hw06-api-tests.yml` (giống hệt `HW06/ci/workflow-source.yml`). Kích hoạt khi push lên `main` có thay đổi
  trong `HW06/api-tests/**`, `HW06/ci/**` hoặc workflow; hoặc chạy tay với `scope = fixed | full | baseline`. Khi push, scope là `fixed`.
- Job (`ubuntu-latest`, Node 22): checkout repo kiểm thử → checkout SUT `thu2005/CSC13003_eshop` tại revision cố định
  `85af3ba875c88283615e22cb108f13e2fccaf0e9` → `npm ci` cho backend → cài `newman@6.2.1`, `newman-reporter-htmlextra@1.23.1` →
  `run-suite.js` → ghi job summary → upload artifact `hw06-newman-<run id>`.
- **Database mới mỗi lần chạy:** bản sao backend không kèm `database.sqlite`; SUT tự tạo khi khởi động. Không cache hay upload database.
- **Không lưu secret:** credential seed được đọc từ mã SUT lúc chạy, mật khẩu đăng ký sinh ngẫu nhiên, và được `::add-mask::`.
- **Header:** mọi request mang `X-Student-Id: 23120170`; JSON đã làm sạch trong artifact ghi header theo từng request.

## 2. Các scope

| Scope | SUT | Case | Mục đích |
|---|---|---:|---|
| `fixed` | bản sao SUT đã áp bản vá trong `ci/sut-fixes.json` | 178 | pipeline hồi quy; xanh khi mọi lỗi đã được sửa |
| `full` | SUT gốc | 178 | kết quả kiểm thử thật: đỏ vì có lỗi |
| `baseline` | SUT gốc | 63–64 | mẫu có phạm vi dùng ở hai run đầu tiên (mục 5) |

Bản vá (`ci/sut-fixes.js`) chỉ áp lên bản sao trong `HW06/.runtime/`; repository SUT không bị sửa. Mỗi bug có công tắc riêng. Test case,
oracle và assertion giữ nguyên giữa `full` và `fixed`.

## 3. Hai run mẫu

| | Run A — toàn bộ pass | Run B — một case fail |
|---|---|---|
| Commit | `3460f37` | `1cd5513` |
| Khác biệt | — | bỏ một dòng `BUG-FR01-005:blank-name` trong `ci/sut-fixes.json` |
| Kỳ vọng | 178 case, 0 assertion fail | `TC-FR01-008` fail, các case khác không đổi |
| Chạy thử cục bộ (Windows) | FR-01 54 PASS + 1 INCOMPLETE; FR-09 41 PASS, 16 CAPTURED, 1 INCOMPLETE; FR-17 47 PASS, 17 CAPTURED, 1 INCOMPLETE | 1 FAIL (`TC-FR01-008`), 1 assertion |
| Link run GitHub | **CHỜ PUSH** | **CHỜ PUSH** |
| Ảnh chụp | **CHỜ PUSH** | **CHỜ PUSH** |

**Giới hạn cần đọc cùng kết quả:** ba phần kiểm tra hiển thị UI (`TC-FR01-041`, `TC-FR09-047`, `TC-FR17-052`) không được tự động hóa.
Pipeline bỏ đúng assertion "chờ bằng chứng UI", vẫn chạy mọi request và assertion API, và ghi ba case là `INCOMPLETE`. `CAPTURED` là
case thăm dò không có verdict.

## 4. Cách đẩy hai run

Push từng commit, chờ run trước xong rồi mới push tiếp:

```bash
git push origin 3460f37:main
git push origin 1cd5513:main
git push origin main
```

## 5. Hai run đầu tiên (mẫu có phạm vi, đã thay thế)

| | Run | Run |
|---|---|---|
| Link | [47693514118](https://github.com/thu2005/Software-testing/actions/runs/47693514118) | [47749489989](https://github.com/thu2005/Software-testing/actions/runs/47749489989) |
| Commit | `de25076` | `18a9bcc` (gồm `923e083`) |
| Kết quả | success, 63 PASS | failure, 63 PASS và 1 FAIL (`TC-FR09-029`) |
| Ảnh | `reports/screenshots/ci-run-a-47693514118.png` | `reports/screenshots/ci-run-b-47749489989.png` |

Hai run này chạy scope `baseline` (không phải toàn bộ case) nên được thay bằng mẫu ở mục 3. Chiến lược ban đầu: `reports/ci-run-strategy.md`.

## 6. Kết quả toàn bộ suite trên SUT gốc

178 case: 66 PASS / 77 FAIL / 33 CAPTURED / 2 INCOMPLETE, 11 bug. Lần chạy tự động ghi 76 FAIL và 3 INCOMPLETE; `TC-FR01-041` chuyển
sang FAIL sau kiểm tra UI. Xem `newman/reports/full-suite/` và `reports/m5-full-suite-summary.md`. Chạy lại ngày 07/12/2026 sau khi thêm
scope `fixed`: kết quả tự động không lệch case nào.

## 7. Run phát sinh

Sau run B, mọi push chạm `HW06/ci/**` hoặc `HW06/api-tests/**` sẽ chạy lại và đỏ với đúng case `TC-FR01-008`. Các run đó không tính là mẫu.
