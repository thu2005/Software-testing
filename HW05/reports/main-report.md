---
title: "HW05 — Performance Testing"
author: "Nguyễn Đoàn Xuân Thu — 23120170"
date: "23/11/2026"
lang: vi-VN
geometry: margin=2cm
papersize: a4
fontsize: 10pt
toc: true
---

# 1. Tóm tắt

Bài làm kiểm thử hiệu năng backend EShop bằng Apache JMeter 5.6.3 trên workflow Coupon
Management:

`Admin Login → Coupons List → Create Coupon → Verify Created → Delete Coupon → Verify Deleted`.

Workflow bao phủ auth-heavy (`POST /api/login`), read-heavy (`GET /api/coupons`) và
transactional (`POST/DELETE /api/admin/coupons`). Scope không trùng Products/Checkout,
Category Management hoặc Admin Orders/Users của các thành viên khác. Source, API specification
và FR-17 không có Dashboard hay Update Coupon, vì vậy hai operation giả định ban đầu bị loại
thay vì sửa SUT.

Ba graded scenario và Endurance đều chạy non-GUI ngày 23/11/2026 bằng một runner có keep-awake,
resource monitor, raw JTL, JMeter log, HTML dashboard, analyzer và cleanup độc lập. Tổng cộng có
325.746 request trong Load/Stress/Spike và 338.921 request trong Endurance; tất cả trả HTTP 200,
không có failed sample, extraction sentinel, CSV exhaustion hoặc coupon còn sót lại.

