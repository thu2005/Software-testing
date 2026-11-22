# M2 — Calibration and Test-plan Review

## 1. Status and evidence boundary

Calibration and controlled dry-runs were completed on 22/11/2026 (Asia/Bangkok). The raw
evidence and final plans received a separate evidence-based review on 23/11/2026; M2 was
closed on that date. These measurements are not the graded Load/Stress/Spike results. M3
will create the three full JTL files, HTML dashboards, resource-monitor evidence and
screenshots.

Evidence used here:

- `perf/results/calibration/calibration-summary.csv`: initial 1/2/4/8/16/32 VU sweep.
- `perf/results/calibration/confirm-summary.csv`: fixed-ramp 8/12/16 VU confirmation.
- Matching raw `.jtl` and `*-resource.csv` files in the same directory. Calibration JMeter
  logs that echoed the seed password property were removed; later runs use an environment
  variable so M3 logs can be retained without recording the credential.
- `perf/results/calibration/dry-final-{load,stress,spike}.jtl`: controlled smoke runs of the
  three final JMX files.

## 2. Probe design

The probe executes exactly the graded six-request journey:

`Login → Coupons List → Create → Verify Created → Delete → Verify Deleted`

It uses a shared CSV cursor with `recycle=false`, `stopThread=true` and `shareMode.all`.
`couponCode` is built after the CSV row is read as `run_id + couponSuffix`. Login extracts
the JWT; Create extracts `couponId`; Delete uses that ID in the same thread. Every request
has an HTTP assertion and a semantic JSON assertion. The create/deletion oracles identify
only the current thread's unique ID and code; they deliberately do not assert a global
coupon count because other concurrent threads legitimately change that count.

Think time was fixed at 50–150 ms after each complete journey for both calibration and the
final plans. Correct credentials were used, so the three-failed-login lockout was not
triggered. Each run had a distinct `run_id`.

## 3. Calibration results

### Initial sweep — 15 seconds, ramp up to 10 seconds

| VU | p95 (ms) | p99 (ms) | Error | Throughput (req/s) | Backend CPU peak (% total capacity) | RSS peak (MB) |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 18 | 33 | 0.00% | 34.29 | 4.13 | 67.53 |
| 2 | 22 | 44 | 0.00% | 57.67 | 7.56 | 71.76 |
| 4 | 14 | 21 | 0.00% | 142.09 | 8.91 | 83.11 |
| 8 | 16 | 23 | 0.00% | 245.84 | 13.25 | 84.68 |
| 16 | 98 | 135 | 0.00% | 132.33 | 18.29 | 84.19 |
| 32 | 286 | 494 | 0.00% | 160.67 | 15.67 | 86.68 |

The long ramp consumed too much of the 16/32 VU probes, so their whole-run throughput was
not directly comparable. The latency increase was real, but a fixed-ramp confirmation was
required before selecting the workload.

### Confirmation — 20 seconds, fixed 2-second ramp

| VU | p95 (ms) | p99 (ms) | Error | Throughput (req/s) | Backend CPU peak (% total capacity) | RSS peak (MB) |
|---:|---:|---:|---:|---:|---:|---:|
| 8 | 16 | 23 | 0.00% | 306.08 | 14.76 | 84.13 |
| 12 | 24 | 43 | 0.00% | 392.94 | 16.49 | 85.81 |
| 16 | 35 | 64 | 0.00% | 385.26 | 17.05 | 85.89 |

Throughput stopped increasing from 12 to 16 VU while p95 rose from 24 to 35 ms. Together
with the initial 32-VU p95 of 286 ms, this places the knee around 12–16 VU. Eight VU is a
conservative stable level below the knee. CPU is normalized against all eight logical
processors, so the measured plateau occurs before total host CPU saturation. SQLite or
request serialization is only a hypothesis for later investigation; the calibration does
not contain profiling evidence that proves either cause.

## 4. Selected workload models

| Scenario | Final model | Reason |
|---|---|---|
| Load | 8 VU, 8 s ramp, 360 s duration | Stable below the measured knee; approximately six minutes sustained. |
| Stress | 4 → 8 → 12 → 16 VU, four 90 s stages | Exercises 0.5× through 2× Load and crosses the confirmed knee. |
| Spike | 8-VU baseline for 300 s; +16 VU for 30 s at 75 s and 195 s | Each burst reaches 24 VU (3× Load), with recovery windows before and after. |
| Endurance (M4) | Candidate 8 VU for 10–15 min | Uses the confirmed stable level; the actual threshold remains an M4 result. |

