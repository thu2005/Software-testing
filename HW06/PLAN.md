# Kế hoạch thực hiện HW06 — API Testing

## 1. Scope đã chốt ở mức kế hoạch

- Đề bài: `2026.HW06.API Testing_En.pdf`.
- SUT: `CSC13003-eshop/` tại `http://localhost:3000`.
- Nơi chứa deliverable: `Software-testing/HW06/`.
- Công cụ thực thi chính: Postman + Newman; CI/CD dùng GitHub Actions.
- Sinh viên: Nguyễn Đoàn Xuân Thu — MSSV `23120170`.
- Mỗi request được thực thi phải có header `X-Student-Id: 23120170`.
- Mỗi API phải có tối thiểu 35 test case do AI sinh, 100% được sinh viên audit, và tối
  thiểu 5 test case mới do sinh viên tự bổ sung.

### Bộ ba API đã chọn

| Pool | API đã chọn trong repo | Requirement | Trọng tâm chính |
|---|---|---|---|
| A | `POST /api/register` | FR-01 | domain name/email/password, duplicate account, password security, schema |
| B | `POST /api/apply-coupon` | FR-09 | năm điều kiện coupon, boundary, discount math, auth/usage state, schema |
| C | `POST /api/admin/coupons` | FR-17 | validation sáu trường, unique code, admin role, injection/XSS, create/verify/cleanup |

Bộ ba trên đã được chuẩn hóa theo route hiện có trong `api_specification.md` và `backend/server.js`.
Đây là ba endpoint canonical phải dùng trong contract, Postman collection, Newman data, report và
traceability. Bộ ba tạo ba loại rủi ro khác nhau và đủ chiều sâu để đạt số lượng case mà không padding.
M1 vẫn phải lưu xác nhận không trùng bộ ba của thành viên khác theo yêu cầu đề bài.

### Nguồn oracle và ranh giới kiểm thử

- Expected result lấy từ `CSC13003-eshop/README.md`,
  `CSC13003-eshop/api_specification.md` và SEC-01–SEC-07; chi tiết không được đặc tả phải ghi
  `unspecified` hoặc `INCOMPLETE`, không tự đoán status/schema.
- Source code chỉ dùng để hiểu cách dựng fixture, cleanup và chẩn đoán sau khi test fail; hành vi
  hiện tại của source không được biến thành expected result.
- Không sửa SUT để làm test pass. Không biến constraint chưa được README/API spec quy định thành
  oracle. Case vẫn có thể giữ để khám phá, nhưng phải gắn `Exploratory` và audit `INCOMPLETE`; chỉ
  report bug khi expected behavior có requirement rõ.

### Database isolation — precondition bắt buộc trước M1 smoke test

`backend/database.js` gọi `initDatabase()` ngay khi server khởi động và lần lượt `DROP TABLE` rồi seed
lại database. Vì vậy **không được chạy backend trực tiếp từ working copy `CSC13003-eshop/`**, kể cả
chỉ để smoke-test. File `backend/database.sqlite` hiện còn có thay đổi cục bộ và phải được xem là dữ
liệu cần bảo vệ.

Ưu tiên chạy SUT trong một disposable workspace được tạo từ đúng source revision, với một bản
`backend/database.sqlite` riêng. Lưu path, source revision/checksum và database path vào run manifest;
mọi start/restart server chỉ diễn ra trong workspace này. Nếu buộc phải chạy trên working copy thì phải
dùng đúng quy trình sau, có human confirmation ở từng điểm:

1. Dừng và xác nhận không còn process backend nào giữ database.
2. Tạo backup byte-for-byte của `database.sqlite`, lưu checksum và đường dẫn backup ngoài
   `CSC13003-eshop/backend/`.
3. Chạy smoke/test, chấp nhận rằng startup sẽ drop/seed database đang dùng.
4. Dừng server hoàn toàn trước khi restore.
5. Restore đúng file backup, tính lại checksum và xác nhận khớp checksum ban đầu.

Nếu thiếu bất kỳ bằng chứng nào ở trên thì không được chạy M1. CI luôn dùng clean checkout/ephemeral
workspace và database mới do job tạo; không copy, cache, upload hoặc reuse database từ working copy.
- Tách hoàn toàn `Expected (requirement)` khỏi `Actual (execution)` trong test case, audit và bug report.

## 2. Nguyên tắc thực hiện

