# Continuous Performance Testing Proposal

## Goal and scope

The pipeline watches EShop commits, selects the smallest performance suite justified by the
changed paths and event risk, and flags reproducible p95 regressions for the Coupon Management
workflow. It runs on a dedicated Windows self-hosted runner matching the graded machine because
shared cloud runners introduce hardware noise and cannot provide a comparable localhost SUT.

The model is a proposal, not a claim that GitHub Actions is already configured. The executable
policy helpers in this directory demonstrate decision and comparison logic without mutating the
SUT or automatically accepting a new baseline.

## Decision flow

```mermaid
flowchart TD
    A[Commit or scheduled event] --> B[Collect changed paths and event type]
    B --> C{Docs only?}
    C -- Yes --> D[Skip performance tests]
    C -- No --> E{Harness changed?}
    E -- Yes --> F[Validate JMX/data/scripts, Smoke, Load]
    F --> G[Mark result ineligible for baseline promotion]
    E -- No --> H{Weekly, release, or manual full?}
    H -- Yes --> I[Smoke + Load + Stress + Spike + Endurance]
    H -- No --> J{DB/runtime/cross-cutting risk?}
    J -- Yes --> K[Smoke + Load + Stress]
    J -- No --> L{Coupon/auth workflow changed?}
    L -- Yes --> M[Smoke + Load]
    L -- No --> N[Contract Smoke only]
    I --> O[Validate evidence integrity]
    K --> O
    M --> O
    N --> O
    O --> P{Harness/cleanup/error gate passes?}
    P -- No --> Q[Classify harness, data, or SUT failure; no baseline comparison]
    P -- Yes --> R[Discard warm-up; recompute raw-JTL metrics]
    R --> S{Dual p95 gate, error, or throughput regression?}
    S -- No --> T[PASS; retain artifacts]
    S -- Yes --> U[Run two confirmations on same runner]
    U --> V{Median still breaches?}
    V -- No --> W[Mark flaky/noise; retain diagnostics]
    V -- Yes --> X[Fail check and open reviewed performance finding]
    X --> Y{Approved intentional change?}
    Y -- Yes --> Z[Human baseline promotion with commit and hardware fingerprint]
    Y -- No --> AA[Keep baseline and block release decision]
```

## Event and path policy

| Trigger | Selected work | Expected runtime | Reason |
|---|---|---:|---|
| Documentation-only PR | none | <1 min validation | No executable SUT path changed |
| Frontend-only PR | contract Smoke | ~1 min | Detect API-contract break without paying load cost |
| Coupon/auth/server workflow PR | Smoke + Load | ~8 min | Direct risk to the selected end-to-end journey |
| Database, dependency, middleware or runtime PR | Smoke + Load + Stress | ~15 min | Cross-cutting concurrency and persistence risk |
| Performance harness change | harness validation + Smoke + Load | ~8 min | Prove the test changed safely; never promote this run as a SUT baseline |
| Main push / nightly | Smoke + Load | ~8 min | Detect stable-load drift after merge |
| Weekly, release, manual full | Smoke + Load + Stress + Spike + Endurance | ~38–45 min | Broad capacity, recovery and soak coverage |

`decide-suite.ps1` implements these rules using `policy.json`. Unknown changes fail safe to a
contract Smoke instead of silently skipping all validation.

## Measurement protocol

1. Pin the SUT commit, JMeter 5.6.3, Java/Node versions, dataset revision and hardware ID.
2. Reject concurrent workloads on the self-hosted runner; restart the backend and verify seed
   count before each suite.
3. Run a 60-second warm-up for comparison jobs. Warm-up evidence is retained but excluded from
   the regression window.
4. Invoke only the evidence runner: hidden credential input/environment, keep-awake, raw JTL,
   JMeter log, HTML dashboard, backend resource CSV, analyzer output, run manifest and cleanup.
5. Fail evidence integrity before metric comparison when extraction/CSV markers, timeline gaps,
   monitor failure, missing artifacts or cleanup residue are present.
6. Recompute per-label nearest-rank p95 from raw JTL. Do not mix it with dashboard-bucketed p95.
7. Compare with a baseline produced by the same profile and hardware class.

