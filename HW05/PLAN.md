# Kế hoạch thực hiện HW05 — Performance Testing

## 1. Scope đã chốt

- SUT: `CSC13003-eshop/`; mọi deliverable nằm trong `Software-testing/HW05/`.
- Công cụ chính: Apache JMeter, chạy graded runs ở chế độ non-GUI.
- Một workflow chung cho Load, Stress và Spike:

  `Admin Login → Coupons List → Create Coupon → Verify Coupons List → Delete Coupon → Verify Deletion`

- Ba nhóm endpoint:
  - Auth-heavy: `POST /api/login`.
  - Read-heavy: `GET /api/coupons` trước và sau các thao tác ghi.
  - Transactional: `POST /api/admin/coupons`,
    `DELETE /api/admin/coupons/${couponId}`.
- MSSV dùng trong tên test plan: `23120170`.

### Kiểm tra trùng scope và contract

Coupon Management được giữ làm scope chính vì không trùng ba workflow đã được các thành
viên khác chọn:

| Thành viên đã chọn | Scope chính | Endpoint ghi dữ liệu |
|---|---|---|
| Workflow 1 | Products / Cart / Checkout | `POST /api/cart`, `POST /api/checkout` |
| Workflow 2 | Category Management | `POST/PUT/DELETE /api/categories` |
| Workflow 3 | Admin Orders / Users | `PUT /api/admin/orders/:id/status` |
| **HW05 này** | **Coupon Management** | **`POST/DELETE /api/admin/coupons`** |

Workflow ban đầu có Dashboard và Update Coupon, nhưng source hiện tại không có
`GET /api/admin/dashboard` hoặc bất kỳ `PUT` coupon nào. FR-17 và
`api_specification.md` chỉ yêu cầu Create / View / Delete. Vì vậy hai bước không tồn tại
được bỏ khỏi test workflow thay vì tự sửa SUT. M1 vẫn phải smoke-test contract thật trước
khi tạo tải.

## 2. Nguyên tắc thực hiện

- Ba graded plan phải chạy cùng một end-to-end workflow và chỉ khác workload model.
- AI được dùng theo từng bước: map sampler, chọn workload, thiết kế CSV, wire extractor /
  assertion, generate plan, phân tích log; không dùng một prompt chung cho toàn bộ bài.
- Thông số VU, ramp-up và think-time được chọn từ calibration, không điền theo cảm tính.
- Mỗi coupon iteration dùng `code` riêng; `couponId` phải được extract từ Create rồi truyền
  cho Delete trong đúng thread để tránh collision giữa VU.
- Mỗi sampler có assertion HTTP và semantic assertion; extractor có giá trị lỗi rõ ràng
  như `EXTRACTION_FAILED` để không tạo false success.
- Metric trong report phải tái tính được từ raw `.jtl`; không lấy số chỉ từ graph.
- Evidence thật (JTL, resource usage, screenshot, video, hardware) không do AI tạo.
- `reports/prompt-log.md` ghi mọi interaction; `reports/ai-audit-report.md` ghi các output /
  quyết định quan trọng cùng human verdict. Prompt và output phải giữ nguyên văn.
- Commit theo milestone bằng lịch sử thật; không amend, không backdate, không push. Chỉ
  commit khi sinh viên yêu cầu ở bước tương ứng.

## 3. Cấu trúc output dự kiến

```text
HW05/
├── PLAN.md
├── README.md
├── submission-checklist.md
├── perf/
│   ├── config/
│   ├── data/
│   ├── plans/jmeter/
│   ├── results/{jtl,html,resource}/
│   └── scripts/
├── reports/
│   ├── main-report.md
│   ├── main-report.pdf
│   ├── prompt-log.md
│   ├── ai-audit-report.{md,pdf}
│   ├── ai-critique.{md,pdf}
│   ├── run-manifest.md
│   └── screenshots/
├── bug-reports/
├── continuous-testing/
└── git-log.txt
```

Thư mục HTML report và tên run được tạo từ execution thật; không tạo placeholder giả làm
evidence.

## 4. Milestones

### M1 — Baseline, contract và data model

**Trạng thái:** Hoàn tất ngày 22/11/2026. Positive smoke PASS với sáu request, coupon count
`4 → 5 → 4`, cleanup verified; CSV có 1.000 row duy nhất và 0 row sai schema. JMeter 5.6.3
đã chạy thành công với JDK 17. Negative authorization check phát hiện `BUG-FR12-001`:
role `user` tạo coupon qua admin endpoint và nhận HTTP 200; test data đã cleanup.

**Mục tiêu:** chốt một workflow có thể chạy đúng trên SUT trước khi tạo tải.

- Đối chiếu PDF, `README.md`, `api_specification.md`, backend routes và frontend calls.
- Xác nhận base URL, admin credential/seed, Authorization header, request/response body,
  status code và quyền admin cho từng sampler.