- Chạy pipeline theo từng API: parse contract → partition từng parameter → security → schema →
  state → human audit → student extension → execute. Không dùng một prompt chung để sinh cả ba suite.
- Mỗi case phải kiểm tra một rủi ro riêng, có requirement, precondition, input, status/body/schema
  oracle, setup/cleanup và ID ổn định; không dùng Cartesian product chỉ để tăng số lượng.
- Tách case normative khỏi exploratory. Các constraint như `percent <= 100`, ngày hết hạn khi tạo phải
  ở tương lai, discount không làm `final_amount` âm, hoặc numeric field bắt buộc integer chỉ là
  exploratory/`INCOMPLETE` nếu tài liệu không quy định; failure của chúng không tự động là bug.
- Verdict `VALID`, `INVALID`, `INCOMPLETE`, reasoning và student fix là kết luận của sinh viên sau
  khi đối chiếu tài liệu và evidence; AI không tự duyệt output của chính nó.
- Prompt/output dùng cho bài phải được ghi nguyên văn theo thời gian thực vào `reports/prompt-log.md`.
  Interaction tạo hoặc đổi artifact/decision còn phải có entry tương ứng trong
  `reports/ai-audit-report.md` sau khi sinh viên review.
- Postman/Newman chỉ ghi kết quả thực sau execution. Không tạo trước pass/fail, hostname, screenshot,
  console output, CI URL, issue URL hoặc timestamp.
- Test có state hoặc ghi dữ liệu phải dùng fixture riêng, ID động, verification request và cleanup.
  Nếu setup fail thì case phụ thuộc phải fail/skip rõ ràng, không được báo false pass.
- Bug chỉ được lập khi expectation có nguồn, auth/header đúng, fixture đúng, tái hiện được và đã loại
  trừ lỗi test/harness. GitHub Issue là thao tác bên ngoài, chỉ tạo sau khi sinh viên duyệt payload.
- Commit theo các bước có ý nghĩa mà đề yêu cầu; không commit theo từng prompt nhỏ, không amend/backdate.
  Agent không tự push, tạo issue hoặc đóng gói ZIP nếu chưa được yêu cầu rõ ràng.

## 3. Cấu trúc output dự kiến

```text
HW06/
├── PLAN.md
├── README.md
├── .agents/skills/
│   ├── api-test-generator/SKILL.md
│   ├── ai-audit-log/SKILL.md
│   ├── prompt-log/SKILL.md
│   └── bug-report/SKILL.md
├── api-tests/
│   ├── collections/
│   ├── environments/
│   ├── data/{fr01,fr09,fr17}/
│   ├── scripts/
│   └── schemas/
├── test-cases/
│   ├── fr01/{contract.md,ai-generated.md,audit.md,student-added.md,fr01-cases.json}
│   ├── fr09/{contract.md,ai-generated.md,audit.md,student-added.md,fr09-cases.json}
│   ├── fr17/{contract.md,ai-generated.md,audit.md,student-added.md,fr17-cases.json}
│   └── HW06-test-cases.xlsx
├── newman/
│   ├── reports/{fr01,fr09,fr17,full-suite}/
│   └── console/
├── bug-reports/
│   └── screenshots/
├── diagrams/
│   ├── test-generator.drawio
│   └── test-generator.png
├── ci/
│   ├── workflow-source.yml
│   └── evidence/
├── reports/
│   ├── main-report.md
│   ├── main-report.pdf
│   ├── prompt-log.md
│   ├── ai-audit-report.{md,pdf}
│   ├── ai-critique.{md,pdf}
│   ├── test-generator-design.md
│   ├── cicd-report.md
│   ├── ci-run-strategy.md
│   ├── test-summary.md
│   └── screenshots/
└── git-log.txt
```

GitHub Actions chỉ nhận workflow từ `.github/workflows/` ở root repository. Vì vậy bản nguồn và mọi
evidence vẫn giữ trong `HW06/ci/`; đến M5 cần một integration entrypoint
`Software-testing/.github/workflows/hw06-api-tests.yml`. Đây là ngoại lệ kỹ thuật duy nhất nằm ngoài
`HW06/`, và chỉ tạo sau khi sinh viên xác nhận. Nếu bắt buộc tuyệt đối không tạo file ngoài `HW06/`
thì CI không thể chạy thật trên GitHub Actions.

Không tạo placeholder giả cho Newman HTML, screenshot, Excel, PDF, video hoặc GitHub links. Các file
đó chỉ xuất hiện khi có nội dung/evidence thật.

