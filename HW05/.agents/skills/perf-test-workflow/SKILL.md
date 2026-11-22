---
name: perf-test-workflow
description: >-
  Apply the HW05 EShop performance-testing loop to an endpoint workflow:
  map requests to samplers, calibrate workload, model collision-free CSV data,
  build extractors and assertions, generate JMeter plans, run headless on
  Windows, collect evidence, and analyse raw JTL logs. Use for auth-heavy,
  read-heavy, transactional, or mixed EShop performance workflows.
---

# Performance Test Workflow Skill

Applies the end-to-end performance testing loop developed for HW05 to **any
endpoint group** of the EShop backend. The journey type (auth-heavy,
read-heavy, transactional) dictates which traps apply, but the loop and
quality gates are the same every time.

## Scope

Covers the full cycle:

1. **Map** — endpoint → sampler
2. **Calibrate** — choose workload model from measurement, not habit
3. **Model data** — CSV design with no concurrent-user collision
4. **Wire** — extractor + assertion on every sampler
5. **Generate** — `.jmx` from the template
6. **Seed** — accounts through the API
7. **Run** — headless JMeter with resource monitoring
8. **Collect** — `.jtl` + HTML dashboard + resource CSV + screenshots
9. **Analyse** — re-derive every metric from the raw log and resource CSV; never eyeball a graph

Does **not** cover: browser-based UI testing, k6, non-EShop SUT adaption,
or writing the main report (that's the caller's job).

---

## Step 1 — Map the workflow to samplers

Read `api_specification.md` and `workflows.md`. For each HTTP call in the
target workflow, create one JMeter sampler:

| Sampler | Method + path | Extraction needed | Assertion |
|---|---|---|---|
| 01 | `POST /api/forgot-password` | `resetToken` from JSON body | HTTP 200, non-empty token |
| 02 | `POST /api/reset-password` | — | HTTP 200 |
| … | … | … | … |

**Ordering rule:** samplers must follow the user's real journey order. Never
reorder to improve the numbers — a wrong order produces false successes
(`POST /api/checkout` before `POST /api/login` always returns 401).

**State dependencies to note:**
- Any sampler that creates a token, JWT or order ID must feed it as a JMeter
  variable to every downstream sampler in the same thread.
- The reset-password sampler must consume the *token from this iteration's
  forgot-password call*, not a hardcoded value.

---

## Step 2 — Calibrate the workload model

Do not copy thread counts or think-times from a template. Measure.

### Thread-count sweep

Use PowerShell on Windows. The probe plans and analyser are dependencies that
must be created during setup; do not invoke them as if they already exist.

