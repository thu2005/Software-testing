# HW06 — Báo cáo kiểm thử API

**Sinh viên:** Nguyễn Đoàn Xuân Thu — **MSSV:** 23120170 — **Ngày báo cáo:** 07/12/2026

- Repository kiểm thử (collection, script, báo cáo): <https://github.com/thu2005/Software-testing> (thư mục `HW06/`)
- Repository SUT dùng để chạy và lập GitHub Issue: <https://github.com/thu2005/CSC13003_eshop>
- Revision SUT được kiểm thử: `85af3ba875c88283615e22cb108f13e2fccaf0e9`
- Video demo Agent Skill: <https://youtu.be/saYfuxy3Ddc>

## 1. Phạm vi

| Pool | Yêu cầu | Endpoint |
|---|---|---|
| A | FR-01 Đăng ký tài khoản | `POST /api/register` |
| B | FR-09 Mã giảm giá | `POST /api/apply-coupon` |
| C | FR-17 Quản lý mã giảm giá | `POST /api/admin/coupons` |

Sinh viên xác nhận ngày 04/12/2026 rằng bộ ba này không trùng với thành viên khác trong nhóm (`reports/m1-scope-traceability.md`).
Với FR-17, endpoint được kiểm thử là tạo coupon; xem danh sách và xóa chỉ dùng để xác minh và dọn dữ liệu.

## 2. Phương pháp

### 2.1 Quy tắc oracle

- Kết quả mong đợi chỉ lấy từ `README.md` (FR và SEC-01–SEC-07) và `api_specification.md`. Mã nguồn backend không được dùng làm oracle.
- Khi tài liệu không quy định status hoặc schema: thành công = phản hồi không lỗi kèm body, công thức hoặc dữ liệu được lưu đúng tài liệu;
  từ chối = status khác 2xx, không có trường thành công và không có tác dụng phụ.
- Hành vi tài liệu không định nghĩa là case thăm dò: chỉ ghi lại, không tự động thành bug.

### 2.2 Cô lập dữ liệu

Backend xóa và seed lại database khi khởi động, nên không bao giờ chạy từ bản làm việc gốc. Mỗi lần chạy dùng một bản sao backend trong
`HW06/.runtime/` với database mới (`reports/isolation-plan.md` và các run manifest).

### 2.3 Quy trình cho từng API

Đọc contract → phân vùng miền → ánh xạ bảo mật → schema → trạng thái → audit → bổ sung case → thực thi → phân loại bug.
Các lượt prompt/output đã ghi lại nằm trong `reports/prompt-log.md`; các tương tác được đánh giá nằm trong AI Audit Report (phụ lục).
AI có tham gia soạn nháp và định dạng ở nhiều bước, kể cả tài liệu audit và case bổ sung (xem mục 9).

### 2.4 Thực thi

Postman collection được sinh từ dữ liệu case đã duyệt, chạy bằng Newman 6.2.1 (reporter console, JSON, HTML), mỗi test case là một
iteration dữ liệu. Mọi request mang header `X-Student-Id: 23120170`; hostname `127.0.0.1`.

Kết quả case: **PASS** (mọi assertion quyết định đều đạt), **FAIL** (một kỳ vọng có căn cứ yêu cầu không được đáp ứng), **CAPTURED**
(thăm dò, chỉ ghi hành vi), **INCOMPLETE** (cần bằng chứng ngoài API và chưa có verdict).

## 3. Kết quả trên SUT gốc

| API | AI sinh | Bổ sung | Đã chạy | PASS | FAIL | CAPTURED | INCOMPLETE | Bug |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-01 | 50 | 5 | 55 | 26 | 29 | 0 | 0 | 4 |
| FR-09 | 51 | 7 | 58 | 22 | 20 | 16 | 0 | 4 |
| FR-17 | 59 | 6 | 65 | 20 | 28 | 17 | 0 | 3 |
| **Tổng** | **160** | **18** | **178** | **68** | **77** | **33** | **0** | **11** |