## 4. Các đợt thực hiện

### M1 — Chốt API, baseline, contract và thiết kế generator

**Trạng thái:** Hoàn thành ngày 04/12/2026. Disposable isolation, baseline, ba contract,
collection/environment skeleton, Newman smoke (8 request, 19 assertion, 0 failure), cleanup và evidence
đã hoàn tất. Sinh viên đã xác nhận API non-duplication, review contract/pseudocode, chụp Postman Console
screenshot, tự vẽ/export diagram và chốt AI Audit verdict `INCOMPLETE` cho output AI ban đầu.

**Mục tiêu:** khóa scope và tạo nền dùng chung đủ chắc để ba đợt API sau không phải làm lại harness.

- Trước mọi lệnh start backend, chọn và ghi nhận isolation mode. Mặc định tạo disposable SUT workspace
  và database riêng; nếu dùng backup/restore fallback thì phải hoàn tất đủ năm bước và checksum.
- Ghi bộ ba endpoint canonical đã chọn và xác nhận không trùng thành viên khác:
  `POST /api/register`, `POST /api/apply-coupon`, `POST /api/admin/coupons`.
- Đọc contract/FR/SEC cho từng API, lập ba `contract.md` gồm parameter, auth/role, precondition,
  success/error schema, side effect, verification và cleanup; mọi khoảng trống ghi `unspecified`.
- Ghi environment baseline: SUT commit/caveat về working tree, Node/Postman/Newman/OS, base URL,
  tài khoản/role fixture, disposable workspace path, database path/checksum và isolation evidence.
- Tạo collection/environment skeleton, collection-level pre-request script gắn
  `X-Student-Id: 23120170`, token variables, common assertion helpers và quy ước ID case.
- Smoke-test tối thiểu một request cho mỗi API để xác nhận endpoint/fixture có thể chạy; chưa dùng
  smoke result làm bằng chứng cho full suite.
- Sinh viên tự quyết định kiến trúc và tự vẽ `test-generator.drawio/png`. AI chỉ được review diagram.
  Viết pseudocode trong `reports/test-generator-design.md`; đối chiếu và chỉnh skill
  `api-test-generator` để pipeline thực sự khớp thiết kế.

**Quality gate:** isolation evidence hoàn tất trước lần start đầu tiên; không process nào chạy từ
working copy; ba API đã được xác nhận không trùng; contract không có oracle tự bịa; smoke kết nối được;
header script nhìn thấy trong Postman Console; fixture/cleanup không phá dữ liệu sẵn có; diagram do
sinh viên tự vẽ.

**Output hoàn tất đợt:** selection/traceability table, 3 contract file, environment baseline,
disposable-workspace/run manifest + isolation evidence, collection skeleton, header evidence thật,
generator diagram + pseudocode bản đầu và data-isolation plan.

**Commit có ý nghĩa:** baseline/contract và generator design; không tách commit theo từng lần hỏi AI.

### M2 — Full pipeline API Pool A: FR-01 Account Registration

**Trạng thái:** Stage 1–7 và disposable execution hoàn thành ngày 06/12/2026: 50 AI-generated case đã
được human audit, 5 student-added case đã tích hợp, và đủ 55 case đã chạy. Newman ghi 283 request,
651 assertion, 27 assertion failure; kết quả case tổng hợp là 26 PASS, 28 FAIL và 1 INCOMPLETE. Sau kiểm tra UI thủ công, `TC-FR01-041` chuyển sang FAIL (`BUG-FR01-008`): 26 PASS, 29 FAIL, 0 INCOMPLETE.
Ba bug report có evidence thật, screenshot do sinh viên chụp và GitHub Issue URL thật đã được tạo. Sinh viên
đã chốt verdict audit `INCOMPLETE`; verdict này là human-only, không do AI tự tạo hoặc tự chốt.

**Mục tiêu:** hoàn thành trọn gói một API đầu tiên và dùng kết quả để ổn định template chung.

- Chạy 7 stage của `api-test-generator` bằng nhiều prompt nhỏ: parse contract; partition riêng cho
  `name`, `email`, `password`; security; schema; account creation/duplicate/reuse state.
