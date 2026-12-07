# Prompt Log

## [1] OpenAI Codex — 11:34 PM 03/12/2026

**Task / artifact:** Lập kế hoạch thực hiện HW06 API Testing và tạo `HW06/PLAN.md`.

**Prompt:**

```text
[2026.HW06.API Testing_En.pdf](<\<2026.HW06.API Testing_En.pdf\>>)  là đề bài tuần này. `@Software-testing/` là repo bài tập. `@CSC13003-eshop/` là repo kiểm thử. bài tập tuần này là HW06 nên mọi output sẽ nằm trong @Software-testing/HW06/. @Software-testing/HW06/.agents/skills/ là các skills đã viết cho HW này như đề bài yêu cầu. Lên PLAN cho mình thứ tự làm bài, giống như [PLAN.md](Software-testing/HW05/PLAN.md) , mỗi đợt như vậy nên có lượng output hay hoàn thành công việc rõ ràng, không phải cứ chia càng vụn vặt nhiều vòng là càng tốt
```

**Output:**

```text
Đã tạo [PLAN.md](D:/testing/CSC13003/Software-testing/HW06/PLAN.md) cho HW06.

Kế hoạch gồm 6 đợt lớn: chốt scope/harness/design; ba full pipeline riêng cho FR-04, FR-10 và FR-16; full-suite + CI/CD + Agent Skill; cuối cùng là báo cáo/audit/submission preflight. Mỗi đợt đều có output, quality gate và nhóm commit rõ ràng; không chia vòng theo từng prompt nhỏ.

Điểm cần chốt trước M1 là bộ ba API không trùng thành viên khác. PLAN cũng ghi rõ ngoại lệ kỹ thuật: GitHub Actions cần một entrypoint trong `.github/workflows/` ở root repo; toàn bộ source/evidence còn lại vẫn ở `HW06/`.

Phiên này đã được ghi nguyên văn vào [prompt-log.md](D:/testing/CSC13003/Software-testing/HW06/reports/prompt-log.md) theo skill cục bộ. Chưa tạo verdict trong AI Audit vì phần đó phải do bạn review.
```

---

## [2] OpenAI Codex — 11:37 PM 03/12/2026

**Task / artifact:** Cập nhật bộ ba API đã chọn trong `HW06/PLAN.md`.

**Prompt:**

```text
đây là cái mình chọn, update vào nhé: Pool A: POST /api/register (FR-01 – Account Registration)
- Pool B: POST /api/coupons/apply (FR-09 – Discount Coupons)
- Pool C: POST /api/coupons (FR-17 – Admin Coupon Management)
```

**Output:**

```text
Đã cập nhật [PLAN.md](D:/testing/CSC13003/Software-testing/HW06/PLAN.md) theo bộ ba bạn chọn:

- Pool A: FR-01 — `POST /api/register`
- Pool B: FR-09 — Apply Discount Coupon
- Pool C: FR-17 — Create Admin Coupon

M2–M4, cấu trúc thư mục, data files, Excel sheets, fixture/cleanup strategy và thứ tự rút gọn đều đã được đổi sang `fr01`, `fr09`, `fr17`.

Có một contract mismatch cần giữ rõ: repo thực tế dùng `POST /api/apply-coupon` và `POST /api/admin/coupons`, không phải `POST /api/coupons/apply` và `POST /api/coupons`. PLAN lưu cả path bạn chọn lẫn path thực thi để collection không gọi nhầm endpoint.

Tương tác này đã được thêm vào [prompt-log.md](D:/testing/CSC13003/Software-testing/HW06/reports/prompt-log.md). AI Audit vẫn chờ phần review/verdict của bạn.
```

---

## [3] OpenAI Codex — 11:40 PM 03/12/2026

**Task / artifact:** Chuẩn hóa endpoint trong `HW06/PLAN.md` theo route thực tế của repo.

**Prompt:**

```text
vậy thì sửa lại cho đúng repo thực tế nhé
```

**Output:**

