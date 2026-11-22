# M3 Manual Run Guide — Load, Stress and Spike

## Status

Preparation only. No graded run was started while creating this guide. The runner is locked
to the three plans dated `20261123` and refuses to overwrite an existing graded artifact.

## Before recording

1. Open PowerShell in `Software-testing/HW05`.
2. Open Task Manager → Details, add the CPU and Memory columns, and leave enough space to
   show it beside the PowerShell/JMeter console in the same video frame.
3. Start Vietnamese narration before invoking the command. The runner prints the backend
   PID and the exact screenshot destination.
4. Do not put a password in the command. The runner prompts with `Read-Host -AsSecureString`;
   JMeter receives it only through the process environment. JWTs remain in memory.
5. Save a native screenshot during each active run as:
   - `reports/screenshots/23120170_Load_20261123.png`
   - `reports/screenshots/23120170_Stress_20261123.png`
   - `reports/screenshots/23120170_Spike_20261123.png`

## What the runner does

- Verifies the local date and selects only `23120170_<Scenario>_20261123.jmx`.
- Refuses to overwrite an existing JTL, log, HTML directory, resource CSV or analysis file.
- Keeps the display/system awake only for the runner lifetime; no persistent power setting
  is changed.
- Starts the EShop backend when port 3000 is unavailable, or resolves the existing backend
  PID; a successful admin login resets account lockout state.
- Runs JMeter in non-GUI mode with raw JTL output and `-e -o` HTML dashboard generation.
- Samples backend CPU/RSS every second into a resource CSV.
- Recomputes metrics from raw JTL, checks extraction markers and CSV-exhaustion signals,
  verifies `run_id` cleanup and appends one manifest row.
- Retains nonzero-error JTLs for triage. A response error is not automatically called a SUT
  bug; classify it as SUT, threshold breach, data or harness failure first.

## Artifact mapping

For each scenario stem `23120170_<Scenario>_20261123`:

| Evidence | Location |
|---|---|
| Raw JTL | `perf/results/jtl/<stem>.jtl` |
| JMeter log | `perf/results/logs/<stem>.log` |
| HTML dashboard | `perf/results/html/<stem>/index.html` |
| Backend resources | `perf/results/resource/<stem>.csv` |
| Recomputed metrics | `perf/results/analysis/<stem>-metrics.txt` |
| Screenshot | `reports/screenshots/<stem>.png` |
| Manifest | `reports/run-manifest.md` |

## Run order and review

Run Load first. Confirm the runner reports cleanup PASS and inspect the manifest/JTL before
starting Stress. Repeat the check before Spike. If a command fails, do not delete or edit its
raw evidence and do not immediately rerun with the same filename; review/classify the failed
attempt first so chronology is preserved.

The exact three commands are provided in the handoff response. No additional setup command
contains or exports the password.