- Ghi rõ contract mismatch: FR-01 trong README yêu cầu trường xác nhận mật khẩu, nhưng API spec của
  `POST /api/register` chỉ định `name`, `email`, `password` và không đặt tên field xác nhận. Ở API layer,
  normative cases chỉ dùng ba field đã document; không tự giả định `confirmPassword` hay tên khác.
  Các request thử field xác nhận/mismatch chỉ được gắn `Exploratory`/`INCOMPLETE` cho tới khi có contract
  rõ, và gap README ↔ API spec phải xuất hiện trong report.
- Sinh ít nhất 35 case khác nhau trong `ai-generated.md` và data JSON hợp lệ cho Newman.
- Sinh viên audit 100% case, ghi verdict/reasoning/fix; sau đó tự thêm ít nhất 5 case mới, ưu tiên
  Unicode/whitespace name, email canonicalization, concurrent duplicate registration, plaintext
  password risk theo SEC-01, sensitive-field exposure và persistence/login verification.
- Implement Postman scripts/assertions, chạy Newman, lưu console + HTML report và đối chiếu tổng case.
- Mỗi case tạo account phải dùng email duy nhất hoặc fixture có chủ đích; ghi ID động, triage failure,
  chỉ lập bug Markdown/issue proposal cho defect thật và cleanup toàn bộ test account có thể xóa an toàn.
- Cập nhật sheet FR-01 trong Excel, prompt log và AI audit ngay trong đợt, không dồn cuối bài.

**Quality gate:** `AI >= 35`, `Student >= 5`, audit đủ 100%, JSON/collection parse được, mọi request có
student header, execution count khớp test inventory, mismatch confirm-password được trace rõ, test
account được kiểm soát/cleanup và mọi claim có evidence thật.

**Output hoàn tất đợt:** bộ case/audit/data FR-01, collection folder chạy được, Newman HTML/console,
Excel sheet FR-01, account fixture/cleanup manifest, bug report/evidence nếu có và các log AI tương ứng.

**Commit bắt buộc theo đề:** generation → audit → extension → execution/bug evidence (4 commit có
phạm vi rõ ràng, không gộp lịch sử giả sau cùng).

### M3 — Full pipeline API Pool B: FR-09 Apply Discount Coupon

**Trạng thái:** Stage 1–7 và disposable execution hoàn thành ngày 07/12/2026: 51 AI-generated case đã được human audit, 7 student-added case đã tích hợp, đủ 58 case đã chạy. Newman ghi 915 request, 856 assertion, 53 assertion failure; kết quả case: 21 PASS, 20 FAIL, 16 CAPTURED (exploratory), 1 INCOMPLETE. Bốn bug report cục bộ `BUG-FR09-001`–`004`; screenshot và GitHub Issue #69–#72 đã hoàn tất; AI Audit Entry #5 chốt `INCOMPLETE`; Sau kiểm tra UI, `TC-FR09-047` là PASS: 22 PASS, 20 FAIL, 16 CAPTURED, 0 INCOMPLETE.

**Mục tiêu:** kiểm thử đủ năm điều kiện áp dụng coupon, công thức giảm giá và usage state bằng fixture
độc lập.

- Parse contract cho `POST /api/apply-coupon`; lập ma trận C1 tồn tại/active, C2 expiry,
  C3 `total_amount >= min_order_amount`, C4 JWT hợp lệ và C5 per-user usage limit.
- Partition riêng `code`, `total_amount`, `user_id`; bao phủ percent/fixed formula, exact-boundary,
  expired/inactive/unknown code, missing/malformed/expired JWT, user identity spoofing và schema.
- Sinh ít nhất 35 case; expected phải trích FR-09/SEC, không lấy từ hành vi source. Chi tiết auth/status
  không có trong API spec phải được đánh dấu thiếu oracle thay vì tự suy đoán.
- Sinh viên audit 100% và thêm ít nhất 5 case mới, ưu tiên exact minimum, usage at/under/over limit,
  replay, negative final amount/cap, `user_id` khác token và verify usage không đổi khi apply bị reject.
- Mô hình lifecycle đúng: `POST /api/apply-coupon` chỉ đọc usage hiện có và tính discount; nó không
  tăng usage. Usage chỉ được ghi bởi `POST /api/coupon-usage` sau checkout. Case C5 phải seed số usage
  có chủ đích qua endpoint này với đúng auth, hoặc qua fixture trực tiếp chỉ trong isolated database;
  phải snapshot/count trước và sau. Không assert apply thành công làm usage tăng.
- Dùng coupon/user/usage fixture riêng cho từng nhóm case; cleanup theo manifest, không để thứ tự runner
  hoặc seed coupon đã dùng làm thay đổi expected của case sau.
