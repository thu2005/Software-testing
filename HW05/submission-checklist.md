# HW05 Submission / Preflight Checklist

> Chỉ đánh dấu `[x]` sau khi đã mở file/link và đối chiếu evidence thật. Checklist này
> không thay thế deliverable và không cho phép đánh dấu trước một run chưa thực hiện.

## 1. Scope và traceability

- [x] Mọi output HW05 cần nộp nằm trong `Software-testing/HW05/`; các PDF/ZIP ngoài thư mục
      là tài liệu đầu vào hoặc bài khác và không được stage vào commit HW05.
- [x] Coupon Management không trùng ba workflow Products/Checkout, Category Management
      và Admin Orders/User Management của các thành viên khác.
- [x] Cùng một end-to-end workflow được dùng cho Load, Stress và Spike.
- [x] Workflow bao phủ auth-heavy, read-heavy và transactional.
- [x] Contract table khớp source/branch SUT thực tế, gồm method, path, auth, payload,
      response, extractor và expected status của từng sampler.
- [x] Workflow chỉ dùng contract có thật: `POST /api/login`, `GET /api/coupons`,
      `POST /api/admin/coupons`, `DELETE /api/admin/coupons/${couponId}`.
- [x] Report giải thích vì sao bỏ Dashboard/Update: source, API spec và FR-17 hiện không có
      hai operation này; không tự sửa SUT để khớp workflow giả định.
- [x] SUT branch/commit, dirty-tree caveat và base URL được ghi trong report.

## 2. Data-driven workflow và test-plan quality

- [x] CSV parameterize coupon payload và có header/schema rõ ràng; credential được cấp lúc
      chạy để không lưu password trong deliverable.
- [x] Mỗi iteration có coupon suffix riêng; data model quy định `recycle=false`,
      `stopThread=true`, `shareMode.all` cho JMeter CSV Data Set.
- [x] Create extract JSON `id` vào biến `couponId`; Delete dùng ID của cùng iteration/thread.
- [x] Mọi sampler có HTTP assertion và assertion nội dung phù hợp.
- [x] Mọi extractor có failure sentinel; không còn silent extraction failure.
- [x] Authorization header dùng JWT được extract từ Login, không hardcode token.
- [x] Smoke evidence: GET sau Create chứng minh coupon tồn tại; GET sau Delete chứng minh
      cleanup thành công. JMeter assertions sẽ được kiểm tra riêng ở M2.
- [x] Account lockout/state reset được xử lý và ghi lại giữa các run khi cần.
- [x] Các thông số threads/VU, ramp-up, duration và think-time có calibration evidence và
      justification, không copy nguyên template.
- [x] Không còn `{{...}}`, placeholder sống hoặc hardcoded execution date trong plan.

## 3. Load / Stress / Spike plans

- [x] Có đúng ba graded plans: Load, Stress và Spike.
- [x] Tên file đúng `23120170_{ScenarioType}_{YYYYMMDD}.jmx`, với ngày plan được
      generate/final-review; manifest giữ timestamp chạy graded thật.
- [x] Ba plan dùng ba listener/report type khác nhau, không lặp.
- [x] Load thể hiện sustained workload ổn định dưới knee.
- [x] Stress tăng tải theo bậc và cho phép xác định degradation/break point.
- [x] Spike có burst và recovery window rõ ràng.
- [x] Cả ba JMX parse được, mở được trong JMeter và smoke-run thành công.
- [x] Human review ghi rõ AI sai/thiếu gì về workload, assertion, lockout hoặc data model,
      nguyên nhân và cách sửa.

## 4. Execution evidence

- [x] Load, Stress và Spike đều được chạy non-GUI bằng runner có kiểm soát.
- [x] Mỗi graded run có raw `.jtl` đầy đủ và không rỗng.
- [x] Mỗi graded run có HTML report folder mở được.
- [x] Mỗi graded run có JMeter log và resource-monitor CSV có dữ liệu.
- [x] Mỗi graded run có screenshot JMeter/tool và backend resource usage trong cùng frame.
- [x] Có System Information và `dxdiag` PNG thật cùng spec table; cả hai hiển thị hostname
      `DESKTOP-S4URBC7` nhất quán.
- [x] Không run nào bị sleep/hibernate hoặc có gap timeline không giải thích được.
- [x] `EXTRACTION_FAILED = 0`, CSV không cạn và cleanup không collision ở các run được dùng.
- [x] Analyzer tái tạo per-label p50/p95/p99, throughput và error rate từ từng raw JTL.
- [x] Run manifest liên kết đúng JMX, JTL, HTML, resource CSV, screenshot và thời gian chạy.
- [x] Test/harness/data error đã được loại khỏi bug SUT và được rerun nếu cần.

## 5. Endurance và issues

- [x] Endurance/soak chạy thực tế khoảng 10–15 phút ở sustained load.
- [x] Báo cáo concrete threshold: maximum stable RPS, p95, error rate, CPU và memory ceiling.
- [x] Endurance threshold được chứng minh bằng raw JTL/resource evidence, không suy đoán.
- [x] Bug/performance issue thật có Markdown report, screenshot, raw JTL row/metric và
      matching GitHub Issue với labels phù hợp.
