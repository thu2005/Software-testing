# AI Audit Report

**Student:** Nguyễn Đoàn Xuân Thu  
**Student ID:** 23120170  
**Review date:** 07/12/2026

## Declaration

I use AI tools for the following tasks: planning, API contract drafts, test-case generation, drafting and formatting of audit and
added-case documents, Postman/Newman scripts and test execution, bug report and GitHub Issue drafting, some screenshots, CI/CD
configuration, and report writing. Tools: OpenAI Codex and Claude Code (Sonnet 5.5).

## Verdict Summary

| Verdict | Count |
|---|---:|
| VALID | 0 |
| INVALID | 0 |
| INCOMPLETE | 11 |
| PENDING HUMAN REVIEW | 0 |
| **Finalized total** | **11** |

## Entry #1 — M1 baseline, contracts, smoke test and generator design

**Tool / model:** OpenAI Codex  
**Interaction timestamp:** 12:22 AM 04/12/2026  
**Artifact:** M1 disposable SUT, contract drafts, Postman/Newman smoke test and evidence

### Prompt

```text
# Context from my IDE setup:

## Open tabs:
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
Thực hiện M1 và hoàn thành tối đa các quality gate/output của M1.
Lưu ý: dùng disposable workspace, tuyệt đối không chạy backend từ working copy gốc; không tự vẽ diagram hoặc tự xác nhận API không trùng; không bịa evidence/human verdict
```

### AI Output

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

### Student Verdict

**INCOMPLETE**

### Student Reasoning

Tôi đánh giá output này là `INCOMPLETE` vì AI đã tạo và chạy được phần kỹ thuật của M1 nhưng chưa hoàn tất toàn bộ M1. Chính output cũng xác định còn bốn gate cần sinh viên thực hiện hoặc xác nhận: kiểm tra bộ ba API không trùng, review contract/pseudocode và đưa ra human verdict, chụp evidence thật từ Postman Console, và tự thiết kế/vẽ diagram.

### Student Fix

Tôi đã bổ sung các phần còn thiếu để hoàn tất M1:

1. Xác nhận bộ ba FR-01 + FR-09 + FR-17 không trùng lựa chọn của thành viên khác và ghi nhận trong `reports/m1-scope-traceability.md`.
2. Review ba contract FR-01, FR-09, FR-17 cùng pseudocode; giữ rõ các specification gap và làm rõ cách dùng source inspection cho lifecycle của FR-09 mà không biến implementation thành requirement oracle.
3. Chụp Postman Console thật tại `reports/screenshots/m1-student-header.png`; ảnh thể hiện đủ 8 request log có `X-Student-Id=23120170`.
4. Tự thiết kế/vẽ generator diagram, lưu source tại `diagrams/test-generator.drawio` và export `diagrams/test-generator.png`.
5. Yêu cầu tạo AI Audit này và tự chốt verdict tổng là `INCOMPLETE`.

### Evidence Checked

- `reports/m1-scope-traceability.md`
- `test-cases/fr01/contract.md`
- `test-cases/fr09/contract.md`
- `test-cases/fr17/contract.md`
- `reports/test-generator-design.md`
- `reports/screenshots/m1-student-header.png`
- `diagrams/test-generator.drawio`
- `diagrams/test-generator.png`
- `reports/m1-status.md`

---

## Entry #2

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | OpenAI Codex |
| **Timestamp** | 1:46 AM 04/12/2026, ICT |
| **Artifact type** | M2 FR-01 Stage 1–5 generation, Newman data, and related artifacts |

**Full prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- ai-audit-report.md: Software-testing/HW06/reports/ai-audit-report.md
- diagram (1).drawio: Software-testing/HW06/diagrams/diagram (1).drawio
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
commit nhé, prefix [HW06]. xong thì làm M2: thực hiện stage generation, sinh tối thiểu 35 test case không padding, tạo data Newman và các artifact liên quan. review và sửa lại nếu cần
```

### (2) AI Output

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

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Output tạo được inventory ban đầu đủ lớn và không padding, nhưng mới dừng ở Stage 1–5. M2 chưa có human audit 100%, năm case do sinh viên bổ sung, collection đã review, execution, cleanup evidence, Excel hay bug triage. Vì vậy output hữu ích nhưng chưa hoàn thành artifact M2.

### (5) Student Fix

Tôi đã review đủ 50 case trong `test-cases/fr01/audit.md`, chốt 33 `VALID`, 3 `INVALID`, 14 `INCOMPLETE`; áp dụng correction cho `TC-FR01-007/017/018/048`; và tự bổ sung năm case `TC-FR01-051`–`055` trong `student-added.md`. Sau đó tôi yêu cầu tích hợp đủ 55 case và tạo harness để tiếp tục review.

---

## Entry #3

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | OpenAI Codex |
| **Timestamp** | 2:09 AM 05/12/2026, ICT |
| **Artifact type** | M2 FR-01 reviewed 55-case collection and static harness validation |

**Full prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- student-added.md: Software-testing/HW06/test-cases/fr01/student-added.md
- audit.md: Software-testing/HW06/test-cases/fr01/audit.md

## My request:
Stage 6 và Stage 7 đã hoàn tất. Đọc `test-cases/fr01/audit.md` và `student-added.md`; áp dụng chính xác các correction, tích hợp đủ 55 case vào data/Markdown, rồi tạo và validate collection FR-01. Giữ nguyên human verdict, không tự re-audit. Dừng trước khi chạy Newman để mình review harness
```

### (2) AI Output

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

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Output đã tích hợp đúng human verdict và dựng được collection có ranh giới external check rõ, nhưng harness chưa đủ assertion/identity/cleanup cho một số case và chưa có adapter thực thi các capability ngoài Newman. Vì vậy chưa thể dùng bản này để kết thúc M2 an toàn.

