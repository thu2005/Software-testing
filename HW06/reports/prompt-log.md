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