## Regression and noise policy

The initial Load baseline is `baselines/coupon-load-20261123.json`, derived from the accepted
graded raw JTL: ALL p95 17 ms, throughput 319.0266 request/s and 0% error.

A candidate is suspicious only when p95 crosses **both** gates: at least +20% relative and at
least +5 ms absolute for the same label. The dual gate prevents a tiny change such as 3→4 ms
from being called a 33% regression. Additional gates are error rate above 0.1% or ALL
throughput dropping at least 15% under the same workload.

The first breach does not immediately fail the commit. The pipeline performs two confirmation
runs on the same idle runner, then uses the median candidate result. A confirmed breach fails
the check; an unconfirmed breach is labelled noise and retained for diagnosis. Any semantic,
extractor, data, lockout, cleanup or monitor failure bypasses regression comparison and is
classified first.

Baselines are never updated automatically. Promotion requires a reviewed intentional change,
matching hardware/profile metadata, clean evidence gates and a separate commit explaining the
new baseline. Harness-change runs are explicitly ineligible.

## Artifact retention and security

Every performance job retains the exact JMX, raw JTL, JMeter log, HTML dashboard, resource CSV,
analyzer JSON/text, manifest row, SUT/test commit SHAs and environment fingerprint. Passing PR
artifacts are retained 14 days, nightly artifacts 30 days, confirmed failures 90 days and
release baselines one year. Credentials and JWTs are masked, never passed on the command line,
and never stored in JTL or uploaded artifacts.

## Cost and false-alarm trade-offs

- Running the full suite on every commit would cost roughly 40 minutes, queue the dedicated
  runner and encourage developers to ignore noisy alerts. Path/risk selection keeps most PRs
  near 1–8 minutes while scheduled runs preserve broader coverage.
- A 20% relative-only gate is unstable at very low latency; the +5 ms absolute gate reduces
  false positives but may miss small regressions. Per-label history should be reviewed after
  enough runs to tune this value.
- Confirmation runs roughly triple the cost only for suspicious candidates. This is cheaper
  than repeating every passing run and substantially lowers false alarms.
- A self-hosted runner improves comparability but creates maintenance and availability cost.
  Hardware/OS changes require a new baseline series rather than silently mixing histories.
- The 15-minute Endurance run observed post-warm-up RSS growth but did not prove a leak. Weekly
  soak alerts should request a longer heap/GC experiment, not auto-file a defect from RSS alone.

## Review boundary

`evaluate-regression.ps1` returns `CONFIRMATION_REQUIRED` and exit code 2 for a first breach.
It does not create an issue, change the SUT or promote a baseline. A human must review the raw
evidence and decide whether the result is a confirmed regression, expected change, harness
failure or noise.

`test-fixtures/synthetic-regression.json` exists only to exercise this failure branch. Its
`source` explicitly marks it as synthetic and it must never be reported as execution evidence.

## Human review — 23/11/2026

**Final verdict: VALID after corrections.** The review found two concrete integration issues:

- The reusable skill's JMeter command used `-p`, which replaces the full property file and had
  caused dashboard generation failure in M3. It was corrected to `-q`, which adds the intended
  local property file.
- The path policy recognized `frontend/` but not this repository's real `frontend-web/` root.
  The actual path was added while retaining the generic rule.

After these corrections, `policy.json` and both PowerShell helpers parse successfully. The
docs, frontend, backend, high-risk, weekly and main-push decision cases select their intended
suites. Baseline self-comparison returns `PASS`; the synthetic regression fixture returns
`CONFIRMATION_REQUIRED` with exit code 2 and identifies p95 and throughput regressions.

This is an executable policy prototype, not a deployed GitHub Actions workflow. Scheduling the
two confirmation runs and taking their median remains the responsibility of a future CI
orchestrator. The implementation deliberately does not create issues or promote baselines.

Demo evidence:

- [HW05 Performance Testing Demo — 28:09](https://youtu.be/rPJFZyzCg3k)
- [HW05 Agent Skill Demo — 10:40](https://www.youtube.com/watch?v=4-v2rsz3xUM)