```text
Đã sửa [PLAN.md](D:/testing/CSC13003/Software-testing/HW06/PLAN.md) để chỉ dùng ba endpoint canonical của repo:

- FR-01: `POST /api/register`
- FR-09: `POST /api/apply-coupon`
- FR-17: `POST /api/admin/coupons`

Các alias `/api/coupons/apply` và `/api/coupons` đã được bỏ khỏi PLAN; M1, M3 và M4 cũng dùng trực tiếp path thật. [prompt-log.md](D:/testing/CSC13003/Software-testing/HW06/reports/prompt-log.md) vẫn giữ nguyên các entry trước vì đó là lịch sử nguyên văn, rồi thêm entry mới cho lần sửa này.
```

---

## [4] OpenAI Codex — 11:58 PM 03/12/2026

**Task / artifact:** Bổ sung database isolation, contract gaps, coupon lifecycle và CI truthfulness vào `HW06/PLAN.md`.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
có vài điểm concern: **Database isolation là bắt buộc trước M1 smoke test.** `backend/database.js` gọi `initDatabase()` khi server khởi động và thực hiện `DROP TABLE`, nên không được chạy backend trực tiếp trên working copy/database hiện tại. Ghi rõ phải chạy SUT trong một bản sao/disposable workspace hoặc có quy trình backup–stop server–restore chính xác. CI phải dùng database mới, tách biệt hoàn toàn.

1. **FR-01 — làm rõ `confirm password`.** README yêu cầu trường xác nhận mật khẩu nhưng `POST /api/register` trong API spec chỉ có `name`, `email`, `password`. Contract và M2 phải ghi đây là requirement/API contract mismatch, quyết định rõ test ở API layer thế nào; không được im lặng bỏ qua hoặc tự giả định tên field.
2. **FR-09 — mô tả đúng coupon usage lifecycle.** `POST /api/apply-coupon` chỉ kiểm tra usage hiện có; usage được ghi qua `POST /api/coupon-usage` sau checkout. Các case usage-limit phải seed usage có chủ đích qua endpoint/fixture phù hợp. Không mặc định một lần apply thành công sẽ tăng usage. Vẫn phải test C4 JWT và `user_id` spoofing theo requirement, vì route hiện tại thiếu auth có thể là defect thật.
3. **Không biến constraint chưa được đặc tả thành oracle.** Các case `percent > 100`, expired date phải ở tương lai, discount không được làm `final_amount` âm, hoặc integer-only vẫn nên giữ để khám phá, nhưng phải đánh dấu exploratory/`INCOMPLETE` nếu README/API spec không quy định. Chỉ report bug khi có requirement rõ.
4. **CI pass/fail strategy cần được ghi thành decision trước M5.** Suite dùng requirement oracle có khả năng fail vì defect thật, nên không được đổi expected result, skip âm thầm hoặc đánh dấu known bug thành pass chỉ để tạo run xanh. PLAN cần yêu cầu một cơ chế minh bạch để đáp ứng hai sample run (một pass, một fail), giải thích rõ phạm vi run/commit và vẫn giữ full-suite result trung thực. Có thể để decision này giải quyết ở M5, không chặn M1–M4.
```

**Output:**

```text
Đã cập nhật [PLAN.md](D:/testing/CSC13003/Software-testing/HW06/PLAN.md) theo cả bốn concern:

- Database isolation là hard gate trước lần start backend đầu tiên. Mặc định dùng disposable workspace/database; fallback backup–stop–run–stop–restore phải có checksum. CI luôn dùng database mới.
- FR-01 ghi rõ mismatch `confirm password`: normative API cases chỉ dùng ba field được document; mọi tên field xác nhận chỉ là exploratory/`INCOMPLETE` cho đến khi có contract.
- FR-09 mô hình đúng lifecycle: apply chỉ đọc usage; C5 phải seed qua `POST /api/coupon-usage` hoặc isolated fixture, và không assert apply thành công làm tăng usage. C4 JWT và `user_id` spoofing vẫn dùng requirement oracle.
- Các constraint chưa được đặc tả được tách thành exploratory/`INCOMPLETE`, không tự động sinh bug.
- M5 phải tạo `reports/ci-run-strategy.md` trước sample runs; full-suite luôn báo trung thực, không đổi oracle/skip/known-bug-pass để ép xanh. Mỗi run phải công khai scope, count và commit.