- Vẫn chạy C4 JWT và `user_id` khác identity trong token theo FR-09. Route hiện tại thiếu auth không
  được dùng để hạ expected; nếu bypass tái hiện với setup đúng thì triage như defect thật.
- `negative final_amount`/discount cap là exploratory nếu tài liệu không quy định floor/cap; không tạo
  bug chỉ từ kết quả này.
- Chạy Newman, lưu evidence, phân loại failure và lập bug/issue proposal nếu tái hiện được.
- Cập nhật Excel, prompt log và AI audit trong cùng đợt.

**Quality gate:** `AI >= 35`, `Student >= 5`, audit đủ 100%; cả C1–C5 và hai công thức có oracle;
usage được seed/đếm theo lifecycle thật; apply không bị assert sai là tăng usage; C4/spoofing được chạy;
boundary/usage state được verify; rerun ổn định; không còn coupon usage rác ngoài manifest.

**Output hoàn tất đợt:** bộ case/audit/data FR-09, C1–C5 + discount formula matrix,
coupon/user/usage fixture và cleanup scripts, Postman/Newman evidence, Excel sheet FR-09, bug evidence
nếu có và log AI.

**Commit bắt buộc theo đề:** generation → audit → extension → execution/bug evidence.

### M4 — Full pipeline API Pool C: FR-17 Create Admin Coupon

**Trạng thái:** Stage 1–7 và disposable execution hoàn thành ngày 07/12/2026: 59 AI-generated case đã được human audit, 6 student-added case đã tích hợp, đủ 65 case đã chạy. Newman ghi 757 request, 762 assertion, 88 assertion failure; kết quả case: 19 PASS, 28 FAIL, 17 CAPTURED (exploratory), 1 INCOMPLETE. Ba bug report cục bộ `BUG-FR17-001`–`003`; screenshot và GitHub Issue #73–#75 đã hoàn tất; AI Audit Entry #6–#7 chốt `INCOMPLETE`; Sau kiểm tra UI, `TC-FR17-052` là PASS: 20 PASS, 28 FAIL, 17 CAPTURED, 0 INCOMPLETE.

**Mục tiêu:** hoàn thành API tạo coupon của admin, kiểm chứng validation, unique code, authorization và
vòng đời create → verify → delete.

- Parse contract cho `POST /api/admin/coupons`; partition riêng `code`, `type`,
  `discount_value`, `min_order_amount`, `expired_at`, `max_uses_per_user`.
- Sinh ít nhất 35 case bao phủ required/missing/null/wrong type/boundary, `percent`/`fixed`, unique code,
  date edge, missing/malformed/expired JWT, non-admin role, SEC-03/05, stored XSS và response schema.
- Mỗi successful create phải extract `id`, verify bằng `GET /api/coupons`, rồi cleanup đúng ID bằng
  `DELETE /api/admin/coupons/:id`; rejected create phải verify không có side effect.
- Sinh viên audit 100% và thêm ít nhất 5 case mới, ưu tiên duplicate under concurrency, percent vượt
  100, date/time boundary, max-use integer boundary, non-admin bypass và stored payload verification.
- Các case `percent > 100`, `expired_at` không ở tương lai và integer-only được giữ để khám phá nhưng
  phải gắn `Exploratory`/`INCOMPLETE`, vì FR-17 chỉ quy định discount dương, min >= 0 và max >= 1;
  không report bug nếu không có thêm requirement làm oracle.
- Chạy bằng code prefix riêng; thu ID động/before-after diff để cleanup chính xác; chạy Newman, lưu
  report và triage bug.
- Cập nhật Excel, prompt log và AI audit trong cùng đợt.

**Quality gate:** `AI >= 35`, `Student >= 5`, audit đủ 100%; admin/non-admin context đúng; boundary
normative và exploratory được phân loại đúng; create/reject side effect được verify; mọi test coupon
được cleanup.

**Output hoàn tất đợt:** bộ case/audit/data FR-17, validation/auth matrix, create/verify/delete tooling,
Postman/Newman evidence, Excel sheet FR-17, bug evidence nếu có và log AI.

**Commit bắt buộc theo đề:** generation → audit → extension → execution/bug evidence.

### M5 — Full-suite, CI/CD và hoàn thiện Agent Skill