```powershell
$probeDir = Join-Path $env:TEMP 'hw05-calibration'
New-Item -ItemType Directory -Force -Path $probeDir | Out-Null

foreach ($vu in 25, 50, 100, 200, 300) {
  $jtl = Join-Path $probeDir "cal-$vu.jtl"
  $log = Join-Path $probeDir "cal-$vu.log"
  jmeter -n -t "perf/plans/jmeter/PROBE_$vu.jmx" `
    -q perf/config/jmeter-run.properties -l $jtl -j $log
  if ($LASTEXITCODE -ne 0) { throw "JMeter probe $vu VU failed" }
  python perf/scripts/analyze-jtl.py $jtl
}
```

Stop at the first VU count where:
- error rate is nonzero **and** the errors are `5xx` or `RST` (not test-data
  collisions — see trap list), **or**
- the workflow's slowest transactional sampler p95 exceeds its evidence-based limit, **or**
- SUT CPU > 90 % of total machine cores.

If no knee is found, document the ceiling of the harness (JMeter process
CPU, ephemeral port pool) rather than claiming the SUT has no limit.

### Arrival-rate sweep (if thread sweep finds no knee)

Lower think-time rather than adding threads. Start at 1 000 ms, step down
to 500 / 200 / 100 / 0 ms. Repeat at the highest safe VU count. Check
`Get-NetTCPConnection -State TimeWait | Measure-Object` before concluding port exhaustion is a SUT defect
— it is almost always `httpclient.reset_state_on_thread_group_iteration=true`
(JMeter default). Fix it in `perf/config/jmeter-run.properties`:

```properties
httpclient.reset_state_on_thread_group_iteration=false
```

### Workload decisions to record

After calibration, write a one-paragraph justification of each scenario's:
- VU count (why this number relative to the knee or the harness ceiling)
- think-time (why arrival rate is realistic for the workflow)
- ramp-up duration (rule of thumb: 1 s per VU, max 120 s)
- duration (Load: 6 min steady-state; Stress: staircase to 2× Load; Spike:
  2 burst windows at 3× Load; Endurance: 15 min)

---

## Step 3 — Model the CSV data

### Accounts CSV (`perf/data/accounts.csv`)

Columns: `email,newPassword,shippingAddress`

Rules:
- **One row per workflow iteration**, not merely one row per concurrent VU.
  Shared CSV rows contain mutable account state, so a row must not be recycled
  during a run.
- `email` pattern: `perf<NNNN>@hw05.local` (zero-padded 4 digits).
- `newPassword`: constant string reused across iterations — makes the
  reset-password journey idempotent (confirmed by oracle OR-1).
- Never embed commas in any field; the CSV parser is not quote-aware.
- `shippingAddress` is passed into checkout; keep it deterministic and
  comma-free so reruns are comparable.

Do not size the file to VU count alone. The accounts dataset is consumed once
per workflow iteration, so it must contain at least the estimated total number
of iterations in the longest run, plus a 20% safety margin. Estimate this after
the probe from `duration / observed iteration time * VU`. If that would create
an unreasonable dataset, redesign the plan so each thread owns one account;
never silently recycle a shared cursor.

```powershell
python perf/scripts/gen-data.py --accounts <required-row-count> --products 5
Import-Csv perf/data/accounts.csv | Where-Object {
  @($_.PSObject.Properties).Count -ne 3
}
```

The verification command must print nothing. In the JMX accounts CSV Data Set,
set `recycle=false`, `stopThread=true`, and `shareMode.all`; exhausting the file
must stop the affected thread instead of reusing mutable account state.

### Coupon payload CSV (`perf/data/coupons.csv`)

For the verified Coupon Management workflow, use these columns:
`couponSuffix,type,discountValue,minOrderAmount,expiredAt,maxUsesPerUser`.

- Build the final code **after** the CSV row is read as `run_id + couponSuffix`. Building it
  before the CSV preprocessor caused real duplicate-code HTTP 500 failures during HW05.
- `couponSuffix` must be unique across the whole file. Keep `recycle=false`, `stopThread=true`
  and `shareMode.all`.
- Size the file from measured workflow iterations, not VU count. The verified 15-minute,
  8-VU Endurance profile projected 57,372 rows with margin and used 60,000.
- Keep expiry deterministic for comparable reruns and validate schema/uniqueness before the
  runner starts.

### Products CSV (`perf/data/products.csv`)

Columns: `productId,productName,unitPrice,quantity`

Size to the number of distinct products in the SUT catalogue (5 for EShop).
`unitPrice` must be integer — `GET /api/products/:id` returns `price` as a
JSON number for odd ids and a string for even ids (oracle OR-3); the
`JSR223PreProcessor` that computes `orderTotal` must handle both:

```groovy
def price = vars.get("unitPrice")
def qty   = vars.get("quantity").toInteger()
def total = (price =~ /^\d+$/ ? price.toLong() : 0L) * qty
vars.put("orderTotal", total.toString())
```

---

## Step 4 — Wire extractors and assertions

### Extractor rules

| Extracted variable | Sampler | Extractor type | Pattern |
|---|---|---|---|
| `resetToken` | `POST /api/forgot-password` | `JSONPostProcessor` | `$.resetToken` |
| `token` (JWT) | `POST /api/login` | `JSONPostProcessor` | `$.token` |
| `orderId` | `POST /api/checkout` | `JSONPostProcessor` | `$.orderId` |
| `productId` | CSV Data Set | — | column from `products.csv` |

**Default-value trap:** every `JSONPostProcessor` must set
`Default Value = EXTRACTION_FAILED`. If the extractor silently returns
`${resetToken}` (the literal JMeter variable string), every downstream call
succeeds at the HTTP layer but sends a nonsense token — assertions pass, the
run looks clean, and the plan is wrong. Catching it:

```powershell
(Select-String -Path perf/results/jtl/<run>.jtl -Pattern 'EXTRACTION_FAILED').Count
# must be 0 for a clean run
```

### Assertion rules

Every sampler must have at least:
1. **Response Assertion** — HTTP 200 (or the expected code); scope = Main
   Sample Only.
2. **JSONPath Assertion** on any token/id the plan later uses — test that the
   extracted value matches `\d+` or the appropriate pattern, so an empty
   extraction fails the sampler rather than propagating silently.

---

## Step 5 — Generate the .jmx

Copy `templates/journey.jmx.template` and substitute:

| Marker | Replace with |
|---|---|
| `{{STUDENT_ID}}` | `23120170` |
| `{{WORKFLOW_NAME}}` | short name of the shared end-to-end workflow |
| `{{WORKFLOW_DESCRIPTION}}` | one-sentence description covering auth, read, and transaction groups |
| `{{SCENARIO}}` | `Load` / `Stress` / `Spike` / `Endurance` |
| `{{VU_COUNT}}` | calibrated thread count |
| `{{RAMP_SECONDS}}` | calibrated ramp |
| `{{DURATION_SECONDS}}` | calibrated duration |
| `{{THINK_DELAY_MS}}` / `{{THINK_RANGE_MS}}` | Uniform Random Timer minimum delay and additional range |
| `{{PROPERTY_PREFIX}}` | lowercase scenario/config prefix, e.g. `load` |
| `{{LISTENER_GUICLASS}}` | `SummaryReport` / `StatVisualizer` / `ViewResultsFullVisualizer` |
| `{{LISTENER_NAME}}` | listener display name, e.g. `Summary Report` |

The template is a baseline EShop journey, not a generic sampler generator. If
the selected workflow uses different endpoints, update the samplers,
extractors, assertions, and payloads explicitly; replacing metadata markers is
not enough.

Compute the real run date separately in PowerShell and use it in the filename:

```powershell
$runDate = Get-Date -Format 'yyyyMMdd'
$output = "perf/plans/jmeter/23120170_Load_$runDate.jmx"
```

Validate before running:
```powershell
python -c "import xml.etree.ElementTree as ET; ET.parse(r'perf/plans/jmeter/<file>.jmx'); print('XML valid')"
if (Select-String -Path perf/plans/jmeter/<file>.jmx -Pattern '\{\{[^}]+\}\}') {
  throw 'Unresolved JMX marker'
}
```

---

## Step 6 — Prepare workflow state

State preparation depends on the selected endpoint group; do not invent an account seeder for
a workflow that uses the existing admin account. Create only the helpers the workflow needs.
For the verified Coupon Management workflow these are `run-scenario.ps1`,
`monitor-resource.ps1`, `gen-coupon-data.ps1`, and `analyze-jtl.py`.

Before each run, the runner must:

- verify the backend and resolve its real PID;
- perform a successful hidden-credential admin login, which resets lockout state;
- record the baseline coupon count and reject stale data owned by the new `run_id`;
- validate CSV size and uniqueness for long scenarios;
- refuse to overwrite any existing evidence artifact.

If another workflow requires seeded accounts, its seeder must verify every account can log in
and exit nonzero on any failure. A nonzero state-preparation result stops the run.

---

## Step 7 — Run headless

```powershell
& perf/scripts/run-scenario.ps1 -Scenario Load  # Stress / Spike / Endurance
```

`run-scenario.ps1` handles:
- a Windows keep-awake guard for the lifetime of the run, or verifies that
  sleep is disabled and records that fact;
- secret-safe lockout reset before and after (password/JWT never printed or put on the command line);
- JMeter `-n` headless invocation;
- `monitor-resource.ps1` for backend CPU/RSS/private-memory sampling;
- raw JTL, JMeter log, HTML dashboard, analyzer output and manifest row;
- `run_id`-scoped tearDown plus an independent baseline/final cleanup check.

Map one distinct listener to each graded plan and verify there are no repeats,
for example Load = Summary Report, Stress = Aggregate Report, and Spike = View
Results Tree. A heavy GUI listener may distort a high-load run; when that risk
applies, use it only for a controlled evidence run and disclose that the raw
graded metrics came from the headless run.

Do **not** run graded scenarios without `run-scenario.ps1` — the script is the
evidence-integrity boundary. A bare `jmeter -n` invocation produces no
manifest row and no resource CSV.

If Windows sleeps or hibernates during a run, the `.jtl` is invalid and the run
must be discarded. Do not change global power settings silently; ask the
student before making a persistent system change.

---

## Step 8 — Collect

After each run, verify:
```powershell
# Manifest row was written
Get-Content reports/run-manifest.md -Tail 1