Mình đã xác nhận trực tiếp [database.js](D:/testing/CSC13003/CSC13003-eshop/backend/database.js): `initDatabase()` thực sự chạy khi module được load và `DROP TABLE` toàn bộ bảng. Tương tác này cũng đã được ghi vào [prompt-log.md](D:/testing/CSC13003/Software-testing/HW06/reports/prompt-log.md).
```

---

## [5] OpenAI Codex — 12:22 AM 04/12/2026

**Task / artifact:** Thực hiện tối đa M1 với disposable SUT, contract drafts, Postman/Newman smoke và evidence.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
Thực hiện M1 và hoàn thành tối đa các quality gate/output của M1.
Lưu ý: dùng disposable workspace, tuyệt đối không chạy backend từ working copy gốc; không tự vẽ diagram hoặc tự xác nhận API không trùng; không bịa evidence/human verdict
```

**Output:**

```text
M1 đã được thực hiện tối đa trong phạm vi không cần xác nhận của sinh viên. Trạng thái chi tiết nằm tại [m1-status.md](D:/testing/CSC13003/Software-testing/HW06/reports/m1-status.md).

Kết quả thực thi:

- Backend chỉ chạy từ disposable workspace `HW06/.runtime/sut-m1-20261204-000755`; không chạy từ working copy gốc.
- Database gốc giữ nguyên SHA-256 `2F7F…C9C8` trước, trong và sau run. Disposable server đã dừng và port 3000 không còn listener.
- Newman 6.2.1 chạy 8 request, 19 assertion, 0 failure; cả 8 request đều có `X-Student-Id: 23120170`.
- Fixture cleanup đạt: disposable DB còn đúng 2 seed user, 4 seed coupon, và không còn M1 user/coupon/usage.
- Raw Newman JSON chứa credential/JWT được giữ trong `.runtime` đã ignore; [bản sanitized](D:/testing/CSC13003/Software-testing/HW06/newman/reports/m1/m1-smoke-sanitized.json) và [console output](D:/testing/CSC13003/Software-testing/HW06/newman/reports/m1/m1-smoke-console.txt) không chứa password/JWT đã dùng.

Đã tạo ba contract draft [FR-01](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr01/contract.md), [FR-09](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr09/contract.md), [FR-17](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr17/contract.md), collection skeleton, environment placeholder-only, isolation plan, environment baseline, [run manifest](D:/testing/CSC13003/Software-testing/HW06/reports/run-manifest.md) và pseudocode draft.

M1 chưa được đóng hoàn toàn. Bốn gate vẫn `PENDING HUMAN`: xác nhận bộ API không trùng; review contract/pseudocode và ghi AI Audit verdict; chụp Postman Console screenshot thật; tự thiết kế/vẽ diagram. Mình không tạo diagram, không tự xác nhận uniqueness và không ghi human verdict. Chưa commit hoặc push.
```

---

## [6] OpenAI Codex — 01:33 AM 04/12/2026

**Task / artifact:** Tạo AI Audit cho output M1 và ghi nhận các phần sinh viên đã bổ sung.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- diagram (1).drawio: Software-testing/HW06/diagrams/diagram (1).drawio
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
đã review và làm các phần còn lại của M1. bạn tạo ai audit cho prompt vừa rồi nhé, và ghi những gì mình fix vào. vì đây là 1 artifact lớn nên phải audit

Follow-up human verdict:
INCOMPLETE, vì bạn generate rồi nhưng chưa done M1 á, mình đã làm thêm những gì còn thiếu để done M1, những gì bạn bảo thiếu mình đã bổ sung
```

**Output:**

```text
Đã tạo [ai-audit-report.md](D:/testing/CSC13003/Software-testing/HW06/reports/ai-audit-report.md) với verdict bạn chốt là `INCOMPLETE` cho output M1 ban đầu.

Audit ghi nhận các phần bạn đã bổ sung:

- Xác nhận bộ ba API không trùng.
- Human-review ba contract và pseudocode, gồm phần làm rõ lifecycle FR-09.
- Chụp Postman Console thật với đủ 8 request chứa `X-Student-Id=23120170`.
- Tự thiết kế diagram, lưu source `.drawio` và bản export `.png`.