The coupon CSV now contains 25,000 unique rows. At 306.08 requests/s and six requests per
journey, Load is estimated to consume about 18,365 rows and needs about 22,038 rows with a
20% margin. Applying the measured 4/8/12/16-VU throughputs to four 90-second stages gives
Stress approximately 18,395 rows and about 22,074 rows with the same margin. A conservative
Spike estimate remains below both values. Therefore 25,000 rows cover all three planned
scenarios without recycling; Load is not assumed to be the sole longest case.

## 5. Final plans and distinct listeners

| Plan | Listener / view |
|---|---|
| `23120170_Load_20261123.jmx` | Summary Report |
| `23120170_Stress_20261123.jmx` | Aggregate Report |
| `23120170_Spike_20261123.jmx` | View Results Tree, errors only |

The raw graded metrics will come from the non-GUI `-l` JTL in M3. The View Results Tree is
configured to retain only failures to limit its memory cost; it is not the source of the
reported performance metrics.

All plans include a tearDown group that logs in once and deletes only coupons whose code
starts with the current `run_id`. Its JSR223 sample calls `setIgnore()`, so it does not enter
the JTL or distort scenario metrics. This cleanup is necessary because a scheduler duration
boundary can stop a virtual user after Create and before its normal Delete.

## 6. Human review and corrections

The final review independently recomputed all calibration JTL metrics using the nearest-rank
percentile method and JMeter's sample-span throughput formula. The recomputed p95, p99,
error counts and throughput matched both summary CSV files within rounding. It also parsed
all three XML plans, enumerated their thread groups/listeners/samplers, verified 25,000
unique CSV suffixes, confirmed `recycle=false` / `stopThread=true`, and found zero failed
samples or extraction sentinels in all three controlled dry-runs. The review accepted the
12–16 VU knee and selected workloads, but corrected the unproven SQLite causal claim, the
cross-scenario CSV sizing explanation, and the final-plan date before M3.

| AI/generated-plan problem | Why it was wrong | Human-reviewed correction |
|---|---|---|
| Global `baseline + 1` and final-count assertions | Concurrent threads legitimately change the global list size, producing false failures. | Assert only the current thread's unique ID/code appears once and is later absent. |
| `couponCode` built in TestPlan variables | TestPlan variables were evaluated before the CSV row, so concurrent threads reused an unresolved/common value and Create returned HTTP 500. | Build the code in a JSR223 preprocessor immediately before Create. |
| VU properties initially used dotted names | The Windows batch invocation parsed them incorrectly in this environment, yielding zero threads. | Use underscore property names and verify them in the JMeter log. |
| First resource monitor queried `Win32_Processor` in a background job | The sandbox denied the CIM query and aborted evidence collection. | Retain per-process Node CPU and RSS, with CPU normalized by logical processor count. |
| A PowerShell array was passed through `-File` as one ambiguous argument | It created thousands of JMeter threads and exhausted the 1 GB heap. | Reject that run, remove its heap dump, reset the SUT, and pass a real array through `-Command`. |
| Duration-only thread groups left orphan coupons | JMeter can end a thread between Create and Delete at the scheduler boundary. | Add ignored, run-prefix-scoped tearDown cleanup; verify catalogue returns to four seeded coupons. |
| Initial 16/32 VU ramps were too large relative to a 15 s probe | Whole-run throughput mixed ramp and steady state. | Run 8/12/16 confirmation with the same 2 s ramp and 20 s duration. |

The account-lockout concern was reviewed: only successful admin credentials are used, login
semantics assert `role=admin`, and no probe/dry-run login returned 401/403. A future failed
credential run must reset `login_attempts/locked_until` before it can be treated as a
performance run.

## 7. M2 quality gate

- [x] Initial sweep and fixed-ramp confirmation retained with raw JTL/resource evidence.
- [x] Three final plan names use the M2 final-review date `20261123`; M3 execution artifacts
      will retain their actual run timestamps and matching manifest rows.
- [x] XML parses and no `{{...}}` marker remains.
- [x] No hardcoded `couponId`; extractor sentinel is `EXTRACTION_FAILED`.
- [x] CSV has 25,000 unique rows and no recycling.
- [x] Controlled smoke of all three final JMX files: 0 failed samples and 0 extraction marker.
- [x] Post-smoke catalogue is exactly four seeded coupons; no `H5D*` code remains.
- [x] Workload, assertions, lockout and cleanup received explicit human review.

M2 is complete. Full graded execution and its HTML/resource/screenshot evidence belong to
M3 and have not been claimed here.