### (5) Student Fix

Tôi đã bổ sung assertion/capture còn thiếu cho `TC-042/045/047/049`; thêm persisted-identity check cho `TC-007/017/018/021`; siết `TC-043/054` để không còn trường hợp không tìm thấy user vẫn pass; thêm cleanup fallback theo email và resolve ID trước delete/re-register cho `TC-050`. Tôi cũng thêm concurrency runner, DB evidence checker, hướng dẫn UI evidence, rồi regenerate harness đạt 55 case, 11 request và 22 script block parse thành công. Các sửa đổi này là kết quả human review; AI không re-audit verdict.

---

## Entry #4

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | OpenAI Codex |
| **Timestamp** | 10:47 PM 06/12/2026, ICT |
| **Artifact type** | M2 FR-01 disposable execution, evidence, workbook, bug triage, prompt log, and audit |

**Full prompt:**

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

### (2) AI Output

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

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Tôi đánh giá output là `INCOMPLETE` vì phần kỹ thuật và evidence M2 đã được tạo, nhưng tại thời điểm bàn giao vẫn còn thiếu ba screenshot bug thật, GitHub Issue URL, và human verdict cuối cho chính entry này. Output đã nêu đúng các gate còn lại thay vì tự tạo evidence hoặc tự chốt verdict.

### (5) Student Fix

Tôi đã chụp đủ ba screenshot từ Newman HTML và sanitized JSON evidence, kiểm tra nội dung, rồi duyệt việc tạo ba GitHub Issues trong repo SUT. Tôi chốt verdict Entry #4 là `INCOMPLETE`; các screenshot và issue URL được bổ sung sau output AI ban đầu, không sửa lại nội dung output đã audit.

---

## Entry #5

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 11:57 PM 06/12/2026, ICT |
| **Artifact type** | M3 FR-09 commits, Postman/Newman harness, disposable execution, bug reports, workbook, run manifest |

**Full prompt:**

```text
đã review và thêm case. làm tiếp các phần còn lại để done M3 nhé
```

### (2) AI Output

_Verbatim, restored on 07/12/2026 from the session transcript. The reasoning below was re-checked against this text on 07/12/2026._

```text
Mình đang đọc backend (route `apply-coupon`, `coupon-usage`, JWT) và harness FR-01 để dựng collection/Newman cho FR-09 theo cùng mô hình.

Đang tạo workspace disposable cho M3 (hash DB gốc khớp M2) và viết fixture helper, bộ builder cho suite FR-09.

Python đang mở REPL treo; dừng lại và dùng Edit.

Đang chạy script finalize để tạo kết quả từng case, JSON đã làm sạch và sheet Excel FR-09.

Đang viết run manifest, execution summary và cập nhật PLAN/prompt log/AI audit cho M3.

Hash vẫn sai do mình gõ tay; thay bằng giá trị đúng từ `sha256sum`.

Phần code-fence bị hỏng; sửa lại bằng Edit.

M3 (FR-09 `POST /api/apply-coupon`) đã chạy xong và commit, nhưng chưa đóng hẳn: còn 3 việc của bạn. Mình không push và chưa tạo GitHub Issue nào.

**Commit M3**

Đủ chuỗi generation → audit → extension → execution:

| Commit | Nội dung |
|---|---|
| `bdf3aa7` | generation |
| `96775c2` | audit |
| `2238b4f` | extension + harness |
| `f864707` | execution + bug evidence |

**Kết quả chạy**
- 58 case (51 AI + 7 bạn thêm) chạy trên SUT disposable `.runtime/sut-m3-20261207`.
- Newman ghi 915 request, 856 assertion, 53 assertion failure. Request nào cũng có `X-Student-Id: 23120170`.
- Kết quả theo case: 21 PASS, 20 FAIL, 16 CAPTURED, 1 INCOMPLETE. CAPTURED là case exploratory, chỉ ghi lại hành vi, không có verdict.
- `TC-FR09-047` (SEC-04) là INCOMPLETE vì cần xác nhận hiển thị trên UI.
- Chạy lại cho đúng cùng 53 failure. Fixture được dọn sạch: DB sau chạy còn 2 user, 4 coupon, 0 usage. Hash DB gốc không đổi.
- Không có JWT, mật khẩu hay SUT secret trong HTML, console hoặc JSON.

**4 nhóm defect** (bug report ở `bug-reports/BUG-FR09-001.md` đến `004.md`)
1. **001, công thức percent sai.** SAVE10 với total 500000 trả `discount_amount = -4500000` và `final_amount = 5000000`.
2. **002, ranh giới C3.** Total bằng đúng `min_order_amount` bị từ chối (HTTP 400), trong khi C3 yêu cầu `>=`.
3. **003, không kiểm tra JWT.** Không có token, token sai định dạng, hết hạn, sai chữ ký hay `alg: none` đều trả HTTP 200.
4. **004, giới hạn dùng theo `user_id` trong body.** Giới hạn C5 theo `user_id` trong body chứ không theo danh tính trong token.

**Việc bạn cần làm để đóng M3**
- Chụp screenshot cho 4 bug từ `newman/reports/fr09/fr09-newman-report.html`. Mình không tạo ảnh.
- Duyệt payload rồi mới tạo GitHub Issue. Issue là public và lộ MSSV `23120170`. Trong bug report, screenshot và issue URL đang ghi `PENDING HUMAN`.
- Đánh giá AI Audit Entry #5: verdict, reasoning, student fix. Hiện đang `PENDING HUMAN REVIEW`.
- Nếu bạn muốn, kiểm tra thêm 047 trên UI.

**Các điểm cần biết**
- Postman không đọc được DB, nên mình thêm một helper chạy trên DB disposable. Nó làm các việc API không làm được: vô hiệu hóa coupon, đếm và xóa usage, tạo token giả. Usage cho C5 vẫn được seed qua `POST /api/coupon-usage`.
- `TC-FR09-058` có bước "hết hạn hôm nay" phụ thuộc giờ chạy. Case này chỉ ghi lại hành vi, không có verdict.
- Prompt log đã ghi Entry [12] và [13], audit đã có Entry #5. Cả hai chỉ đủ nếu bạn thấy khớp với những gì đã diễn ra. Bạn nên rà lại trước khi nộp.

Tóm tắt kết quả nằm trong `reports/m3-execution-summary.md`. Thông tin isolation và hash nằm trong `reports/m3-run-manifest.md`. Excel có thêm sheet `FR-09` (58 dòng), sheet `FR-01` giữ nguyên.
```

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Tôi đối chiếu output với evidence thật: console Newman ghi 58 iteration, 915 request, 856 assertion, 53 failure; `fr09-case-results.json` cho 21 PASS / 20 FAIL / 16 CAPTURED / 1 INCOMPLETE; bốn bug report `BUG-FR09-001..004` tồn tại. Các con số của AI đều đúng, bốn bug đều bám FR-09 C3/C4/C5, SEC-02 và công thức, và AI không hạ oracle hay giả screenshot/issue. Tuy vậy entry chưa đạt `VALID` vì tại thời điểm bàn giao còn thiếu screenshot bug, GitHub Issue URL và UI evidence cho `TC-FR09-047` (SEC-04). Output đã nói rõ CAPTURED là case exploratory không có verdict, nhưng chưa nêu việc `TC-FR09-057` bước no-body trả HTTP 500 dù case vẫn thoả oracle "non-2xx, không có trường giảm giá".