[m1-status.md](D:/testing/CSC13003/Software-testing/HW06/reports/m1-status.md) cũng đã được cập nhật thành M1 complete; gate AI Audit là `PASS — HUMAN VERDICT`.

Verdict `INCOMPLETE` chỉ đánh giá output AI trước khi bạn bổ sung, không có nghĩa M1 hiện tại còn thiếu. Summary audit hiện là: `VALID 0`, `INVALID 0`, `INCOMPLETE 1`.
```

---

## [7] OpenAI Codex — 01:46 AM 04/12/2026

**Task / artifact:** Commit M1 và thực hiện Stage 1–5 generation cho M2 FR-01.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- ai-audit-report.md: Software-testing/HW06/reports/ai-audit-report.md
- diagram (1).drawio: Software-testing/HW06/diagrams/diagram (1).drawio
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
commit nhé, prefix [HW06]. xong thì làm M2: thực hiện stage generation, sinh tối thiểu 35 test case không padding, tạo data Newman và các artifact liên quan. review và sửa lại nếu cần
```

**Output:**

```text
Đã hoàn thành và commit hai mốc với prefix `[HW06]`:

- M1: commit `529ed9d` — `[HW06] Complete M1 API testing baseline`.
- M2 generation: commit `[HW06] Generate FR-01 M2 test inventory`.
- M2 formatting validation fix: commit `[HW06] Normalize FR-01 generated artifacts`.

M2 FR-01 hiện có 50 AI-generated case khác nhau, từ `TC-FR01-001` đến `TC-FR01-050`, gồm 37 normative oracle và 13 case `INCOMPLETE`/exploratory. Các artifact chính:

- [ai-generated.md](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr01/ai-generated.md)
- [fr01-cases.json](D:/testing/CSC13003/Software-testing/HW06/api-tests/data/fr01-cases.json)
- [generation-stages.md](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr01/generation-stages.md)
- [generation-review.md](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr01/generation-review.md)
- [m2-generation-status.md](D:/testing/CSC13003/Software-testing/HW06/reports/m2-generation-status.md)

Vòng review đã sửa oracle về sensitive response thành `INCOMPLETE`, không gán nhầm role injection cho SEC-06, tách XSS API khỏi UI oracle, và bổ sung hai partition mật khẩu có rủi ro riêng: boundary đúng 8 ký tự và ký tự đặc biệt ngoài danh sách cho phép.

Validation đạt: 50 JSON case = 50 Markdown row, ID/risk đều unique, không có status lỗi tự bịa, không có human verdict hay execution evidence giả. Chưa chạy SUT/Newman ở M2.

Các gate tiếp theo vẫn để đúng chủ thể: bạn audit 50 case ở Stage 6 và thêm ít nhất 5 student case ở Stage 7; sau đó mới build collection cuối, chạy trên disposable database và thu evidence. File policy PDF ngoài HW06 vẫn không được đưa vào commit.
```

---

## [8] OpenAI Codex — 02:09 AM 05/12/2026

**Task / artifact:** Tích hợp Stage 6–7 vào inventory 55 case và tạo/validate collection FR-01.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- student-added.md: Software-testing/HW06/test-cases/fr01/student-added.md
- audit.md: Software-testing/HW06/test-cases/fr01/audit.md

## My request:
Stage 6 và Stage 7 đã hoàn tất. Đọc `test-cases/fr01/audit.md` và `student-added.md`; áp dụng chính xác các correction, tích hợp đủ 55 case vào data/Markdown, rồi tạo và validate collection FR-01. Giữ nguyên human verdict, không tự re-audit. Dừng trước khi chạy Newman để mình review harness
```

**Output:**

```text
Đã tích hợp xong Stage 6–7 và dừng trước Newman như yêu cầu.