| API | Audit case AI (VALID / INVALID / INCOMPLETE) | Request Newman | Assertion | Assertion fail |
|---|---|---:|---:|---:|
| FR-01 | 33 / 3 / 14 | 283 | 651 | 27 |
| FR-09 | 34 / 2 / 15 | 915 | 856 | 53 |
| FR-17 | 41 / 1 / 17 | 757 | 762 | 88 |

Lưu ý khi đọc số liệu:

- FR-01 không có kết quả `CAPTURED`: 14 case thăm dò được tính là PASS vì không có assertion nào fail. Vì vậy số PASS của FR-01 không so
  trực tiếp được với hai API còn lại.
- Newman ghi `TC-FR01-041` là `INCOMPLETE`. Kiểm tra UI sau đó cho thấy lỗi, nên kết quả cuối là `FAIL` (`BUG-FR01-008`). File Newman
  gốc giữ kết quả tự động (FR-01: 28 FAIL / 1 INCOMPLETE).
- Tương tự, Newman ghi `TC-FR09-047` và `TC-FR17-052` là `INCOMPLETE`; sau kiểm tra UI thủ công cả hai là `PASS`.
- Lỗi của `TC-FR01-038` (kiểm tra lưu trữ) và `TC-FR01-051` (đồng thời) đến từ adapter ngoài, không phải assertion Newman.
- Tổng request bao gồm các lời gọi `pm.sendRequest` để tạo fixture, xác minh và dọn dữ liệu.

## 4. Quy trình từng API

### 4.1 FR-01 — `POST /api/register`

- **Contract:** `name`, `email`, `password`; thành công trả 200 kèm `message` và `id` kiểu số. README yêu cầu xác nhận mật khẩu nhưng
  đặc tả API không đặt tên trường này.
- **Sinh case:** phân vùng miền cho từng trường và khoảng trống về xác nhận mật khẩu; SEC-01, SEC-04 (liên tầng), SEC-05; schema phản
  hồi; trạng thái trùng và gửi lại. SEC-02, 03, 06, 07 ghi N/A kèm lý do.
- **Case bổ sung (051–055):** đăng ký đồng thời cùng email, mật khẩu đúng biên có `&`, mật khẩu chứa ký tự SQL rồi đăng nhập lại, client
  tự gửi `id`, tính đúng đắn của `id` trả về.
- **File:** `test-cases/fr01/`, `newman/reports/fr01/`, `reports/m2-execution-summary.md`.

### 4.2 FR-09 — `POST /api/apply-coupon`

- **Contract:** điều kiện C1–C5, công thức percent và fixed; body ví dụ có `user_id` trong khi C4 yêu cầu JWT hợp lệ.
- **Sinh case:** phân vùng cho `code`, `total_amount`, `user_id`; SEC-02, SEC-05, SEC-04 (liên tầng); schema phản hồi; vòng đời lượt dùng
  cho C5. Bản nháp đầu dùng "status khác 200" làm oracle và đã được sửa khi review.
- **Case bổ sung (052–058):** đúng ngưỡng tối thiểu của coupon fixed, chuyển trạng thái lượt dùng, gửi lại, apply bị từ chối không có
  tác dụng phụ, chữ ký giả và `alg: none`, lỗi hình dạng request, biên ngày hết hạn.
- **File:** `test-cases/fr09/`, `newman/reports/fr09/`, `reports/m3-execution-summary.md`.

### 4.3 FR-17 — `POST /api/admin/coupons`

- **Contract:** sáu trường bắt buộc, chỉ admin; hình dạng phản hồi thành công và lỗi không được mô tả, nên xác minh dữ liệu lưu qua
  `GET /api/coupons`.
- **Sinh case:** phân vùng cho cả sáu trường; SEC-02, SEC-03, SEC-05, SEC-04 (liên tầng); schema dữ liệu lưu; trùng mã, xóa rồi tạo lại,
  tạo bị từ chối.
