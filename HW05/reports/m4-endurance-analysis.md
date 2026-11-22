# M4 Endurance Evidence Review and Analysis

## Verdict

The graded Endurance run is **VALID** as execution evidence. It completed the configured
15-minute workload, retained every required artifact, produced no failed request or harness
sentinel, and returned the coupon catalogue from 4 items to 4 with no run-owned coupon left.
No SUT bug is justified by this run.

This verdict establishes stability at the tested 8-VU workload. It does **not** establish the
absolute capacity of the SUT and does not prove or disprove a memory leak beyond 15 minutes.

## Evidence integrity review

| Check | Result | Evidence |
|---|---:|---|
| Manifest status | PASS | `complete`, cleanup `PASS (4->4, owned=0)` |
| Active JTL span | PASS | 899.770 s, 04:20:12.493–04:35:12.263 Asia/Bangkok |
| Raw samples | PASS | 338,921 rows; all HTTP 200; 0 failed |
| Extractor / CSV / connection signals | PASS | 0 `EXTRACTION_FAILED`, EOF/exhaustion, `BindException`, or OOM markers |
| Timeline continuity | PASS | samples in every active second |
| Resource continuity | PASS | 875 active samples over 899.069 s; maximum gap 1.157 s, none above 2 s |
| HTML dashboard | PASS | `index.html` and `statistics.json` present |
| Screenshot | PASS | terminal and Task Manager in one native frame; active 8 threads and backend PID 12300 visible |
| Cleanup | PASS | baseline 4, final 4, owned 0 |

The eight-sample difference between Login (56,490) and final Verify Deleted (56,482) is a
scheduler-boundary effect: at most one partial iteration per VU was stopped at the 900-second
boundary. It is not an error; the tearDown group removed any run-owned residue and the final
catalogue check passed.

## Metrics recomputed from raw JTL

The project analyzer uses exact nearest-rank percentiles. Throughput is calculated from the
first sample timestamp to the latest sample completion timestamp.

| Label | Samples | p50 ms | p95 ms | p99 ms | Error % | Throughput req/s |
|---|---:|---:|---:|---:|---:|---:|
| **ALL requests** | **338,921** | **3** | **11** | **19** | **0.0000** | **376.6752** |
| 01 Login | 56,490 | 2 | 10 | 19 | 0.0000 | 62.7840 |
| 02 Coupons List - Baseline | 56,490 | 2 | 9 | 17 | 0.0000 | 62.8171 |
| 03 Create Coupon | 56,488 | 4 | 14 | 21 | 0.0000 | 62.8255 |
| 04 Verify Coupon Created | 56,486 | 2 | 8 | 15 | 0.0000 | 62.8312 |
| 05 Delete Coupon | 56,485 | 4 | 12 | 21 | 0.0000 | 62.8468 |
| 06 Verify Coupon Deleted | 56,482 | 2 | 9 | 17 | 0.0000 | 62.8499 |

Create Coupon is the slowest sampler by p95 (14 ms), closely followed by Delete Coupon
(12 ms). These values are still small relative to the measured workload and no sampler has
an error signal.

JMeter's HTML dashboard reports slightly lower p95 values (for example ALL 10 ms and Create
10 ms) because its dashboard percentile calculation/bucketing is not identical to the exact
nearest-rank calculation. The absolute difference is 1–4 ms. This report consistently uses
the reproducible raw-JTL analyzer values.

## Stability over time

| Window | Requests | Request rate | p50 | p95 | p99 | Errors |
|---|---:|---:|---:|---:|---:|---:|
| 0–3 min (ramp/warm-up) | 53,131 | 295.172 req/s | 7 ms | 20 ms | 48 ms | 0 |
| 3–6 min | 70,809 | 393.383 req/s | 3 ms | 8 ms | 13 ms | 0 |
| 6–9 min | 72,348 | 401.933 req/s | 2 ms | 7 ms | 11 ms | 0 |
| 9–12 min | 71,922 | 399.567 req/s | 3 ms | 7 ms | 11 ms | 0 |
| 12–15 min | 70,711 | 392.839 req/s | 3 ms | 8 ms | 12 ms | 0 |

The final 12 minutes sustain **397.0574 request/s** with no latency degradation. Since one
complete workflow contains six requests, this corresponds to about **66.18 completed
workflow iterations/s** after warm-up. The full-run value remains 376.6752 request/s.

Therefore, 397.0574 request/s is the highest sustained request rate demonstrated by this
Endurance run at 8 VU. It is an observed stable rate, not the SUT's absolute maximum.

## Backend resource analysis

| Metric during active workload | Average | p95 | Maximum |
|---|---:|---:|---:|
| CPU, total-machine capacity | 7.850% | 12.015% | 14.675% |
| RSS | 84.517 MB | — | 163.117 MB |
| Private memory | 101.008 MB | — | 198.840 MB |

RSS rose to 163.117 MB during the first two minutes, then dropped to about 58–73 MB,
consistent with a garbage-collection/reclamation event. From minute 3 to the end, the
linear trend is +1.9997 MB/min for RSS and +2.5368 MB/min for private memory; the final
60-second RSS average is 86.716 MB.