- 55 case đã được hợp nhất trong `fr01-cases.json`: 50 AI + 5 student-added, ID `TC-FR01-001`–`055`, không trùng ID/risk.
- Giữ nguyên human verdict: 33 `VALID`, 3 `INVALID`, 14 `INCOMPLETE`; 5 case mới giữ nhãn `STUDENT-AUTHORED`, không bị AI tự gán verdict.
- Đã áp đúng correction cho `007`, `017`, `018`; verdict vẫn `INVALID` nhưng oracle thực thi là exploratory `INCOMPLETE`. Renderer của `048` đã sửa thành “first request 200; replay must reject; replay status/body unspecified”. `047` vẫn gate duplicate rejection nhưng không tự đặt error schema/status.
- Đã cập nhật `ai-generated.md` và tạo `reviewed-suite.md` bao phủ đủ 55 case.
- Đã tạo collection `HW06-FR01.postman_collection.json` và builder tái lập `build-fr01-reviewed-suite.js`.

Static validation đạt: collection v2.1 parse được, có 10 request tuần tự, 20 Postman script block hợp lệ cú pháp, collection-level `X-Student-Id: 23120170`, placeholder credentials, setup/cleanup theo exact ID và cleanup verification.

Harness không che giấu giới hạn: `TC-FR01-051` báo cần external concurrency runner; các kiểm tra DB/UI để `externalEvidenceReady: false` nên không thể âm thầm pass. Chi tiết nằm trong `m2-harness-validation.md` và `m2-generation-status.md`.

Không khởi động backend, không chạy Newman/Postman, không tạo execution evidence và chưa commit. File policy PDF ngoài HW06 vẫn không bị đụng tới.
```

---

## [9] OpenAI Codex — 10:47 PM 06/12/2026

**Task / artifact:** Hoàn tất M2 FR-01 bằng disposable execution, external evidence, Newman report, Excel, bug triage và AI audit.

**Prompt:**

```text
Đã sửa hợp lý và regenerate harness:

- Bổ sung assertion/capture còn thiếu cho `TC-042/045/047/049`.
- Thêm persisted-identity check cho `TC-007/017/018/021`.
- Siết assertion `TC-043/054`, không còn trường hợp không tìm thấy user vẫn pass.
- Cleanup có fallback theo email; `TC-050` resolve ID trước khi delete/re-register.
- Thêm concurrency runner, DB evidence checker và hướng dẫn UI evidence.
- Validation đạt: 55 case, 11 request, 22 script block parse thành công; chưa chạy SUT/Newman, không tạo evidence giả.

mình đã review và sửa. bắt đầu hoàn thành M2 nhé. 3 prompt gần nhất này sẽ audit lần lượt incomplete, incomplete, cái thứ 3 để lại verdict vì mình sẽ xem bạn làm ok chưa rồi mới chốt. về human fix bạn dựa vào những gì mình đã review, fix để điền nhé
```

**Output:**

```text
Đã hoàn tất phần kỹ thuật M2 và giữ nguyên các failure thật.

- 55 case đã chạy trong disposable SUT: 26 `PASS`, 28 `FAIL`, 1 `INCOMPLETE`; Newman ghi 283 request, 651 assertion và 27 assertion failure.
- External evidence xác nhận `TC-038` lưu mật khẩu plaintext và `TC-051` tạo hai account khi đăng ký đồng thời; `TC-039/040/053` đạt kiểm tra DB. Cleanup còn 0 test user, DB working copy giữ nguyên hash.
- Đã tạo HTML đã loại sensitive data, console, sanitized JSON, case-result JSON, workbook 55 dòng và ba bug report cục bộ `BUG-FR01-001`–`003`.
- `TC-041` vẫn `INCOMPLETE` vì chưa có UI route/browser evidence hợp lệ. Không tạo screenshot hay GitHub Issue giả.
- Audit ba prompt đã cập nhật: hai prompt trước là `INCOMPLETE`; prompt này là `PENDING HUMAN REVIEW` và chưa được tính thành verdict hoàn tất.

Các artifact chính: [M2 execution summary](D:/testing/CSC13003/Software-testing/HW06/reports/m2-execution-summary.md), [run manifest](D:/testing/CSC13003/Software-testing/HW06/reports/m2-run-manifest.md), [HTML report](D:/testing/CSC13003/Software-testing/HW06/newman/reports/fr01/fr01-newman-report.html), [Excel](D:/testing/CSC13003/Software-testing/HW06/test-cases/HW06-test-cases.xlsx), và [AI audit](D:/testing/CSC13003/Software-testing/HW06/reports/ai-audit-report.md).