Public repository: [thu2005/Software-testing](https://github.com/thu2005/Software-testing).

# 2. SUT, môi trường và contract

SUT được kiểm tra tại `http://localhost:3000`, repository `CSC13003-eshop`, branch `main`, commit
`85af3ba`. Working tree của SUT đã có thay đổi cục bộ trước M1 và không bị bài làm khôi phục hay
ghi đè. Môi trường: Windows 11 Pro build 26100, Lenovo 20XW00QNUS, Intel Core i7-1185G7, 4
core/8 logical processor, 34.052.562.944 byte RAM, Node.js 22.16.0, OpenJDK 17.0.17 và JMeter
5.6.3. Hostname là `DESKTOP-S4URBC7`.

| Bước | Contract và oracle chính |
|---:|---|
| 1 | Login HTTP 200; extract JWT; assert `role=admin` |
| 2 | List HTTP 200; body là JSON array |
| 3 | Create HTTP 200; extract numeric `couponId`; assert code/ID |
| 4 | List chứng minh đúng ID/code vừa tạo xuất hiện đúng một lần |
| 5 | Delete dùng ID của cùng thread; assert `Coupon deleted` |
| 6 | List chứng minh ID/code đã biến mất |

Credential được nhập ẩn khi chạy; JWT chỉ tồn tại trong JMeter variable. CSV có 60.000 suffix
duy nhất, `recycle=false`, `stopThread=true`, `shareMode.all`; code hoàn chỉnh được dựng sau khi
đọc row bằng `run_id + couponSuffix`. TearDown chỉ xóa coupon thuộc `run_id`, sau đó runner so
sánh baseline/final count độc lập.

Hardware evidence được chụp trực tiếp từ công cụ Windows trên máy chạy test. Hai ảnh cùng xác
nhận hostname `DESKTOP-S4URBC7`; `dxdiag` còn hiển thị Windows 11 Pro 64-bit, Lenovo
20XW00QNUS, Intel Core i7-1185G7 và 32.768 MB RAM.

![System Information — hostname, OS, model và CPU](screenshots/hardware-system-information.png){ width=90% }

![DirectX Diagnostic Tool — hostname, CPU và RAM](screenshots/hardware-dxdiag.png){ width=90% }

# 3. AI-assisted design và human review

Calibration thực thi cùng journey ở 1/2/4/8/16/32 VU, sau đó xác nhận 8/12/16 VU bằng ramp cố
định. Từ 12 đến 16 VU, throughput giảm từ 392,94 xuống 385,26 request/s trong khi p95 tăng
24→35 ms; probe 32 VU đạt p95 286 ms. Knee được đặt khoảng 12–16 VU, không gán nguyên nhân cho
SQLite vì chưa có profiling.

| Scenario | Workload model | Lý do |
|---|---|---|
| Load | 8 VU, ramp 8 s, duration 360 s | Mức ổn định dưới knee |
| Stress | 4→8→12→16 VU, mỗi stage 90 s | Đi qua knee tới 2× Load |
| Spike | baseline 8 VU; thêm 16 VU ở hai burst 30 s | Burst đạt 24 VU = 3× Load và có recovery |
| Endurance | 8 VU, ramp 8 s, duration 900 s | Sustained load đã xác nhận |

Ba listener khác nhau là Summary Report, Aggregate Report và View Results Tree (errors only).
Metric graded lấy từ headless raw JTL, không lấy từ GUI listener. Human review đã sửa các lỗi AI
quan trọng: global-count assertion không concurrency-safe; coupon code được evaluate trước CSV;
dotted property/PowerShell array bị truyền sai; monitor CIM không chạy trong sandbox; thiếu
tearDown khi scheduler dừng giữa journey; và ramp calibration ban đầu quá dài so với probe.

# 4. Kết quả Load, Stress và Spike

Analyzer dùng nearest-rank percentile trên raw JTL. Throughput lấy từ timestamp sample đầu tới
thời điểm hoàn tất sample cuối.

| Scenario | Samples | p50 ms | p95 ms | p99 ms | Error | Throughput req/s | Cleanup |
|---|---:|---:|---:|---:|---:|---:|---|
| Load | 114.736 | 6 | 17 | 38 | 0,0000% | 319,0266 | PASS 4→4 |
| Stress | 109.853 | 11 | 31 | 51 | 0,0000% | 305,3813 | PASS 4→4 |
| Spike | 101.157 | 8 | 46 | 61 | 0,0000% | 337,7416 | PASS 4→4 |

Stress và Spike tăng p95 đúng hướng kỳ vọng khi vượt knee/burst, nhưng không phát sinh error hay
crash. Resource CSV liên tục và cho thấy backend không bão hòa tổng CPU: peak lần lượt khoảng
15,875% (Load), 16,034% (Stress) và 16,151% (Spike). RSS peak là 173,332 MB, 175,789 MB và
177,406 MB. Các con số này mô tả đúng run trên máy này, không chứng minh capacity tối đa.

Evidence mỗi run gồm JMX, raw JTL, log, HTML, resource CSV, analyzer output và PNG trong
`reports/screenshots/`. Manifest ghi thời gian bắt đầu/kết thúc, số sample, sentinel count và
cleanup. Chênh lệch tối đa một iteration mỗi VU ở sampler cuối là scheduler-boundary partial,
không phải failed workflow: mọi sample đều success và cleanup độc lập trả catalogue về bốn seed.

![Load: runner và backend resource trong cùng frame](screenshots/23120170_Load_20261123.png){ width=85% }

# 5. Endurance threshold

Endurance 8 VU có 338.921 request trong 899,770 giây, p50/p95/p99 = 3/11/19 ms, error 0% và
full-run throughput 376,6752 request/s. Sau ba phút warm-up, 12 phút cuối giữ 397,0574 request/s
(khoảng 66,18 complete workflow/s); bốn cửa sổ ba phút đạt 392,839–401,933 request/s với p95
7–8 ms và không lỗi. Đây là maximum stable rate quan sát được cho profile 8 VU, không phải
absolute hardware maximum.

Trong active window, CPU backend trung bình/p95/max là 7,850/12,015/14,675%; RSS average/max
84,517/163,117 MB; private memory max 198,840 MB. RSS slope sau phút 3 khoảng +1,9997 MB/phút
chỉ là tín hiệu follow-up. Một run 15 phút không đủ kết luận memory leak; cần repeat 30–60 phút
kèm heap/GC telemetry.

Provisional regression gate cho đúng máy/profile này: ALL p95 ≤25 ms, write p95 ≤30 ms,
post-warm-up p95 mỗi cửa sổ ≤15 ms, throughput ≥350 request/s và error ≤0,1%. Extraction/CSV
sentinel hoặc cleanup fail làm invalid evidence trước khi so metric.

# 6. Task 2 — AI analysis và misinterpretation hunt

| AI/diễn giải dễ sai | Kết luận đã sửa bằng evidence |
|---|---|
| “397 workflow/s” | 397,0574 là request/s; workflow sáu request chỉ khoảng 66,18/s. |
| CPU thấp chứng minh còn capacity lớn | Chỉ chứng minh 8 VU không CPU-bound; chưa loại I/O, DB, event loop hoặc harness. |
| RSS tăng nghĩa là leak | Có GC/reclamation; cần run dài lặp lại và post-GC baseline. |
| HTML p95 là giá trị duy nhất đúng | Dashboard bucketing lệch raw nearest-rank 1–4 ms; report dùng raw nhất quán. |
| Unequal label count là failed workflow | Là scheduler-boundary partial; zero failed sample và cleanup PASS. |
| Endurance tìm ra hardware maximum | Chỉ chứng minh stable 8-VU profile. |

Tách warm-up là optimization khả thi. Heap/GC profiling và database query-plan/index review cần
thí nghiệm. Caching, horizontal scaling hoặc database rewrite bị phân loại hallucinated từ evidence
hiện có vì latency ổn định, CPU thấp và error bằng zero; không claim cải thiện nếu chưa có
before/after experiment.

# 7. Defect và issue triage

Negative authorization test phát hiện `BUG-FR12-001`: user role thường gọi
`POST /api/admin/coupons` nhận HTTP 200 thay vì 401/403. Coupon evidence đã được cleanup, raw JTL
và PNG được giữ; issue công khai là [CSC13003_eshop #65](https://github.com/thu2005/CSC13003_eshop/issues/65).
Đây là functional access-control defect, không phải performance defect. Không tạo issue giả cho
CSV collision, assertion lỗi, lockout, SUT tắt hoặc harness saturation. Bốn graded run không cung
cấp bằng chứng cho performance bug mới.

# 8. Task 3 — Continuous performance testing

Pipeline đề xuất theo dõi event và changed path: docs-only skip; frontend/unknown chạy Smoke;
coupon/auth hoặc main push chạy Smoke+Load; database/runtime/high-risk chạy Smoke+Load+Stress;
weekly/release/manual chạy full suite. Mỗi run kiểm tra evidence integrity, bỏ warm-up rồi so
per-label raw p95 với baseline cùng hardware/profile.

Regression p95 chỉ đáng ngờ khi đồng thời tăng ≥20% và ≥5 ms; thêm gate error >0,1% hoặc ALL
throughput giảm ≥15%. Breach đầu chạy hai confirmation và dùng median. Baseline chỉ được human
promote; harness-change run không đủ điều kiện. Full suite khoảng 38–45 phút nên path/risk routing
giảm chi phí và queue; dual gate cùng confirmation giảm false alarm nhưng có thể bỏ sót regression
nhỏ. Flow chart đầy đủ và retention/security policy nằm trong
[continuous-testing/proposal.md](../continuous-testing/proposal.md).

# 9. Agent Skill và video

`perf-test-workflow` đóng gói chín bước Map→Calibrate→Model data→Wire→Generate→Prepare state→
Run→Collect→Analyse. Skill giữ các trap đã quan sát thật: extractor sentinel, CSV collision,
lockout, credential trên command line, scheduler partial, dashboard/raw percentile và short-run
RSS slope. Skill demo dùng chính nhóm Coupon Management, không claim deployment CI chưa tồn tại.

- [Performance Testing Demo — 28:09](https://youtu.be/rPJFZyzCg3k)
- [Agent Skill Demo — 10:40](https://www.youtube.com/watch?v=4-v2rsz3xUM)

Hai URL và public repository đã trả HTTP 200 trong M6 preflight ngày 23/11/2026.

# 10. AI Critique (200–300 words)

Trong HW05, AI hữu ích khi biến yêu cầu thành workflow kiểm tra được, nhưng nhiều output ban đầu
chỉ “hợp lý” chứ chưa đúng với SUT. Entry #1 đề xuất Dashboard và Update Coupon dù source không
có endpoint tương ứng vì AI chưa đối chiếu contract. Các Entry #4–#10 cho thấy lỗi nghiêm trọng
hơn trong thực thi: global-count assertion tạo false failure khi chạy đồng thời, `couponCode`
được dựng trước lúc đọc CSV gây collision, PowerShell truyền mảng sai làm sinh hàng nghìn thread,
và CIM monitor bị sandbox chặn. AI cũng diễn giải plateau như bằng chứng của SQLite, trong khi dữ
liệu chỉ chứng minh throughput ngừng tăng và latency tăng. Entry #17–#20 cho thấy đọc số tổng hợp
mà không tách request/workflow, warm-up và scheduler-boundary partial iteration có thể tạo claim
capacity hoặc failure sai. Entry #21–#22 tiếp tục phát hiện default path PowerShell và JMeter
option `-p` không an toàn dù proposal nhìn hoàn chỉnh.

Các lỗi này xuất hiện vì mô hình ưu tiên quy trình phổ quát, trong khi contract cục bộ, thứ tự
evaluate của JMeter, semantics PowerShell và noise phần cứng chỉ lộ ra khi chạy thật. Cách khắc
phục là đặt evidence gate sau từng bước: parse JMX, smoke một iteration, kiểm tra sentinel và
cleanup, tái tính percentile từ raw JTL, rồi giữ run lỗi harness ngoài kết luận SUT. Nguyên tắc
mình rút ra là không hỏi AI “hệ thống có nhanh không”, mà yêu cầu một claim nhỏ, nguồn dữ liệu
cụ thể và oracle có thể bác bỏ. AI nên đề xuất và tự động hóa; sinh viên vẫn phải sở hữu contract,
phân loại lỗi và quyết định cuối. Bản riêng nằm tại [ai-critique.md](ai-critique.md).

# 11. Hạn chế và kết luận

Kết quả chỉ đại diện localhost, hardware và SUT commit đã ghi. Calibration không có DB/event-loop
profiling; Endurance 15 phút không đủ kết luận leak; continuous pipeline mới là executable policy
prototype chứ chưa deploy GitHub Actions. Hardware evidence từ System Information và `dxdiag`
đã được đối chiếu với bảng spec; đây không phải benchmark trên production hardware.

Trong phạm vi này, cả ba scenario và Endurance đều hợp lệ, zero error và cleanup PASS. Load ổn
định dưới knee; Stress/Spike làm tăng latency mà không gây failure; Endurance chứng minh sustained
397,0574 request/s sau warm-up ở 8 VU. AI output được giữ trong prompt/audit log, các lỗi của AI
được sửa bằng contract và raw evidence, và Task 3 nêu rõ regression/noise/cost trade-off.

# 12. Self-assessment

| Tiêu chí | Tối đa | Tự đánh giá | Evidence |
|---|---:|---:|---|
| Task 1 — Load | 30 | 30 | Plan, JTL, HTML, resource, screenshot, analyzer |
| Task 1 — Stress | 20 | 20 | Staircase qua knee; evidence đầy đủ |
| Task 1 — Spike | 20 | 20 | Hai burst 24 VU và recovery; evidence đầy đủ |
| Task 2 | 10 | 10 | Raw recomputation, misinterpretation hunt, optimization review |
| Task 3 | 10 | 10 | Decision policy, flow chart, regression/noise/cost |
| Agent Skill | 10 | 10 | Skill đã review và video end-to-end |
| **Tổng** | **100** | **100** | Provisional; chờ final M6 commit, Git-log refresh và ZIP verification |
