# CI Run Strategy (decision record, written before the sample commits)

**Date:** 07/12/2026 · **Basis:** the real local full-suite run in `newman/reports/full-suite/` and the M2–M4 results.

## 1. What the full requirement suite is

| Collection | Cases | PASS | FAIL | CAPTURED | INCOMPLETE |
|---|---:|---:|---:|---:|---:|
| FR-01 `POST /api/register` | 55 | 26 | 28 | — | 1 |
| FR-09 `POST /api/apply-coupon` | 58 | 21 | 20 | 16 | 1 |
| FR-17 `POST /api/admin/coupons` | 65 | 19 | 28 | 17 | 1 |
| **Total** | **178** | **66** | **76** | **33** | **3** |

The suite is **red by design**: the 76 failing cases are genuine defects (10 bug reports, issues #66–#75). Their oracles come from
README/API spec and are never edited, skipped, wrapped in `continue-on-error` or marked as "known bug = pass".

## 2. The problem

The task asks for one pipeline run where every API test case passes and one where a test case fails. The full suite can never
give the first run honestly, and a run with 76 failures does not show "one failing case".

## 3. Decision

| Run | Scope | Cases | Expected result |
|---|---|---:|---|
| **A — all-passing sample** | `baseline`: the regression baseline in `HW06/ci/scope.json` — every case that passed in the full run and needs no external adapter (FR-01 23 + FR-09 21 + FR-17 19) | 63 | 0 failures |
| **B — one-failing sample** | the same baseline plus exactly one requirement case that exposes a real defect: `TC-FR09-029` (missing JWT must be rejected, `BUG-FR09-003`) | 64 | exactly 1 failing case |
| **Full suite (reference)** | `full` via `workflow_dispatch` or locally | 178 | 76 FAIL, 33 CAPTURED, 3 INCOMPLETE — reported as is |

- **Run A is a scoped sample.** It is described everywhere as "63-case passing baseline", never as the full suite. The 6 excluded FR-01 cases
  (`038, 039, 040, 041, 051, 053`) need the external DB/concurrency adapters and UI evidence, which the scoped job does not run.
- **Run B differs from A by one line in `ci/scope.json`** (adding `TC-FR09-029`). The oracle is untouched. The case fails because the SUT
  returns HTTP 200 without a token (two assertions of the same case fail). No `continue-on-error`, no allow-fail flags.
- Order of commits: tooling + workflow + baseline (A) → one-line scope change (B). The student pushes A, waits for its run, then pushes B;
  pushing both commits at once would trigger only the run of the head commit.
- Each run uploads the Newman console, HTML report and sanitized JSON as an artifact; raw JSON, credentials and logs stay outside the artifact.

## 4. Pipeline design constraints

- **Clean checkout and fresh database.** The job checks out the test repo, checks out the SUT repository
  (`thu2005/CSC13003_eshop`) at the pinned revision `85af3ba875c88283615e22cb108f13e2fccaf0e9`, runs `npm ci`, copies the backend **without**
  `database.sqlite` and lets the SUT create/seed a new database at start-up. No database is cached, uploaded or reused.
- **No secrets in files or logs.** Seed credentials are read from the checked-out SUT source at run time; the registration password is random per job;
  every credential is registered with `::add-mask::`. Nothing is written into the collection, workflow or artifact.
- **Same entrypoint locally and in CI** (`api-tests/scripts/run-suite.js`), so the CI result can be reproduced with one command.
- **Honest failures.** A failing assertion makes Newman exit non-zero and the job red; there is no override.

## 5. Evidence plan

| Item | Source | Status |
|---|---|---|
| Local full suite with M2–M4 reconciliation | `newman/reports/full-suite/`, `reports/m5-full-suite-summary.md` | done, 0 outcome differences |
| Local rehearsal of runs A and B | `ci/evidence/local-baseline-pass/`, `ci/evidence/local-baseline-plus-one/` | done on the disposable SUT (not CI evidence) |
| GitHub run A / run B URLs, screenshots, commit SHAs | `reports/cicd-report.md`, `ci/evidence/` | **PENDING HUMAN** — requires the student's push |

## 6. Known risks

- First execution on Linux/Node 22 is untested until the real run; if run A fails for an environment reason it is fixed in the tooling and
  the run is repeated — the baseline cases and oracles are not changed.
- `.github/workflows/hw06-api-tests.yml` is the only file outside `HW06/` (GitHub requirement). It must equal `HW06/ci/workflow-source.yml`.
- The SUT repository must be public (the checkout uses no token).

## Later update

This strategy was fixed before the sample runs. After the 07/12/2026 manual UI check, `TC-FR01-041` is `FAIL` (`BUG-FR01-008`, issue #76): final totals are 66 PASS / 77 FAIL / 33 CAPTURED / 2 INCOMPLETE, 11 bugs. The figures here are the automated run.

## Thay đổi mẫu run (07/12/2026, trước khi push mẫu mới)

Đề yêu cầu một run có toàn bộ test case pass, nên mẫu `baseline` 63 case được thay bằng scope `fixed`: đủ 178 case trên bản sao SUT đã vá
(`ci/sut-fixes.js`), oracle không đổi. Run A = `3460f37`; run B = `1cd5513` tắt công tắc `BUG-FR01-005:blank-name`, kỳ vọng chỉ `TC-FR01-008` fail.
Hai commit đã được tạo và chạy thử cục bộ trước khi ghi mục này.

Kết quả: run A https://github.com/thu2005/Software-testing/actions/runs/47755425846 (success), run B https://github.com/thu2005/Software-testing/actions/runs/47755706610 (fail đúng `TC-FR01-008`). Sau kiểm tra UI, tổng trên SUT gốc là 68 PASS / 77 FAIL / 33 CAPTURED / 0 INCOMPLETE.