Còn hai phần cần bạn làm/review để đóng milestone theo policy: chụp screenshot thật cho ba bug report và chốt verdict Entry #4; chỉ tạo GitHub Issues sau khi bạn duyệt payload/cho phép rõ ràng. Chưa commit hoặc push.
```

---

## [10] OpenAI Codex — 11:11 PM 06/12/2026

**Task / artifact:** Chốt audit verdict, xác minh screenshot và chuẩn bị tạo GitHub Issues cho ba bug FR-01.

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- fr01-newman-report.html: Software-testing/HW06/newman/reports/fr01/fr01-newman-report.html

## My request:
verdict incomplete nhé. mình đã chụp 3 screenshots. Đã duyệt. Tạo Github issues nhé. repo đặt issue là @CSC13003-eshop/ nha
```

**Output:**

```text
Đã cập nhật Entry #4 thành `INCOMPLETE` và xác minh đủ ba screenshot thật. GitHub chưa tạo issue nào: repo đích là public, còn screenshot/evidence công khai MSSV `23120170`, nên kết nối GitHub yêu cầu consent riêng sau khi cảnh báo rủi ro này.

Ngoài ra, mình đã đổi ID ba bug HW06 thành `BUG-FR01-005`–`007` vì repo đã có `BUG-FR01-001`–`004` từ HW02; report, screenshot, case-result JSON và Excel đã được đồng bộ.

Bạn có đồng ý công khai MSSV `23120170` trong ba GitHub Issues public của `thu2005/CSC13003_eshop` để mình tạo issues ngay không?
```

---

## [11] OpenAI Codex — 11:16 PM 06/12/2026

**Task / artifact:** Xác nhận công khai MSSV và tạo ba GitHub Issues FR-01 đã được duyệt.

**Prompt:**

```text
yes
```

**Output:**

```text
Đã tạo và đồng bộ xong ba GitHub Issues:

- `BUG-FR01-005` — https://github.com/thu2005/CSC13003_eshop/issues/66
- `BUG-FR01-006` — https://github.com/thu2005/CSC13003_eshop/issues/67
- `BUG-FR01-007` — https://github.com/thu2005/CSC13003_eshop/issues/68

Các URL thật đã được ghi vào bug reports, case-result JSON, workbook 55 dòng, M2 summary và run manifest. Kết quả M2 vẫn trung thực: 26 `PASS`, 28 `FAIL`, 1 `INCOMPLETE`; không chạy lại SUT/Newman và không thay đổi oracle.

Lưu ý: ảnh trong issue dùng raw link tới repo `Software-testing`; chúng chỉ hiển thị sau khi các file HW06 tương ứng được commit và push. Mình chưa commit hoặc push.
```

---

## [12] Claude Code (Sonnet 5.5) — 11:41 PM 06/12/2026

**Task / artifact:** Tiếp tục M3 FR-09 sau khi Codex hết token: xác minh Stage 1–5 và commit generation.

**Prompt:**