- Xác nhận scope Coupon Management không trùng ba workflow đã khai báo; ghi traceability
  FR-02, FR-12 và FR-17.
- Chạy smoke sequence một lần bằng API client; Create phải trả JSON field `id`, extractor
  lưu field này thành biến JMeter `couponId`, Delete dùng đúng ID, hai lần GET chứng minh
  coupon xuất hiện rồi biến mất, và cuối journey không để lại coupon rác.
- Thiết kế CSV đủ số iteration: dữ liệu đăng nhập và coupon code/payload duy nhất, không
  recycle dữ liệu mutable khi concurrent run.
- Ghi baseline môi trường: SUT commit, working-tree caveat, JMeter/Java/Node/OS và hardware.

**Quality gate:** cả workflow chạy tuần tự thành công, contract table hoàn chỉnh và dữ liệu
không collision. Nếu chưa đạt thì dừng ở M1.

**Output:** contract/workflow table trong report, CSV schema/generator, smoke evidence và
environment baseline.

### M2 — Calibration và ba test plan

**Trạng thái:** Hoàn tất ngày 23/11/2026 sau review độc lập raw evidence. Calibration chốt
knee khoảng 12–16 VU; Load dùng 8 VU, Stress tăng 4→8→12→16 VU và Spike đạt 24 VU. Ba
plan ngày `20261123` parse/smoke PASS, 0 failed sample, 0 `EXTRACTION_FAILED`; tearDown
cleanup đưa catalogue về 4 coupon seed.

**Mục tiêu:** tạo ba plan đúng kỹ thuật từ số đo ban đầu.

- Tạo probe plan/scripts rồi sweep VU; nếu chưa thấy knee thì sweep arrival rate bằng
  think-time. Theo dõi p95, error type, throughput, CPU/RSS và giới hạn test harness.
- Từ calibration, chốt và giải thích:
  - Load: mức ổn định dưới knee, khoảng 6 phút steady-state.
  - Stress: tăng bậc tới khoảng `2×` Load để tìm degradation/break point.
  - Spike: hai burst ngắn khoảng `3×` Load rồi quan sát recovery.
  - Endurance sẽ dùng mức sustained đã được xác nhận và chạy 10–15 phút ở M4.
- Generate ba plan theo tên `23120170_{Load|Stress|Spike}_YYYYMMDD.jmx`; ngày là ngày
  plan được generate/final-review, không hardcode trong generator. M3 manifest ghi timestamp
  chạy graded thật để không đánh đồng ngày plan với ngày execution.
- Mỗi plan giữ nguyên sampler order, CSV config, extractor, header và assertions.
- Gán ba listener/report type không trùng nhau. Graded metric lấy từ headless run; nếu
  listener GUI nặng chỉ dùng controlled evidence run thì phải disclose.
- Validate XML, unresolved marker, CSV exhaustion policy và dry-run nhỏ trước graded run.
- Human review riêng cho workload, account-lockout handling, assertion và cleanup.

**Quality gate:** ba plan parse được, smoke pass, không còn marker, không dùng hardcoded
`couponId`, và mọi tham số có calibration evidence.

**Output:** probe/calibration evidence, ba `.jmx`, config/data/scripts và review notes.

### M3 — Chạy Load, Stress và Spike, thu evidence

**Trạng thái:** Hoàn tất ngày 23/11/2026. Cả ba graded run Load, Stress và Spike đều
`complete`, không có failed sample, extraction marker hay CSV-exhaustion signal; cleanup
đều PASS. Mỗi run có raw JTL, log, HTML, resource CSV, analyzer output, screenshot và video.

**Mục tiêu:** tạo bộ execution evidence đầy đủ và có thể tái kiểm tra.

- Chạy từng scenario qua một runner thống nhất: kiểm tra SUT, reset state/lockout, seed data,
  bật keep-awake, chạy JMeter non-GUI, monitor backend CPU/RSS và ghi manifest.
- Mỗi run phải có raw `.jtl`, JMeter log, HTML report folder, resource CSV và screenshot
  tool + backend resource monitor trong cùng frame.
- Screenshot/hardware evidence phải cho thấy hostname/spec nhất quán với bài trước.
- Sau mỗi run kiểm tra file không rỗng, timeline không gap, `EXTRACTION_FAILED = 0`, CSV
  không cạn, cleanup thành công và metric tái tính được bằng analyzer.
- Phân loại lỗi: SUT defect, performance threshold breach, hay test-data/harness problem.
  Chỉ bug thật mới tạo Markdown report và GitHub Issue; không biến lỗi plan thành bug SUT.

**Quality gate:** ba graded run hợp lệ, đủ evidence và reproducible metrics. Run bị sleep,
state collision hoặc harness failure phải loại bỏ và chạy lại, không đưa vào report.

**Output:** ba bộ JTL/HTML/resource/screenshot, analyzer output, manifest và bug evidence
nếu có.

### M4 — Endurance threshold và phân tích AI có human review