This is a follow-up signal, not proof of a leak. A 15-minute run contains too few allocation
and GC cycles to distinguish retained objects from normal Node.js heap growth. A leak claim
requires repeated 30–60 minute runs plus heap/GC telemetry showing that post-GC baselines
continue to rise. No memory bug is filed from the current evidence.

## Provisional thresholds for the 8-VU Endurance profile

These are regression gates derived from this machine and workflow, not universal production
SLOs. They should be confirmed with repeat runs before automation.

| Gate | Proposed threshold | Rationale |
|---|---|---|
| Harness integrity | 0 extraction/CSV-exhaustion markers; cleanup PASS | Any violation invalidates the run |
| Functional reliability | 0 semantic/auth/create/delete failures; total error <= 0.1% | Current evidence is 0%; transactional failures are not acceptable |
| Full-run latency | ALL p95 <= 25 ms; write sampler p95 <= 30 ms | More than 2× the measured 11/14 ms while still detecting a meaningful regression |
| Post-warm-up stability | every 3-minute p95 <= 15 ms | Measured windows are 7–8 ms |
| Post-warm-up throughput | >= 350 request/s at 8 VU | Measured windows are 392.839–401.933 request/s, leaving noise margin |
| CPU saturation | warn at p95 > 80%; fail if > 90% for 60 s | Current p95 is only 12.015%; follows the calibration saturation rule |
| Memory growth | investigate if post-warm-up RSS slope > 5 MB/min or +50 MB in two repeated runs | Current single-run slope is 1.9997 MB/min and is inconclusive |

## Misinterpretation hunt

| Tempting claim | Human-reviewed correction | Source |
|---|---|---|
| “The system supports 397 workflows/s.” | 397.0574 is **request** throughput. The six-request workflow rate is about 66.18/s. | Endurance raw JTL, ALL and six per-label counts |
| “Low CPU proves the server has spare capacity up to a much higher load.” | It proves only that 8 VU did not saturate CPU. Database, event-loop, I/O, or harness limits at higher load were not tested here. | Endurance resource CSV; 8-VU JMX |
| “RSS increased from startup to the end, so there is a memory leak.” | Warm-up reached 163.117 MB and then reclaimed memory. The later +1.9997 MB/min trend needs longer repeated runs and heap/GC evidence. | Endurance resource CSV, minute bins 0–14 |
| “The HTML p95 is the only correct value.” | Dashboard bucketing and exact nearest-rank differ by 1–4 ms. The report uses one documented raw-JTL method consistently. | Raw JTL analyzer vs. HTML `statistics.json` |
| “Unequal per-label counts mean eight failed workflows.” | Threads stopped at the duration boundary; there are 0 failed samples and cleanup returned the catalogue to baseline. | Raw JTL label counts; JMeter log; manifest cleanup |
| “This run found the hardware maximum.” | It demonstrated a stable 8-VU endurance rate only. No capacity sweep was performed in M4. | Endurance JMX and raw JTL only |

## Optimization review

| Proposal | Classification | Review |
|---|---|---|
| Add an explicit warm-up phase and report steady-state separately | Feasible | The first 3 minutes are materially slower; separating warm-up reduces baseline noise. |
| Repeat Endurance for 30–60 minutes with Node heap/GC telemetry | Needs experiment | Required to classify the observed post-minute-3 memory slope. |
| Profile Create/Delete database queries and indexes | Needs experiment | Write p95 is the highest, but 12–14 ms is not a demonstrated bottleneck; query plans must precede an index change. |
| Add caching, horizontal scaling, or rewrite the database | Hallucinated from current evidence | CPU is low, errors are zero, and latency is stable; these changes would be speculative. |

## Human review conclusion

### Independent human verification record

| Field | Confirmation |
|---|---|
| Reviewer / decision owner | Nguyễn Đoàn Xuân Thu — 23120170 |
| Review date | 23/11/2026 |
| Method | Student-confirmed review using Codex-assisted independent parsing of the raw JTL/resource CSV and recomputation of nearest-rank percentiles, fixed-window and post-warm-up throughput, resource continuity, CPU statistics, memory maxima and post-minute-3 linear slopes. |
| Execution verdict | **Accepted / VALID** |
| Threshold verdict | **INCOMPLETE as a universal threshold; accepted only as a provisional 8-VU regression profile for this machine and workflow** |
| Correction retained | The memory `5 MB/min` investigation gate is a heuristic requiring repeated 30–60 minute runs and heap/GC telemetry; it is not a proven leak boundary. |

The Codex-assisted independent recomputation accepted by the student matched the report:
338,921 samples over 899.770 s, zero failures,
376.6752 request/s for the full run, 397.0574 request/s after warm-up, p50/p95/p99 of
3/11/19 ms, CPU average/p95/max of 7.850/12.015/14.675%, RSS maximum 163.117 MB,
private-memory maximum 198.840 MB, and post-minute-3 slopes of +1.9997/+2.5368 MB/min.

M4 Endurance execution is accepted as valid. At 8 VU, the SUT sustained approximately
397.1 request/s after warm-up with p95 7–8 ms in each final three-minute window, zero errors,
and low CPU utilization. Memory behavior warrants a longer repeat with heap/GC observability,
but the current run does not justify a defect report. The provisional thresholds above may
be used for a repeatable 8-VU regression profile after confirmation runs.