```text
@"2026.HW06.API Testing_En.pdf" là đề bài. @Software-testing\HW06\PLAN.md là file PLAN. @Software-testing\ là file bài tập, có nhiều homework bên trong, đang làm HW06. @CSC13003-eshop\ là repo ứng dụng Eshop. Mình đang làm dở task M3, codex đang chạy thì hết token, nguyên văn codex: "

Mình sẽ giữ đúng chuỗi commit bắt buộc trong PLAN và không backdate/amend: kiểm tra lịch sử hiện có để xác định M2 đang thiếu commit nào, rồi chỉ stage đúng artifact tương ứng cho từng mốc còn thiếu. Sau khi M2 được đóng, M3 sẽ đi theo cùng 7-stage flow; các verdict human chưa có sẽ để chờ review, không tự gán.

M2 đã được đóng bằng đúng ba mốc còn thiếu sau hai commit generation sẵn có: audit 6b778d5, extension/harness d3f0bea, execution/bug evidence 0f9be3e. Không push; file policy ngoài HW06 vẫn untracked và không được đưa vào commit.
Bây giờ mình chuyển sang M3 Stage 1–5: đọc contract/requirement và route thật trước, đặc biệt giữ đúng lifecycle apply-coupon → coupon-usage, C4/JWT và user_id spoofing.

Stage 1 xác nhận contract hiện có đúng với repo. Trong review kỹ thuật, mình đã giữ riêng ba loại oracle dễ bị sai: C3 dùng >=, C5 dựa trên usage được seed qua POST /api/coupon-usage, và các ràng buộc không được đặc tả (final_amount âm, percent >100, kiểu integer) đều là exploratory/INCOMPLETE. Tiếp theo mình sinh inventory Stage 2–5 với identity/auth/usage state tách rõ.

Review vừa phát hiện một lỗi oracle quan trọng trong bản sinh đầu: API spec FR-09 không ghi success status, nên không được mặc định HTTP 200 hoặc dùng “status != 200” làm rejection oracle như FR-01. Mình đang sửa toàn bộ case sang business/schema oracle: success phải có hai trường và công thức đúng; rejection phải không trả documented success result, còn status cụ thể chỉ capture.
"

tiếp tục làm những gì nó đang làm nhé
```

**Output:**

```text
Stage 1–5 của M3 (FR-09 POST /api/apply-coupon) đã xong và đã commit; Stage 6 do bạn làm.
- Chạy lại generate-fr09-artifacts.js cho kết quả giống hệt (idempotent); 51 case AI-generated, ID duy nhất, JSON parse được.
- Không còn case nào dùng "status != 200" hay tự đặt mã status; success kiểm tra hai trường và công thức, rejection chỉ kiểm tra không trả kết quả thành công.
- 51 dòng audit đang `PENDING HUMAN`, chưa có kết quả chạy hay bug.
- Đã commit bdf3aa7 "[HW06] Generate FR-09 M3 test inventory" (chỉ artifact FR-09); không push.
Bước tiếp theo (bạn làm): audit 51 case với verdict VALID/INVALID/INCOMPLETE + reasoning + fix, và tự thêm ít nhất 5 case (Stage 7) kèm "Why AI missed this".
```

---

## [13] Claude Code (Sonnet 5.5) — 11:50 PM 06/12/2026

**Task / artifact:** Hoàn tất M3 FR-09: commit audit/extension, harness Postman/Newman, disposable execution, bug reports, Excel, run manifest.

**Prompt:**

```text
đã review và thêm case. làm tiếp các phần còn lại để done M3 nhé
```

**Output:**

```text
Đã commit audit (96775c2) và extension/harness (2238b4f); xây harness FR-09: collection 4 request/iteration, engine, fixture helper (chỉ chạy trên disposable DB), finalize script.
58 case (51 AI + 7 student) chạy trong disposable SUT: Newman 915 request, 856 assertion, 53 assertion failure; 21 PASS / 20 FAIL / 16 CAPTURED / 1 INCOMPLETE. Lần chạy lặp lại cho đúng cùng 53 failure.
Bốn nhóm defect có bug report cục bộ: BUG-FR09-001 công thức percent sai (discount âm), 002 total bằng minimum bị từ chối (C3 phải >=), 003 không kiểm tra JWT (SEC-02), 004 giới hạn C5 theo body user_id thay vì token. Screenshot và GitHub Issue URL để PENDING HUMAN; chưa tạo issue, chưa push.
```

---

## [14] Claude Code (Sonnet 5.5) — 12:40 AM 07/12/2026

**Task / artifact:** M4 FR-17 `POST /api/admin/coupons`: Stage 1–5 generation (59 AI-generated cases).

**Prompt:**

```text
ok, làm M4 nhé
```

**Output:**

```text
Đã sinh 59 case AI cho FR-17 (43 normative, 16 exploratory/INCOMPLETE) qua generate-fr17-artifacts.js: ai-generated.md, generation-stages.md, generation-review.md, data/fr17-cases.json. Không bịa status/schema; percent>100, ngày quá khứ, integer-only, coercion giữ INCOMPLETE; mọi dòng audit PENDING HUMAN. Commit generation; chờ sinh viên audit Stage 6 và thêm ≥5 case Stage 7.
```