**Trạng thái:** Phần kỹ thuật cục bộ hoàn thành ngày 07/12/2026: `ci-run-strategy.md` chốt trước sample commit; full suite cục bộ 178 case (1.955 request, 2.269 assertion, 168 failure; 66 PASS / 76 FAIL / 33 CAPTURED / 3 INCOMPLETE) khớp 0 khác biệt với M2–M4; workflow GitHub Actions (`.github/workflows/hw06-api-tests.yml`) và hai sample commit `de25076` (63 case pass) / `923e083` (+TC-FR09-029, đúng 1 case fail) đã tạo, rehearsal cục bộ đạt. Đã push; run A [47693514118] success (63 PASS), run B [47749489989] fail đúng 1 case `TC-FR09-029` (head `18a9bcc`, gồm `923e083`). Screenshot CI đã lưu trong `reports/screenshots/ci-run-*`; video demo skill: https://youtu.be/saYfuxy3Ddc. AI Audit Entry #8 chốt `INCOMPLETE`. Sau kiểm tra UI, `TC-FR01-041` là FAIL (`BUG-FR01-008`, issue #76): `TC-FR09-047` và `TC-FR17-052` là PASS: tổng cuối 68 PASS / 77 FAIL / 33 CAPTURED / 0 INCOMPLETE, 11 bug. **M5 đóng ngày 07/12/2026** (còn `git push`).

**Mục tiêu:** chứng minh suite chạy tích hợp, tái lập được trên CI và generator có thể tái sử dụng.

- Trước khi tạo sample commit/run, viết `reports/ci-run-strategy.md` dựa trên kết quả thật M2–M4.
  Decision phải ghi rõ collection/folder/data và số case chạy ở từng commit, cách xử lý genuine defect,
  và đâu là full requirement suite. Không được đổi expected, skip âm thầm, dùng `continue-on-error` để
  giả pass, hoặc đánh dấu known bug thành pass.
- Chuẩn hóa collection/environment/data; chạy full suite từ clean fixture bằng Newman CLI và tạo một
  report tổng trung thực, kể cả khi đỏ vì defect thật. Đối chiếu số generated/added/executed/passed/
  failed/bugs với ba milestone trước.
- Chứng minh các Postman feature thực sự dùng: collection, variables/environment, data-driven runner,
  scripts và CLI report; chỉ liệt kê monitor/mock/workspace nếu có evidence thật, không dùng cho đủ tên.
- Tạo workflow GitHub Actions trên clean checkout, để startup tạo database mới trong job, wait health,
  seed fixture, chạy Newman và upload artifact. Không cache/reuse `database.sqlite`; secret không
  hardcode trong collection, log hay workflow.
- Tạo hai sample commit/run theo decision đã ghi. Nếu có defect thật, ưu tiên dùng một commit đã xác
  minh pass trước khi thêm case requirement hợp lệ phát hiện defect, rồi commit kế tiếp cho thấy đúng
  một case đó fail; không sửa oracle để ép commit sau xanh. Nếu không có defect thật, dùng một
  `ci-demo` case/fixture được gắn nhãn rõ và tách khỏi final requirement suite để tạo run fail có kiểm
  soát. Nếu run pass chỉ chạy scoped subset thì phải gọi đúng là scoped sample, công khai số case và
  không mô tả nó là full-suite. Final full-suite result luôn được giữ và báo cáo trung thực.
- Dùng kinh nghiệm M2–M4 để review và hoàn thiện `api-test-generator` skill. Demo skill sinh case cho
  đúng một API, nhưng không dùng demo output thay cho case/evidence đã audit.
- Sinh viên cập nhật diagram tự vẽ nếu thiết kế đổi; AI chỉ review. Quay video demo và lưu YouTube link
  nếu thực hiện phần khuyến khích/Agent Skill evidence.

**Quality gate:** `ci-run-strategy.md` được chốt trước sample runs; local full-suite reproducible và
không che genuine failure; CI dùng database mới; artifact tải được; hai run URL thật có scope/count/
commit rõ ràng; nguyên nhân run fail được giải thích; skill output đúng contract; diagram vẫn là sản
phẩm tự vẽ.

**Output hoàn tất đợt:** consolidated collection/data/report, Postman feature evidence, workflow +
CI report + hai run evidence, Agent Skill hoàn thiện, diagram/pseudocode final và demo link nếu có.

### M6 — Báo cáo, critique, audit và submission preflight