**Trạng thái:** Hoàn tất graded Endurance và human review ngày 23/11/2026. Run 8 VU kéo dài
15 phút có 338.921 request, 0 lỗi, cleanup PASS; sustained rate sau warm-up khoảng
397,1 request/s. CPU không bão hòa; memory slope là tín hiệu cần run dài/profiling thêm,
chưa đủ bằng chứng để kết luận leak hoặc tạo bug.

**Mục tiêu:** xác định ngưỡng phần cứng và hoàn thành Task 2 bằng raw evidence.

- Chạy endurance 10–15 phút ở sustained load đã xác nhận; báo maximum stable RPS, p95,
  error rate, CPU và memory ceiling bằng số cụ thể.
- Cho AI phân tích raw JTL theo từng label, đề xuất performance thresholds và optimizations.
- Tự tính lại p50/p95/p99, throughput và error rate; lập misinterpretation hunt với từng
  claim AI sai/thiếu, giá trị đúng, JTL/run nguồn và nguyên nhân.
- Phân loại từng optimization là feasible, cần thí nghiệm thêm hoặc hallucinated; không sửa
  SUT để “chứng minh” proposal nếu chưa được yêu cầu.
- Cập nhật report và audit log ngay sau từng artifact/decision quan trọng.

**Quality gate:** mọi con số và nhận định trong Task 2 truy ngược được tới raw JTL/resource
CSV; endurance threshold không vượt quá evidence đo được.

**Output:** endurance evidence, analysis tables, threshold proposal, misinterpretation hunt
và optimization review.

### M5 — Continuous testing proposal, Agent Skill và demo

**Trạng thái:** Hoàn tất ngày 23/11/2026. Proposal, flow chart, executable decision/regression
policy và `perf-test-workflow` đã được human review. Review sửa tham số JMeter `-p` thành `-q`
và bổ sung path thật `frontend-web/` vào policy. Hai video unlisted đã được cung cấp và mở được:
[performance-testing demo](https://youtu.be/rPJFZyzCg3k) và
[Agent Skill demo](https://www.youtube.com/watch?v=4-v2rsz3xUM).

**Mục tiêu:** hoàn thành Task 3 và phần tái sử dụng workflow.

- Đề xuất pipeline theo dõi commit, dùng change/path/risk rules để quyết định chạy smoke,
  Load hay full performance suite, lưu baseline và flag p95 regression.
- Vẽ flow chart; nêu threshold/noise policy, warm-up, repeat/confirmation run, artifact
  retention, cost và false-alarm trade-offs.
- Review và hoàn thiện `perf-test-workflow` skill dựa trên những gì thực sự chạy được; demo
  end-to-end trên một endpoint group, không claim capability chưa kiểm chứng.
- Quay video unlisted YouTube tổng thời lượng ít nhất 6 phút, có narration tiếng Việt,
  JMeter và resource monitor trong cùng frame; gắn link vào README/report.

**Quality gate:** proposal có decision logic và trade-off cụ thể; skill demo có execution
thật và video đáp ứng format đề bài.

**Output:** continuous-testing proposal/flow chart, skill hoàn thiện và demo link.

### M6 — Báo cáo, audit và submission preflight

**Trạng thái:** Đã human review ngày 23/11/2026. Main report, AI Critique và preflight được
đối chiếu với raw evidence; public repo, hai video và issue trả HTTP 200. Hardware evidence thật
từ System Information và `dxdiag` đã có. M6 content đã commit tại `418a02a` và Git log đã
refresh; còn chờ tạo/giải nén kiểm tra ZIP và final push của sinh viên.

**Mục tiêu:** đóng gói một submission tự nhất quán và mở kiểm tra được.

- Hoàn thiện `main-report.md` và PDF, README test summary/self-assessment, AI Audit Report,
  prompt log, AI Critique 200–300 words và `git-log.txt` từ lịch sử thật.
- Đối chiếu tên scenario/date giữa JMX, JTL, HTML, screenshot, manifest và report.
- Mở thử Markdown/PDF/JMX/JTL/HTML/images/video links; quét TODO, placeholder, secret và
  broken link; xác nhận public GitHub repository link.
- Đóng gói `23120170_HW05_AI_Performance_<grade-3-digits>.zip` chỉ sau khi checklist đạt.
- Agent không push. Sinh viên tự push bằng SSH và tự nộp Moodle.

**Quality gate:** `submission-checklist.md` được kiểm tra bằng evidence thật; mọi mục bắt
buộc có file/link tương ứng và ZIP mở được.

## 5. Thứ tự rút gọn

1. M1 — Smoke-test contract Coupon Management và chốt dữ liệu.
2. M2 — Calibrate rồi tạo/review ba plan.
3. M3 — Chạy Load, Stress, Spike và thu evidence.
4. M4 — Endurance, AI analysis và misinterpretation hunt.
5. M5 — Continuous proposal, skill demo và video.
6. M6 — Report, audit, Git log, preflight và ZIP.