---

## [15] Claude Code (Sonnet 5.5) — 12:55 AM 07/12/2026

**Task / artifact:** M4 FR-17: commit audit, build Postman/Newman harness, disposable execution, bug reports, Excel and run manifest.

**Prompt:**

```text
đã audit và thêm case. làm tiếp M4 nhé
```

**Output:**

```text
Đã commit audit FR-17 và dựng harness (engine, builder, collection 4 request/iteration, finalize script). 65 case (59 AI + 6 student) chạy trong disposable SUT: Newman 757 request, 762 assertion, 88 failure; 19 PASS / 28 FAIL / 17 CAPTURED / 1 INCOMPLETE. Ba nhóm defect: BUG-FR17-001 thiếu/null field bắt buộc vẫn tạo coupon, BUG-FR17-002 giá trị sai kiểu/ngoài khoảng được chấp nhận, BUG-FR17-003 non-admin tạo được coupon. Screenshot và GitHub Issue để PENDING HUMAN; chưa push.
```

---

## [16] Claude Code (Sonnet 5.5) — 02:41 AM 07/12/2026

**Task / artifact:** M5: CI run strategy, consolidated local full suite, GitHub Actions workflow, two sample commits, Postman features, skill/design review.

**Prompt:**

```text
ok, làm M5 nhé
```

**Output:**

```text
Đã viết ci-run-strategy.md trước các commit mẫu, dựng run-suite.js (SUT disposable + DB mới + helper + Newman), chạy full suite cục bộ: 178 case, 1.955 request, 2.269 assertion, 168 failure; 66 PASS / 76 FAIL / 33 CAPTURED / 3 INCOMPLETE, khớp từng case với M2–M4 (0 khác biệt). Tạo workflow GitHub Actions (SUT pin 85af3ba, DB mới mỗi job, không secret), hai commit mẫu: de25076 (baseline 63 case, rehearsal cục bộ 63 PASS) và 923e083 (thêm TC-FR09-029, rehearsal cục bộ đúng 1 FAIL). Cập nhật SKILL.md, thêm review đề xuất cho pseudocode, postman-features.md, cicd-report.md. URL run, screenshot CI và push là việc của sinh viên (PENDING HUMAN); chưa push.
```

---

## [17] Claude Code (Sonnet 5.5) — 11:32 AM 07/12/2026

**Task / artifact:** M5: check the two GitHub runs and fill CI evidence.

**Prompt:**

```text
mình thấy ci sau bị fail: 

2 workflow runs
[HW06] Complete M5 local full suite, CI evidence and skill review
failed:
HW06 API Tests
#2:
Commit
18a9bcc
pushed
by
thu2005
main
2 minutes ago
43s
[HW06] ci: add GitHub Actions workflow and 63-case passing baseline
completed successfully:
HW06 API Tests
#1:
Commit
de25076
pushed
by
thu2005
main
Today at 02:46
39s
```

**Output (summary):**

```text
Run #2 đỏ đúng như dự kiến, không phải lỗi môi trường: 63 case PASS, chỉ TC-FR09-029 FAIL với 2 assertion (request không có JWT vẫn trả 200 kèm discount, bug #71). Đã điền URL và số liệu hai run vào cicd-report.md, lưu tóm tắt vào reports/ci-evidence/, cập nhật PLAN. Còn screenshot CI và verdict AI Audit Entry #8.
```

---

## [18] Claude Code (Sonnet 5.5) — 11:37 AM 07/12/2026

**Task / artifact:** M5: CI screenshots and demo video link.

**Prompt:**

```text
chụp cho mình được không. video skill mình đã quay xong: https://youtu.be/saYfuxy3Ddc
```

**Output (summary):**

```text
Đã chụp 2 trang run và 2 báo cáo FR-09 trong artifact bằng Chrome headless, lưu vào reports/screenshots/; ghi link video vào test-generator-design.md và PLAN. Còn verdict AI Audit Entry #8.
```

---