# Raw JTL exists and is non-empty. Keep the original .jtl required by HW05.
$jtl = Get-Item perf/results/jtl/<stem>.jtl
if ($jtl.Length -eq 0) { throw 'Empty JTL' }
python perf/scripts/analyze-jtl.py $jtl.FullName

# Resource CSV has more than its header
if ((Get-Content perf/results/resource/<stem>.csv).Count -lt 2) {
  throw 'Resource CSV has no samples'
}
```

Take the evidence screenshot during the run, while Task Manager still shows
the backend process and live CPU/memory values in the same frame as JMeter.
Store a native PNG; do not stage, commit, or push it unless the student asks.

---

## Step 9 — Analyse

Re-derive every metric from the raw `.jtl`. Never quote a number from a graph
that cannot be reproduced from the log:

```powershell
python perf/scripts/analyze-jtl.py perf/results/jtl/<stem>.jtl
```

The analyser prints per-label p50/p95/p99, error %, and throughput using
JMeter's own throughput formula (`max(ts + elapsed) - min(ts)`). The verified
analyzer uses exact nearest-rank percentiles; JMeter's HTML dashboard may differ
by a few milliseconds because of its percentile bucketing. Document the method
and use one source consistently instead of silently mixing values.

Separate ramp/warm-up from steady-state windows. Report request throughput and
complete-workflow throughput separately when one workflow iteration contains
multiple samplers. Unequal per-label counts of at most one partial iteration per
VU at a scheduler boundary are not failures when raw samples have zero errors
and independent cleanup passes.

For resource CSVs, verify sampling gaps, align the active window to JTL timestamps,
and report CPU average/p95/max plus RSS/private-memory behavior. An upward RSS
slope in one 10–15 minute run is only a follow-up signal. Require longer repeated
runs and heap/GC telemetry before claiming a memory leak.

---

## Trap list (from HW05 experience)

| Trap | Symptom | Fix |
|---|---|---|
| Silent extractor default | Error % = 0.00 % but downstream samplers send literal `${token}` | Set `Default Value = EXTRACTION_FAILED` on every JSONPostProcessor |
| CSV cursor shared across threads | HTTP 400 on reset-password during Spike bursts — 100 % in burst windows, 0 % outside | Size accounts CSV to total iterations + margin; set recycle=false and stopThread=true |
| Connection-reuse default | Port exhaustion at zero think-time; `BindException` in JMeter log | Set `httpclient.reset_state_on_thread_group_iteration=false` in `jmeter-run.properties` |
| Lockout masquerading as saturation | Spike: HTTP 403 on login samplers climbing with load | Run the PowerShell lockout reset before and after every run; check `locked_before` count |
| Machine sleep mid-run | Truncated `.jtl`, run timeline has a gap | Use a Windows keep-awake guard during graded runs |
| Date mismatch in filename | Filename date differs from the actual execution date | Compute `Get-Date -Format yyyyMMdd` when the run starts and record the same value in the manifest |
| Aggregate/summary statistic gating | AI analysis quotes p95 from the ALL-labels summary row and attributes it to one sampler | Always check per-label rows from `analyze-jtl.py`, not the `ALL` aggregate |
| Credential passed with `-J...` | Password appears in JMeter log/process arguments | Prompt as `SecureString`, expose only through the child-process environment, and clear it in `finally` |
| Scheduler stops mid-journey | Last sampler has up to VU fewer samples than Login | Check success flags and `run_id` cleanup; do not label boundary partials as failed workflows |
| TearDown assumes every thread reached Delete | Coupons remain after duration boundary | Add one ignored tearDown sampler that deletes only the current `run_id` prefix, then independently verify baseline/final state |
| Dashboard/raw percentile mismatch | HTML p95 differs slightly from exact raw-JTL p95 | State the percentile method and use raw nearest-rank consistently |
| Short-run RSS slope called a leak | One warm-up/GC cycle is interpreted as retained memory | Repeat 30–60 minutes with heap/GC telemetry and compare post-GC baselines |