**Trạng thái:** Tài liệu đã dựng ngày 07/12/2026 (README, main report + PDF, test summary, AI audit PDF, git log, preflight: `reports/submission-preflight.md`). AI critique đã có; hai run CI mới (47755425846 pass, 47755706610 fail một case) đã ghi. Self-assessment đã điền (100/100). **Còn lại:** rà AI audit cho các lượt CI fix/M6, push, ZIP.

**Mục tiêu:** tạo submission tự nhất quán, truy ngược được và không thiếu tài liệu bắt buộc.

- Hoàn thiện `main-report.md` và PDF: scope, methodology, ba full pipeline, Postman features, execution,
  bugs, CI/CD, generator design và limitation.
- Hoàn thiện Excel test cases/test summary; README có self-assessment table và số API, generated,
  student-added, executed, passed, failed, bug.
- Sinh viên viết/duyệt AI Critique 200–300 từ dựa trên entry audit cụ thể: AI sai/thiếu gì, vì sao bỏ
  sót và nguyên tắc cộng tác rút ra. Export critique và AI Audit sang PDF.
- Rà prompt log: nguyên văn, đúng tool/timestamp ICT, không thiếu interaction; rà audit: mọi material
  output có verdict/reasoning/student fix thật, không có verdict AI tự gán.
- Xuất `git-log.txt` từ lịch sử thật. Kiểm tra Markdown/PDF/JSON/collection/environment/Excel/HTML,
  screenshots, bug issue URLs, CI URLs và video link; quét TODO, placeholder, secret và broken link.
- Sinh viên tự kiểm tra public repository, tự push và tự tạo ZIP
  `23120170_HW06_AI_API_<grade-3-digits>.zip`; giải nén ZIP sang thư mục tạm để kiểm manifest trước nộp.

**Quality gate:** toàn bộ checklist đề bài có file/link/evidence; count nhất quán giữa README, Excel,
report và Newman; không lộ token/password/OTP/cookie; không có evidence do AI tạo; ZIP mở được và có
đúng cấu trúc.

**Output hoàn tất đợt:** submission-ready reports/PDF/Excel/README, complete audit/prompt log,
AI Critique, Git log, link manifest và preflight checklist. Push/ZIP/Moodle do sinh viên thực hiện.

## 5. Definition of Done toàn bài

| Hạng mục | Điều kiện hoàn tất tối thiểu |
|---|---|
| Scope | 3 API, đúng 1 API từ mỗi Pool A/B/C, không trùng bộ ba của thành viên khác |
| Isolation | Không chạy backend từ working copy; local run dùng disposable DB hoặc backup/restore có checksum; CI dùng database mới |
| AI generation | Ít nhất 105 AI-generated case tổng, ít nhất 35/API, không padding |
| Human audit | 100% AI case có verdict + reasoning + correction khi cần |
| Student extension | Ít nhất 15 case mới tổng, ít nhất 5/API, có “Why AI missed this” |
| Execution | Tất cả final case được chạy; request đều có `X-Student-Id: 23120170` |
| Evidence | Newman console + HTML thật, hostname hợp lệ, screenshot header thật, count đối chiếu được |
| Bugs | Chỉ defect tái hiện được; Markdown + screenshot + GitHub Issue URL thật cho mỗi bug |
| CI/CD | Có decision record; full-suite trung thực; 1 run pass + 1 run fail có scope/count/commit/link và giải thích |
| Generator | Diagram do sinh viên tự vẽ, pseudocode, reusable skill và demo evidence nếu dùng |
| Documentation | Main report MD/PDF, Excel, README summary/self-assessment, audit, critique, Git log |

## 6. Thứ tự rút gọn

1. M1 — Chốt bộ ba API, contract, harness, isolation và thiết kế generator.
2. M2 — Hoàn tất toàn bộ pipeline FR-01 Register.
3. M3 — Hoàn tất toàn bộ pipeline FR-09 Apply Coupon.
4. M4 — Hoàn tất toàn bộ pipeline FR-17 Create Admin Coupon.
5. M5 — Chạy full-suite, tạo hai CI run và hoàn thiện/demo Agent Skill.
6. M6 — Đóng report/audit/critique, preflight, rồi sinh viên push và đóng gói.

Mỗi milestone chỉ đóng khi đạt quality gate và có đủ output đã liệt kê. Không mở thêm “vòng” chỉ vì
một prompt hoặc một file nhỏ; các lần hỏi AI, chỉnh case và rerun nằm trong milestone API tương ứng.