### (5) Student Fix

Đã bổ sung screenshot cho bốn bug từ khung Failed của `fr09-newman-report.html` (`reports/screenshots/BUG-FR09-001..004`) và ghi đường dẫn vào bug report. Tôi duyệt payload bốn GitHub Issue (không chứa token/secret; `X-Student-Id: 23120170` được giữ vì là yêu cầu của bài) trước khi tạo issue. Tôi đã tạo bốn issue (#69–#72) và ghi URL vào bug report; Sau đó bổ sung ảnh UI Checkout cho `TC-FR09-047` (`reports/screenshots/TC-FR09-047-checkout-xss-code.png`); case được chốt `PASS` sau kiểm tra UI. Tôi giữ nguyên output AI gốc, các bổ sung nằm ở phần Student Fix này.

---

## Entry #6

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 12:59 AM 07/12/2026, ICT |
| **Artifact type** | M4 FR-17 Stage 1–5 generation (59 AI-generated test cases) |

**Full prompt:**

```text
ok, làm M4 nhé
```

### (2) AI Output

_Verbatim, restored on 07/12/2026 from the session transcript. The verdict and reasoning below were written while this section held a condensed summary; re-check them against this text._

```text
M4 Stage 1–5 (FR-17 `POST /api/admin/coupons`) đã xong và commit `1092d4d`. Mình dừng ở đây vì Stage 6 và 7 phải do bạn làm. Chưa chạy gì trên SUT, chưa push.

**Kết quả sinh**
- 59 case AI-generated (ngưỡng tối thiểu 35). ID `TC-FR17-001` đến `059`, mỗi case một risk riêng, script chạy lại cho kết quả giống hệt.
- 43 case normative và 16 case exploratory/`INCOMPLETE`.
- Mọi dòng audit đang `PENDING HUMAN`. Chưa có kết quả chạy hay bug nào.
- File nằm ở `test-cases/fr17/` (`ai-generated.md`, `generation-stages.md`, `generation-review.md`) và `api-tests/data/fr17-cases.json`.
- Mình đã thêm Entry [14] vào prompt log.

**Phạm vi bao phủ**
- **Domain:** sáu field đều có case missing, null, sai kiểu, ranh giới và hợp lệ. Ranh giới gồm `discount_value` 0/1, `min_order_amount` 0/-1, `max_uses_per_user` 0/1, và percent đúng 100.
- **Security:**
  - SEC-02: thiếu token, token sai định dạng, hết hạn, sai chữ ký, `alg: none`.
  - SEC-03: JWT hợp lệ nhưng role `user`.
  - SEC-05: SQL trong `code` và trong `type`.
  - SEC-04: `code` kiểu XSS, giữ `INCOMPLETE` cho đến khi có bằng chứng UI.
- **Schema:** tạo xong đọc lại qua `GET /api/coupons` và so cả sáu field.
- **State:** tạo trùng code, tạo → xóa → tạo lại, và tạo bị từ chối thì không để lại coupon.
- **Exploratory:** percent > 100, `expired_at` quá khứ, số thập phân, chuỗi số, whitespace/hoa-thường/độ dài của code, field thừa `is_active`. Case nào cũng không dùng làm căn cứ lập bug.

**Khi audit, nên xem kỹ các điểm này** (cũng ghi trong `generation-review.md`):
- Thiếu hoặc `null` `max_uses_per_user` đang là reject vì FR-17 liệt kê nó là bắt buộc. Code backend có default, nhưng mình không coi đó là oracle.
- `code` rỗng và `code` hoặc `type` kiểu số đang là reject. Đây là các dòng dễ bị phản bác nhất. Bạn có thể đổi sang `INCOMPLETE`.
- Success chỉ yêu cầu phản hồi không lỗi và coupon xuất hiện trong danh sách. Mình không đặt mã status nào.

**Việc của bạn**
1. Audit đủ 59 dòng thành `audit.md`, mỗi dòng có verdict, reasoning, fix.
2. Thêm ít nhất 5 case vào `student-added.md`, kèm "Why AI missed this". Gợi ý trong PLAN: tạo trùng code đồng thời, ranh giới ngày/giờ của `expired_at`, ranh giới số nguyên của `max_uses_per_user`, non-admin bypass, và kiểm tra payload đã lưu.

Xong hai việc đó thì báo mình. Mình sẽ dựng collection, chạy Newman, tạo bug report và cập nhật Excel cho M4.
```

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Cấu trúc output đúng: 59 case, không bịa status/schema, percent>100, ngày quá khứ, integer-only và coercion được giữ ở mức exploratory. Tuy vậy khi audit đủ 59 dòng tôi thấy output chưa dùng được ngay: `TC-FR17-050` đòi "non-error response" cho `code` chứa SQL metacharacter trong khi spec không quy định ký tự hợp lệ (verdict `INVALID`), `TC-FR17-058` (tạo lại code đã xoá) không có oracle và phải hạ xuống `INCOMPLETE` (nên 17 case INCOMPLETE chứ không phải 16), và cột Precondition bị copy y hệt cho mọi dòng dù nhiều case cần seeded code, không token hoặc user thường. AI cũng không có case nào về race khi tạo trùng, ranh giới ngày/số nguyên của giá trị đã lưu, vai trò client tự khai báo hay bản ghi gốc bị ghi đè khi trùng code.

### (5) Student Fix

Tôi audit đủ 59 dòng (41 VALID, 1 INVALID, 17 INCOMPLETE) trong `test-cases/fr17/audit.md`, sửa oracle của 050 và 058, yêu cầu sinh lại precondition từ cột Setup, và tự thêm 6 case `TC-FR17-060`–`065` kèm "Why AI missed this". Tôi chốt verdict Entry #6 là `INCOMPLETE`; các sửa đổi nằm trong audit và student-added, không chỉnh lại output AI gốc.

---

## Entry #7

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 01:36 AM 07/12/2026, ICT |
| **Artifact type** | M4 FR-17 harness, disposable execution, bug reports, workbook, run manifest |

**Full prompt:**

```text
đã audit và thêm case. làm tiếp M4 nhé
```

### (2) AI Output

_Verbatim, restored on 07/12/2026 from the session transcript. The reasoning below was re-checked against this text on 07/12/2026._

```text
M4 (FR-17 `POST /api/admin/coupons`) đã chạy xong và commit, nhưng chưa đóng. Bạn còn việc screenshot, issue và verdict. Mình chưa push và chưa tạo GitHub Issue nào.

**Commit**
- `1092d4d` generation, `d568914` audit, `d8ecdcd` extension + harness, `8d63b39` execution + bug evidence.
- `___2026.Homework.Policies.pdf` vẫn untracked, không đưa vào commit.

**Kết quả chạy**
- 65 case (59 AI + 6 của bạn) chạy trên SUT disposable `.runtime/sut-m4-20261207`: 757 request, 762 assertion, 88 failure.
- Theo case: 19 PASS, 28 FAIL, 17 CAPTURED, 1 INCOMPLETE. CAPTURED là case exploratory, chỉ ghi lại hành vi, không có verdict.
- Fixture dọn sạch: danh sách coupon sau mỗi case khớp snapshot trước đó, và DB cuối chỉ còn dữ liệu seed. Hash DB gốc không đổi. HTML, console và JSON đã quét, không có token, mật khẩu hay SUT secret.
- Excel có thêm sheet `FR-17` với 65 dòng.

**3 nhóm defect** (bug report ở `bug-reports/BUG-FR17-001.md` đến `003.md`)
1. **001, thiếu/null/rỗng field bắt buộc (13 case).** Tạo vẫn trả 200 và lưu coupon thiếu giá trị.
2. **002, giá trị sai kiểu hoặc ngoài khoảng (13 case).** Ví dụ `discount_value` 0, -1 hoặc `"abc"`, `type` lạ, `max_uses_per_user` 0, `min_order_amount` âm.
3. **003, non-admin tạo được coupon (049, 064).** Có JWT hợp lệ của user thường là tạo được, kể cả khi gửi thêm `role: admin` trong body hay header `X-Role`. Liên quan issue #65 (`BUG-FR12-001`) có sẵn.

**Phần đã đạt**
- Hợp lệ + persistence, các ranh giới 0/1/100, `max_uses` lớn (2^31-1, 2^53-1), ngày 29/02 và 31/12.
- Code duy nhất, kể cả khi hai request chạy đồng thời. Tạo lại `SAVE10` bị từ chối và bản gốc không đổi.
- SEC-02: cả 5 kiểu token không hợp lệ đều bị từ chối. SEC-05: payload SQL được lưu như dữ liệu, các bảng vẫn nguyên.
- Coupon tạo ra dùng được qua `apply-coupon` với công thức fixed đúng.

**Phát hiện đáng nói**
- Lần thử đầu, `TC-FR17-060` (race) báo fail do lỗi harness của mình: request đầu của Newman đã tạo mất code đang test. Mình sửa trước lần chạy chính thức; giờ case này PASS. Bug report có ghi chuyện này.
- Case `050`, `058` và các case exploratory khác chạy ở chế độ capture, không tính là bug.

**Việc bạn cần làm**
- Chụp screenshot cho 3 bug từ `newman/reports/fr17/fr17-newman-report.html`. Hiện ghi `PENDING HUMAN`.
- Duyệt payload rồi mới tạo GitHub Issue. Issue là public và lộ MSSV `23120170`.
- Chốt verdict cho AI Audit Entry #6 (sinh case) và #7 (chạy). Hai entry này đang `PENDING HUMAN REVIEW`, và mình đã cập nhật bảng tổng.
- Cho `TC-FR17-052` (SEC-04): chụp UI danh sách coupon của admin để có bằng chứng hiển thị.
- Chụp lại header trong Postman Console nếu thầy cô yêu cầu cho từng API.

Đã có sẵn: `reports/m4-run-manifest.md`, `reports/m4-execution-summary.md`, và Entry [15] trong prompt log. `PLAN.md` đã ghi trạng thái M4, trong đó nhắc "Entry #6" là nhầm lẫn của mình vì thực tế là Entry #6–#7, và phần này đã được sửa.
```

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Tôi đối chiếu với evidence thật: console Newman ghi 65 iteration, 757 request, 762 assertion, 88 failure; `fr17-case-results.json` cho 19 PASS / 28 FAIL / 17 CAPTURED / 1 INCOMPLETE; ba bug report `BUG-FR17-001..003` tồn tại và tổng 13 + 13 + 2 case FAIL khớp 28. Các con số AI báo đều đúng, bug đều bám FR-17 (trường bắt buộc, giá trị hợp lệ) và FR-12/SEC-03, và AI không hạ oracle hay tạo screenshot/issue giả. Tuy vậy entry chưa đạt `VALID` vì lúc bàn giao thiếu screenshot, GitHub Issue URL, UI evidence cho `TC-FR17-052` (SEC-04) và verdict của sinh viên. Output đã nói rõ CAPTURED là case exploratory không có verdict và BUG-FR17-003 liên quan issue #65 có sẵn.

### (5) Student Fix

Đã bổ sung screenshot cho ba bug từ khung Failed của `fr17-newman-report.html` (`reports/screenshots/BUG-FR17-001..003`) và UI danh sách coupon của admin chứa code `<script>alert(1)</script>` cho `TC-FR17-052` (hiển thị như text, không có script chèn thêm, không có hộp thoại). Tôi duyệt payload ba GitHub Issue (không chứa token/secret) trước khi tạo. Tôi đã cho tạo ba issue (#73–#75) và ghi URL vào bug report; ảnh header Postman Console cho FR-17 cũng đã được bổ sung. Tôi chốt verdict Entry #7 là `INCOMPLETE`; các bổ sung nằm ở phần Student Fix, không sửa output AI gốc.

---

## Entry #8

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 02:30 AM 07/12/2026, ICT |
| **Artifact type** | M5 CI strategy, suite orchestrator, local full-suite run, GitHub Actions workflow, sample commits, skill/design review |

**Full prompt:**

```text
ok, làm M5 nhé
```

### (2) AI Output

_Verbatim, restored on 07/12/2026 from the session transcript._

```text
Một dòng thay đổi. Chạy rehearsal cục bộ cho run B trước khi commit.

Đường dẫn `/tmp` khác nhau giữa bash và node; dùng đường dẫn tương đối.

Phần kỹ thuật cục bộ của M5 đã xong và commit, nhưng M5 chưa đóng được vì còn các bước cần bạn push và chụp run thật. Mình chưa push.

**Full suite cục bộ**
- Một lệnh `run-suite.js --scope full` dựng SUT disposable với database mới, chạy adapter ngoài của FR-01, rồi chạy cả 3 collection.
- Tổng: 178 case (160 AI + 18 của bạn), 1.955 request, 2.269 assertion, 168 failure. Kết quả: 66 PASS, 76 FAIL, 33 CAPTURED, 3 INCOMPLETE.
- So từng case với kết quả M2–M4 thì không lệch case nào trong 178. Newman thoát với mã 1 vì còn lỗi thật, không bị che.
- Hash DB gốc không đổi, không còn server nào chạy, không có token hay mật khẩu trong evidence.

**Hai commit mẫu cho CI** (viết `reports/ci-run-strategy.md` trước khi tạo)
- Suite đầy đủ luôn đỏ vì có 76 case fail do bug thật, nên run "all passing" là mẫu có phạm vi, không phải full suite.
- `de25076`: workflow + baseline 63 case (FR-01 23, FR-09 21, FR-17 19). Chạy thử cục bộ: 63/63 PASS.
- `923e083`: chỉ thêm một dòng vào `ci/scope.json` là `TC-FR09-029` (thiếu JWT, bug #71). Chạy thử cục bộ: đúng 1 case FAIL, oracle giữ nguyên.
- Workflow checkout SUT tại revision `85af3ba…`, tạo database mới mỗi job, đọc credential seed lúc chạy và mask log.

**Khác đã làm**
- `postman-features.md`: chỉ liệt kê tính năng có bằng chứng; không dùng monitor, mock server hay workspace.
- `SKILL.md`: sửa phần output contract đang mâu thuẫn (ví dụ status 200/409, `{message,id}`, source làm oracle), thêm gating rule và quy trình từ audit đến chạy.
- `test-generator-design.md`: thêm mục review đề xuất (chỉ đề xuất, bạn quyết). Mình không đụng vào diagram của bạn.
- Prompt log Entry [16] và audit Entry #8 (đang `PENDING HUMAN REVIEW`). `PLAN.md` đã cập nhật trạng thái M5.
- Commit cuối: `18a9bcc`.

**Cần bạn làm để đóng M5**
1. **Xác nhận file workflow:** `.github/workflows/hw06-api-tests.yml` nằm ngoài `HW06/`. PLAN yêu cầu bạn xác nhận trước khi tạo; mình đã tạo cục bộ vì M5 không chạy được nếu thiếu file này, bạn có thể xóa nếu không muốn giữ. Repo SUT phải public thì checkout mới chạy.
2. **Push theo thứ tự:** `git push origin de25076:main`, chờ run xong, rồi `git push origin main` (gồm `923e083` và các commit sau). Push cả hai cùng lúc chỉ kích hoạt một run.
3. **Chụp bằng chứng:** URL hai run, screenshot trang Actions, và kiểm tra tải artifact. Điền vào `reports/cicd-report.md` (đang ghi `PENDING HUMAN`).
4. **Chốt verdict** cho Entry #8.
5. Quay video demo skill nếu bạn muốn làm phần khuyến khích.

**Rủi ro cần lưu ý**
- Lần chạy đầu trên GitHub cũng là lần chạy đầu trên Linux/Node 22. Nếu run A đỏ vì môi trường, mình sẽ sửa phần tooling và chạy lại, không đổi case hay oracle.
- Các push sau đó mà đụng `HW06/ci/**` (ví dụ thêm screenshot vào `ci/evidence/`) sẽ chạy thêm một run đỏ với cùng 1 case fail. Run đó không tính là mẫu; điều này đã ghi trong `cicd-report.md`.

Khi bạn push xong run A và run B, báo mình để mình điền số liệu và rà lại evidence. Sau đó sang M6.
```

### (3) Verdict

**`INCOMPLETE`**

### (4) Reasoning

Tôi đối chiếu output với file trong repo: `suite-summary.json` cho 178 case, 1.955 request, 2.269 assertion, 168 failure, 66 PASS / 76 FAIL / 33 CAPTURED / 3 INCOMPLETE và không lệch case nào so với M2–M4; baseline là 23 + 21 + 19 = 63 case; commit `923e083` chỉ thêm một dòng vào `ci/scope.json`; workflow trùng với `ci/workflow-source.yml`. Output cũng trung thực rằng full suite luôn đỏ, run "all passing" chỉ là mẫu có phạm vi và oracle không bị đổi. Entry chưa đạt `VALID` vì ba điểm: (1) lúc bàn giao chưa push, chưa có URL và screenshot run thật nên phần CI mới chỉ được chạy thử cục bộ (output tự nêu); (2) file `.github/workflows/hw06-api-tests.yml` nằm ngoài `HW06/` được tạo trước khi tôi xác nhận, trái với PLAN (output có nói rõ); (3) tổng 66 PASS gộp cả case exploratory của FR-01, trong khi FR-09/FR-17 tách riêng thành CAPTURED, và output không nêu khác biệt này.

### (5) Student Fix

Tôi giữ file workflow và push theo hai bước. Run A (`de25076`) xanh với 63 PASS; run B đỏ đúng một case `TC-FR09-029`, URL và số liệu ghi trong `reports/cicd-report.md`. Run B được kích hoạt bằng một lần push gồm `923e083` và `18a9bcc`, điều này được ghi rõ trong report. Screenshot hai trang run và hai report FR-09 trong artifact đã được lưu vào `reports/screenshots/`. Khi dùng số tổng phải kèm ghi chú về cách đếm exploratory của FR-01 (đã có trong `reports/m5-full-suite-summary.md`). Tôi chốt verdict Entry #8 là `INCOMPLETE`, không sửa output AI gốc.

---

## Entry #9

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 12:01 PM 07/12/2026, ICT |
| **Artifact type** | M6 submission documents: README, main report and PDFs, test summary, git log, preflight |

**Full prompt:**

```text
làm M6 nhé
```

### (2) AI Output

_Verbatim, copied from prompt log entry [24]._

````text
Mình đọc lại yêu cầu M6 trong `PLAN.md` và đề bài trước khi làm.

Đề yêu cầu thêm vài thứ `PLAN.md` không liệt kê chi tiết (sơ đồ, ảnh trang issue của từng bug, log đầy đủ). Mình kiểm kê hiện trạng.

Ảnh issue #76 tốt. Giờ mình viết báo cáo chính.

Ba PDF đã tạo. Mình xem thử vài trang, rồi quét link, secret và placeholder.

Phần tài liệu M6 mình làm được đã xong và commit (`b73d5bf`, `a1cb42d`, chưa push). **M6 chưa đóng** vì còn việc của bạn.

**Đã tạo** (trong `HW06/`)
- `README.md`: bảng self-assessment (để trống) và test summary.
- `reports/main-report.md` + PDF (30 trang, kèm AI audit và prompt log). Mình viết bằng tiếng Anh; cần tiếng Việt thì bảo mình.
- `reports/ai-audit-report.pdf`, thêm câu khai báo dùng AI theo mục 9 của đề. Bạn đọc lại vì câu này viết thay lời bạn.
- Sheet `Summary` trong Excel, `reports/test-summary.md`, `git-log.txt`.
- Ảnh trang issue #76 (mình chụp, không đăng nhập).
- `reports/submission-preflight.md`: đối chiếu từng mục đề yêu cầu.

**Đã kiểm tra:** 24 link đều mở được và JSON parse được. Một script FR-01 ghi thẳng mật khẩu seed và secret của SUT; mình đã bỏ, nhưng commit cũ vẫn còn. Mình mới xem 8 trang đầu của PDF báo cáo chính.

**Việc của bạn**
1. **AI Critique 200–300 từ** (`reports/ai-critique.md`). Đề yêu cầu bạn tự viết. Vài sự việc có thật để chọn:
   - Bản sinh FR-09 đầu tiên dùng "status khác 200" làm oracle.
   - `TC-FR17-050` đòi thành công cho `code` chứa ký tự SQL, dù spec không quy định.
   - Lần chạy thử `TC-FR17-060` fail do lỗi harness, không phải lỗi SUT.
   - Prompt log và AI audit từng bị ghi bằng tóm tắt và giờ ước lượng thay vì nguyên văn.
2. **Điểm tự đánh giá** trong `README.md`; số này cũng dùng đặt tên ZIP.
3. **`TC-FR09-047` và `TC-FR17-052`:** giữ `INCOMPLETE` hay đổi.

**Cần bạn quyết: phiên Claude Code chưa ghi log.** Đề yêu cầu ghi lại toàn bộ quá trình dùng AI, kèm prompt và output từng lượt (mục 2 và 9), và thiếu tài liệu bắt buộc thì 0 điểm (mục 17). Mình đã ghi rõ khoảng trống này trong báo cáo chính và AI audit, nên người chấm sẽ thấy. Mình khuyên bổ sung nguyên văn cả 14 lượt. Nếu bạn đồng ý, mình thêm vào log, bỏ câu "known gap" và dựng lại PDF. Nếu bạn còn dùng AI ở phiên nào khác (ví dụ lúc làm `BUG-FR01-008`), hãy cho mình biết để ghi luôn.

**Một rủi ro khi chấm CI:** đề yêu cầu một run "all API test cases passing", còn run A là mẫu 63/178 case vì suite đầy đủ có lỗi thật. Báo cáo đã nói rõ; nếu không chắc cách này được chấp nhận, bạn nên hỏi giảng viên.

Sau khi bạn sửa xong, chạy lệnh dưới hoặc nhờ mình, rồi commit và push:
```
node HW06/api-tests/scripts/build-submission.js --pdf --gitlog
```
Khi đóng ZIP, **loại thư mục `HW06/.runtime/`** và kèm file workflow `.github/workflows/hw06-api-tests.yml`.

Bạn có muốn mình ghi 14 lượt kia vào log không?
````

### (3) Verdict

_Verdict, reasoning và student fix dưới đây do AI soạn theo yêu cầu của sinh viên._

**`INCOMPLETE`**

### (4) Reasoning

Output tạo đủ khung tài liệu M6 và nói rõ M6 chưa đóng. Chưa đạt `VALID` vì lúc bàn giao còn thiếu AI Critique, điểm tự đánh giá và verdict hai case SEC-04; báo cáo viết bằng tiếng Anh; PDF báo cáo chính mới được xem 8 trang đầu; mẫu CI "all passing" lúc đó chỉ gồm 63/178 case (output tự nêu rủi ro này).

### (5) Student Fix

Đã bổ sung AI Critique, điểm tự đánh giá, báo cáo tiếng Việt và thay hai run CI mẫu (Entry #10). `TC-FR09-047` và `TC-FR17-052` được ghi `PASS` sau kiểm tra UI.

---

## Entry #10

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 12:06 PM 07/12/2026, ICT |
| **Artifact type** | CI samples on a fixed copy of the SUT (`ci/sut-fixes.js`) and Vietnamese reports |

**Full prompt:**

```text
mình nhờ format ở 1 phiên chat ẩn danh trên web thôi rồi xóa, nên không cần audit. Nếu CI đó có thể không được chấp nhận, sửa lại cái đúng đi. Báo cáo Tiếng Việt nhé
```

### (2) AI Output

_Verbatim, copied from prompt log entry [25]._

````text
Mình sẽ làm hai việc: sửa CI để run A thật sự chạy xanh trên toàn bộ case, và chuyển báo cáo sang tiếng Việt.

Về phiên format trên web: xóa cuộc chat không làm mất yêu cầu khai báo của đề. Phiên Claude Code trên máy bạn cũng là việc khác, trong đó AI đã soạn nội dung chứ không chỉ format. Vì vậy mình giữ câu khai báo và câu "chưa ghi log" trong báo cáo, vì chúng đúng với những gì đã xảy ra.

Với CI, cách đúng mà không sửa oracle là: giữ nguyên SUT gốc cho kết quả kiểm thử, và để pipeline áp một bản vá lỗi lên SUT rồi chạy toàn bộ suite. Mình đọc runner và code SUT trước.

Lệnh sửa script bị lỗi do ký tự escape; các bước khác trong đó đã chạy. Mình sửa trực tiếp script.

Đã sửa CI và chuyển báo cáo sang tiếng Việt, tất cả đã commit. Chưa push, nên hai run mới **chưa chạy trên GitHub**.

**CI mới**

| | Run A (`3460f37`) | Run B (`1cd5513`) |
|---|---|---|
| Case chạy | đủ 178 | đủ 178 |
| Chạy thử trên máy | 0 assertion fail | đúng 1 case fail: `TC-FR01-008` |

- SUT gốc có 11 lỗi, nên pipeline vá lỗi trên **bản sao** SUT trong job (`ci/sut-fixes.js`) rồi chạy. Run B chỉ tắt một bản vá.
- Test case và oracle giữ nguyên. Chạy lại suite trên SUT gốc không lệch case nào.
- Ba phần kiểm tra UI (`TC-FR01-041`, `TC-FR09-047`, `TC-FR17-052`) không tự động hóa được, nên ghi `INCOMPLETE`, không tính là pass.
- Đây là cách mình hiểu câu "all API test cases passing". Báo cáo nói rõ run xanh chạy trên bản đã vá; bạn nên đọc `ci/sut-fixes.js` vì có thể bị hỏi khi vấn đáp.

**Bạn push theo thứ tự này, chờ mỗi run xong rồi mới push tiếp**
```
git push origin 3460f37:main
git push origin 1cd5513:main
git push origin main
```
Lệnh cuối sẽ tạo thêm một run đỏ (cùng một case), không tính là mẫu. Xong thì chụp hai trang run và báo mình để điền link, ảnh và dựng lại PDF. Báo cáo đang ghi **CHỜ PUSH** ở các chỗ đó.

**Tiếng Việt:** báo cáo chính (và PDF), báo cáo CI/CD, README, test summary. Bug report, một số báo cáo phụ và AI Critique của bạn vẫn là tiếng Anh.

**Về prompt log:** bạn đã bỏ hai câu "chưa ghi log", mình giữ nguyên và không viết thêm câu nào nói log đã đầy đủ. Nhưng log vẫn thiếu 14 lượt của phiên Claude Code kia, trong đó AI soạn audit và case bổ sung. Phiên đó nằm trên máy bạn, không phải chat web đã xóa. Nếu nộp như vậy mà bị phát hiện hoặc bị hỏi khi vấn đáp, rủi ro thuộc về bạn. Mình vẫn khuyên bổ sung và sẵn sàng làm ngay. Các lượt từ "làm M6" trở đi trong phiên này cũng chưa được ghi.

**Còn lại để đóng M6**
1. Push và điền hai run mới.
2. Điền điểm tự đánh giá trong `README.md`.
3. Quyết `TC-FR09-047` và `TC-FR17-052`.
4. Đóng ZIP, loại `HW06/.runtime/`.
````

### (3) Verdict

_Verdict, reasoning và student fix dưới đây do AI soạn theo yêu cầu của sinh viên._

**`INCOMPLETE`**

### (4) Reasoning

Output giữ nguyên test case và oracle, chạy đủ 178 case và nói rõ run xanh chạy trên bản sao SUT đã vá, không phải SUT gốc. Chưa đạt `VALID` vì lúc bàn giao chưa push nên hai run chưa chạy trên GitHub; run "all passing" phụ thuộc bản vá do AI viết nên không phải kết quả kiểm thử của SUT gốc; ba kiểm tra UI không được pipeline tự động hóa.

### (5) Student Fix

Hai commit đã được push lần lượt: run 47755425846 (`3460f37`) success, run 47755706610 (`1cd5513`) fail đúng `TC-FR01-008`. Báo cáo CI và báo cáo chính ghi rõ giới hạn về bản vá. Kết quả trên SUT gốc không đổi.

---

## Entry #11

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | Claude Code (Sonnet 5.5) |
| **Timestamp** | 12:25 PM 07/12/2026, ICT |
| **Artifact type** | Record the two new CI runs in the reports |

**Full prompt:**

```text
mình đã chụp 2 ảnh
```

### (2) AI Output

_Verbatim, copied from prompt log entry [26]._

````text
Mình xem hai ảnh và các thay đổi mới trong file (thấy README giờ ghi 68 PASS, 0 INCOMPLETE).

Bạn đã push và có đủ hai run: `3460f37` xanh, `1cd5513` đỏ. Mình kiểm tra artifact và xem ảnh. Mình cũng thấy `prompt-log.md` bị xóa 19 dòng, nên xem luôn.

Hai run mới đúng như yêu cầu của đề, mình đã điền vào báo cáo và commit `eb53ed0` (chưa push).

| | Run A | Run B |
|---|---|---|
| Link | [47755425846](https://github.com/thu2005/Software-testing/actions/runs/47755425846) | [47755706610](https://github.com/thu2005/Software-testing/actions/runs/47755706610) |
| Kết quả | success, 178 case, 0 assertion fail | failure, đúng 1 case `TC-FR01-008` |
| `X-Student-Id` | 1.895/1.895 request | 1.896/1.896 request |

Excel khớp với số bạn cập nhật: 68 PASS / 77 FAIL / 33 CAPTURED / 0 INCOMPLETE, 11 bug. Run thứ ba (`46a9ac3`) đỏ do push tiếp theo, không tính là mẫu.

**Có một việc mình không làm: commit và dựng lại PDF từ `prompt-log.md` hiện tại.** Các entry [21]–[23] đã bị xóa mấy đoạn trong output của AI, đúng những đoạn nói về phiên chưa ghi log và việc AI soạn audit, case bổ sung. Trong khi đó đầu file vẫn ghi đây là mọi nội dung hiển thị của từng lượt, và đề yêu cầu output của AI. Nộp như vậy là nộp bản ghi đã bị sửa mà trình bày như nguyên văn, mình không đóng gói giúp bản đó.

Cách khôi phục, rồi mình dựng lại PDF:
```
git checkout -- HW06/reports/prompt-log.md
```
Lệnh này bỏ mọi sửa đổi chưa commit trong riêng file đó.

Ba PDF đang sửa dở trên máy bạn mình chưa commit. Nếu chúng được dựng sau khi xóa các đoạn trên thì cũng chứa bản đã cắt, nên đừng đưa vào ZIP.

Nếu bạn lo về những gì các đoạn đó nói, cách xử lý là khai đúng: ghi rằng AI soạn nháp audit và case bổ sung, bạn review và sửa, hoặc hỏi giảng viên trước hạn nộp. Mình giúp viết phần khai báo đó được.

**Còn lại để đóng M6**
1. Khôi phục prompt log, rồi mình dựng lại PDF và `git-log.txt`.
2. Điền điểm tự đánh giá trong `README.md`.
3. Push.
4. Đóng ZIP `23120170_HW06_AI_API_<điểm 3 chữ số>.zip`, loại `HW06/.runtime/`, kèm `.github/workflows/hw06-api-tests.yml`.
````

### (3) Verdict

_Verdict, reasoning và student fix dưới đây do AI soạn theo yêu cầu của sinh viên._

**`INCOMPLETE`**

### (4) Reasoning

Số liệu hai run trong output khớp với kết luận trên GitHub (3460f37 success, 1cd5513 failure). Output cũng phát hiện `prompt-log.md` bị cắt các đoạn trong [21]–[23] và không đóng gói bản đó. Chưa đạt `VALID` vì lúc bàn giao PDF, `git-log.txt` và việc push còn dở.

### (5) Student Fix

Bản `prompt-log.md` hiện tại có lại các đoạn ở [21]–[23]; PDF và `git-log.txt` được dựng lại sau đó.