- [x] Không tạo bug cho CSV exhaustion, extractor lỗi, lockout do plan, SUT tắt hoặc harness
      saturation.
- [x] Nếu không có issue thật, report nói rõ kết quả thay vì tạo issue giả.

## 6. Task 2 — AI analysis và misinterpretation hunt

- [x] AI đã phân tích raw JTL, không chỉ screenshot/graph/summary copy-paste.
- [x] Threshold do AI đề xuất được lưu nguyên output và được human review.
- [x] Mỗi misinterpretation ghi claim của AI, giá trị đúng, sampler/run/JTL nguồn và giải thích.
- [x] Mọi số trong main report tái tính được từ raw logs trong sai số làm tròn.
- [x] Các optimization do AI đề xuất được phân loại feasible / cần kiểm chứng / hallucinated
      và có reasoning dựa trên kiến trúc SUT.
- [x] Không claim optimization đã cải thiện performance nếu chưa có before/after experiment.

## 7. Task 3, Agent Skill và video

- [x] Continuous performance-testing proposal có trigger theo commit/change/risk.
- [x] Proposal có p95 baseline/regression gate, confirmation run và artifact retention.
- [x] Có flow chart hợp lệ và discussion về cost, runtime, noise và false alarms.
- [x] `perf-test-workflow` skill phản ánh workflow đã kiểm chứng, không chứa claim giả.
- [x] Có demo Agent Skill end-to-end trên Coupon Management.
- [x] Hai video YouTube unlisted do sinh viên cung cấp có tổng thời lượng lớn hơn 6 phút
      (performance demo 28:09; Agent Skill demo 10:40).
- [x] Sinh viên xác nhận video có narration tiếng Việt và performance demo cho thấy tool +
      resource monitor theo kịch bản quay đã thực hiện.
- [x] Link video mở được từ README và main report; hai URL trả HTTP 200 trong M6 preflight.

## 8. AI evidence

- [x] `reports/prompt-log.md` ghi nguyên văn mọi prompt/response theo thứ tự thời gian.
- [x] `reports/ai-audit-report.md` audit các artifact/quyết định quan trọng với Tool,
      Timestamp, Prompt, Output, Verdict, Reasoning và Student Fix.
- [x] Verdict phản ánh human review thật; không tự động gắn `VALID`.
- [x] Summary counts/percentages của AI Audit khớp toàn bộ entry.
- [x] AI Audit có mandatory disclosure, conclusion và xác nhận cuối theo yêu cầu review/commit
      của sinh viên ngày 23/11/2026.
- [x] `reports/ai-critique.md` dài 200–300 words, bám lỗi/thiếu sót cụ thể trong audit.
- [x] AI Audit Report và AI Critique có cả Markdown và PDF, export lại sau chỉnh sửa cuối.

## 9. Report, Git và repository

- [x] `reports/main-report.md` bao phủ process, ba scenario, endurance, Task 2, Task 3,
      limitation và conclusion; PDF khớp bản Markdown cuối.
- [x] README có public GitHub repository link, self-assessment table và test summary:
      scenarios, endpoint groups, endurance threshold, số bugs/issues và demo link.
- [x] Có commit thật theo các milestone/scenario/analysis/proposal; không backdate/amend để
      giả lập quy trình.
- [x] `git-log.txt` được export từ lịch sử thật qua commit M6 `418a02a`; metadata commit chứa
      snapshot không thể tự liệt kê chính nó.
- [x] Agent không push; sinh viên tự push qua SSH và xác nhận public links sau khi push.
- [x] Không commit secret/JWT, credential cá nhân, database runtime, dependency folder hoặc
      evidence ngoài scope.

## 10. Final package

- [x] Đã mở/kiểm tra Markdown, PDF, JMX, JTL, HTML index, CSV, screenshots và video links;
      ba PDF đã được export lại sau human review và đọc kiểm tra thành công.
- [x] Tên/date/scenario nhất quán giữa JMX, JTL, HTML, manifest, screenshot và report.
- [x] Không còn TODO bắt buộc, placeholder sống, broken link hoặc claim không có evidence;
      các mục chưa check là hành động tuần tự còn lại (commit/Git log/ZIP/push).
- [ ] ZIP chứa main report MD+PDF, ba JMX, ba raw JTL, ba HTML report folders, data files,
      resource/hardware evidence, README, video link, AI Audit/Critique MD+PDF, Git log,
      bug evidence nếu có và supporting materials.
- [ ] Tên ZIP đúng `23120170_HW05_AI_Performance_<grade>.zip`, trong đó grade là ba chữ số
      từ `000` đến `100`.
- [ ] ZIP giải nén và mở được; self-assessed grade trong filename khớp README.
- [ ] Sinh viên đã push bằng SSH, kiểm tra public repository, rồi tự nộp đúng file lên Moodle.
