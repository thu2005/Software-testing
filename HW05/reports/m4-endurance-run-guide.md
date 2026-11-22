# M4 Endurance Manual Run Guide

## Status and workload basis

Preparation only. No graded endurance run was started while creating or reviewing these
artifacts.

The endurance plan uses 8 VU, an 8-second ramp and a 900-second (15-minute) duration with
the same 50–150 ms think time as M3 Load. This is evidence-based: the valid M3 Load run held
8 VU for 360 seconds, completed 114,736 samples (19,124 complete workflow iterations), had
0 failures, an ALL-label p95 of 17 ms, and cleanup `4->4`. Stress and Spike also had 0
failures, but their changing workloads are not suitable sustained profiles.

At the M3 Load rate, 15 minutes projects approximately 47,810 iterations. With a 20% safety
margin the requirement is about 57,372 rows, so `perf/data/coupons.csv` contains 60,000
unique suffixes. The plan keeps `recycle=false`, `stopThread=true`, and `shareMode.all`.

## Before recording

1. Open PowerShell in `Software-testing/HW05` and start Vietnamese narration.
2. Open Task Manager Details, show CPU and Memory, and keep it in the same video frame as
   the PowerShell/JMeter console. The runner prints the exact backend PID.
3. Do not place a password in the command. Enter it only at the hidden prompt.
4. During the active run, save a native screenshot as
   `reports/screenshots/23120170_Endurance_20261123.png`.
5. Keep recording through runner completion so the cleanup result and evidence paths are
   visible. Do not stop the runner just after the 15-minute workload window; tearDown,
   dashboard generation, analysis and cleanup validation still need to finish.

## Runner outputs and gates

The Endurance invocation uses `23120170_Endurance_20261123.jmx` and refuses to overwrite any
artifact with its stem. Existing M3 Load/Stress/Spike evidence has different stems and is
never selected or modified.

| Evidence | Output |
|---|---|
| Raw JTL | `perf/results/jtl/23120170_Endurance_20261123.jtl` |
| JMeter log | `perf/results/logs/23120170_Endurance_20261123.log` |
| HTML dashboard | `perf/results/html/23120170_Endurance_20261123/index.html` |
| Backend resources | `perf/results/resource/23120170_Endurance_20261123.csv` |
| Analyzer output | `perf/results/analysis/23120170_Endurance_20261123-metrics.txt` |
| Screenshot | `reports/screenshots/23120170_Endurance_20261123.png` |
| Run record | appended to `reports/run-manifest.md` |

The runner keeps the machine awake for its own lifetime, verifies non-empty evidence,
checks `EXTRACTION_FAILED` and CSV exhaustion markers, recomputes metrics from raw JTL,
and validates that the coupon count returns to baseline with no run-owned coupon left.
Password and JWT values are never printed. A nonzero error is retained for triage and is
not automatically treated as a SUT bug; no bug should be created until raw evidence is
classified and independently reviewed.

## After the run

Accept the endurance run only when the manifest reports `complete`, cleanup PASS, zero
extraction markers, and the screenshot is present. Compare the analyzer output with the
HTML dashboard, then review the resource CSV for CPU saturation and memory growth before
making any threshold or leak claim.