- **Case bổ sung (060–065):** tạo trùng mã đồng thời, biên `expired_at`, giá trị đã lưu được apply-coupon sử dụng,
  `max_uses_per_user` số lớn, client tự khai role admin, coupon sẵn có không bị thay đổi.
- **File:** `test-cases/fr17/`, `newman/reports/fr17/`, `reports/m4-execution-summary.md`.

## 5. Bug

| Bug | Mô tả | Yêu cầu | Severity / Priority | Issue |
|---|---|---|---|---|
| BUG-FR01-005 | Chấp nhận trường tài khoản thiếu hoặc sai | FR-01 | Major / P1 | [#66](https://github.com/thu2005/CSC13003_eshop/issues/66) |
| BUG-FR01-006 | Email không duy nhất khi gửi lại hoặc đồng thời | FR-01 | Major / P1 | [#67](https://github.com/thu2005/CSC13003_eshop/issues/67) |
| BUG-FR01-007 | Mật khẩu lưu dạng plaintext | SEC-01 | Critical / P0 | [#68](https://github.com/thu2005/CSC13003_eshop/issues/68) |
| BUG-FR01-008 | Tên đăng ký được render thành HTML ở header web | SEC-04 | Major / P2 | [#76](https://github.com/thu2005/CSC13003_eshop/issues/76) |
| BUG-FR09-001 | Sai công thức giảm giá percent | FR-09 | Critical / P0 | [#69](https://github.com/thu2005/CSC13003_eshop/issues/69) |
| BUG-FR09-002 | Tổng đơn bằng đúng ngưỡng bị từ chối | FR-09 C3 | Major / P2 | [#70](https://github.com/thu2005/CSC13003_eshop/issues/70) |
| BUG-FR09-003 | Không kiểm tra JWT | FR-09 C4, SEC-02 | Critical / P1 | [#71](https://github.com/thu2005/CSC13003_eshop/issues/71) |
| BUG-FR09-004 | Giới hạn lượt dùng theo `user_id` trong body | FR-09 C5, SEC-02 | Major / P1 | [#72](https://github.com/thu2005/CSC13003_eshop/issues/72) |
| BUG-FR17-001 | Chấp nhận trường bắt buộc thiếu hoặc null | FR-17 | Major / P1 | [#73](https://github.com/thu2005/CSC13003_eshop/issues/73) |
| BUG-FR17-002 | Chấp nhận giá trị sai kiểu hoặc ngoài miền | FR-17 | Major / P1 | [#74](https://github.com/thu2005/CSC13003_eshop/issues/74) |
| BUG-FR17-003 | User thường tạo được coupon (liên quan #65) | FR-12, SEC-03 | Critical / P1 | [#75](https://github.com/thu2005/CSC13003_eshop/issues/75) |

Báo cáo đầy đủ: `bug-reports/`. Ảnh lỗi: `reports/screenshots/BUG-*.png` và `TC-FR01-041-web-header-xss-name.png`. Ảnh trang GitHub
Issue: `reports/screenshots/github-issue-66.png` đến `github-issue-76.png`.

## 6. Tính năng Postman và Newman đã dùng

Collection, pre-request và test script cấp collection, environment, biến collection, chạy theo file dữ liệu, script theo request,
`pm.sendRequest`, Newman CLI với reporter `cli`/`json`/`htmlextra`, và Newman trong CI. Không dùng monitor, mock server hay cloud
workspace. Bằng chứng từng tính năng: `reports/postman-features.md`.

Bằng chứng header (Postman Console): `reports/screenshots/m1-student-header.png`, `m3-fr09-student-header.png`,
`m4-fr17-student-header.png`.

## 7. CI/CD

Workflow GitHub Actions `.github/workflows/hw06-api-tests.yml` tạo workspace và database SUT mới trong mỗi job, chạy Newman và tải báo
cáo lên artifact. Chi tiết: `reports/cicd-report.md`.

SUT gốc có 11 lỗi nên không thể cho toàn bộ case xanh mà không đổi oracle. Vì vậy pipeline áp bản vá lỗi (`ci/sut-fixes.js`) lên **bản
sao** SUT trong job, rồi chạy đủ 178 case với nguyên bộ assertion. SUT gốc và kết quả ở mục 3 không đổi.

| | Run A — toàn bộ pass | Run B — một case fail |
|---|---|---|
| Commit | `3460f37` | `1cd5513` (tắt đúng một công tắc vá lỗi: tên chỉ gồm khoảng trắng) |
| Kết quả kỳ vọng | 178 case, 0 assertion fail | đúng 1 case fail: `TC-FR01-008` |
| Chạy thử cục bộ | đạt đúng kỳ vọng | đạt đúng kỳ vọng |
| Kết quả trên GitHub | success, 0 assertion fail | failure, đúng 1 case fail |
| Link run | [47755425846](https://github.com/thu2005/Software-testing/actions/runs/47755425846) | [47755706610](https://github.com/thu2005/Software-testing/actions/runs/47755706610) |

Giới hạn: phần kiểm tra hiển thị UI của `TC-FR01-041`, `TC-FR09-047`, `TC-FR17-052` không được pipeline tự động hóa; request và
assertion API của ba case vẫn chạy, và pipeline ghi chúng là `INCOMPLETE`. Verdict cuối theo kiểm tra UI thủ công: `041` FAIL,
`047` và `052` PASS.

![Run A: toàn bộ pass](screenshots/ci-fixed-run-a-47755425846.png)

![Run B: một case fail](screenshots/ci-fixed-run-b-47755706610.png)

## 8. Bộ sinh test dùng AI

Sơ đồ do sinh viên tự vẽ; pseudocode ở `reports/test-generator-design.md`; skill tái sử dụng ở
`.agents/skills/api-test-generator/SKILL.md`; video demo: <https://youtu.be/saYfuxy3Ddc>.

![Sơ đồ bộ sinh test](../diagrams/test-generator.png)

## 9. Việc sử dụng AI

Công cụ AI: OpenAI Codex và Claude Code. Công việc: lập kế hoạch, soạn contract, sinh test case, soạn nháp và định dạng tài liệu audit và
case bổ sung, viết script Postman/Newman và thực thi, soạn bug report và issue, chụp một số ảnh, cấu hình CI, viết bản vá cho CI, viết
báo cáo. Phần review, quyết định và chỉnh sửa của sinh viên nằm trong tài liệu audit và AI Audit Report. AI Critique: `reports/ai-critique.md`.

## 10. Hạn chế

- Run "toàn bộ pass" chạy trên bản sao SUT đã vá, không phải SUT gốc (mục 7).
- `TC-FR09-047` và `TC-FR17-052` (SEC-04) là PASS trong phạm vi UI đã kiểm tra (web Checkout, danh sách coupon của admin); ứng dụng
  mobile chưa được chạy.
- Status và schema lỗi không được đặc tả nên không assert chính xác.
- Case đồng thời dùng hai request gần như cùng lúc, không phải load hay stress test.
- `BUG-FR01-008`: chưa kiểm tra việc thực thi script qua markup khác và ảnh hưởng tới người dùng khác.
- Chưa chuyển đặc tả API sang OpenAPI (mục tùy chọn).

## 11. Lịch sử Git

Mỗi API có commit riêng cho sinh case, audit, bổ sung và thực thi; log đầy đủ ở `git-log.txt`.

| API | Sinh case | Audit | Bổ sung | Thực thi |
|---|---|---|---|---|
| FR-01 | `a7a72ba` | `6b778d5` | `d3f0bea` | `0f9be3e` |
| FR-09 | `bdf3aa7` | `96775c2` | `2238b4f` | `f864707` |
| FR-17 | `1092d4d` | `d568914` | `d8ecdcd` | `8d63b39` |
