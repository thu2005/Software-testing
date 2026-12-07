# CI/CD Report — HW06 API Tests in GitHub Actions

**Status:** both GitHub runs completed with the expected result (checked 07/12/2026 from the run metadata and downloaded artifacts). Run-page screenshots and the two FR-09 artifact report screenshots are in `reports/screenshots/`.

## 1. Pipeline configuration

- Workflow: `.github/workflows/hw06-api-tests.yml` (identical copy of `HW06/ci/workflow-source.yml`), trigger: push to `main` touching `HW06/api-tests/**`,
  `HW06/ci/**` or the workflow, plus manual `workflow_dispatch` with `scope = baseline | full`.
- Job (`ubuntu-latest`, Node 22): check out the test repo → check out the SUT `thu2005/CSC13003_eshop` at pinned revision
  `85af3ba875c88283615e22cb108f13e2fccaf0e9` → `npm ci` for the SUT backend → install `newman@6.2.1` and `newman-reporter-htmlextra@1.23.1`
  → `node HW06/api-tests/scripts/run-suite.js …` → job summary → upload artifact `hw06-newman-<run id>`.
- **Fresh database every run:** the orchestrator copies the SUT backend without `database.sqlite`; the SUT drops/creates/seeds a new database when the server
  starts in the job workspace. No database is cached, uploaded or reused.
- **No secrets in files:** seed credentials are read from the checked-out SUT source at run time, the registration password is random per job and every
  credential is registered with `::add-mask::`.
- **Header evidence:** the collections inject `X-Student-Id: 23120170` into every request; the sanitized JSON in the artifact records the header per request.
- Full strategy and rationale: `reports/ci-run-strategy.md`.

## 2. The two sample runs

| | Run A — all passing | Run B — one failing case |
|---|---|---|
| Scope | `baseline`: 63 cases (FR-01 23, FR-09 21, FR-17 19) — scoped sample, **not** the full suite | same baseline + `TC-FR09-029` = 64 cases |
| Commit | `de25076` "[HW06] ci: add GitHub Actions workflow and 63-case passing baseline" | `923e083` "[HW06] ci: add TC-FR09-029 missing-JWT case that exposes BUG-FR09-003" |
| Difference | — | one added line in `HW06/ci/scope.json` |
| Expected | 63 PASS, 0 assertion failures | 63 PASS, 1 FAIL (`TC-FR09-029`, 2 failed assertions: no-token request returned 200 with a discount) |
| Local rehearsal (disposable SUT, not CI evidence) | `ci/evidence/local-baseline-pass/` — 63 PASS, 0 failures | `ci/evidence/local-baseline-plus-one/` — 63 PASS, 1 FAIL |
| GitHub run URL | https://github.com/thu2005/Software-testing/actions/runs/47693514118 | https://github.com/thu2005/Software-testing/actions/runs/47749489989 |
| Run head commit / start (ICT) | `de25076`, 07/12/2026 02:46 | `18a9bcc` (push containing `923e083`, see below), 07/12/2026 11:28 |
| Actual CI result | success — 63 PASS, 0 of 862 assertions failed, 679 requests | failure — 63 PASS, 1 FAIL (`TC-FR09-029`), 2 of 876 assertions failed, 694 requests |
| Screenshot (run page) | `reports/screenshots/ci-run-a-47693514118.png` | `reports/screenshots/ci-run-b-47749489989.png` |
| Screenshot (FR-09 report from the downloaded artifact) | `reports/screenshots/ci-run-a-fr09-artifact-report.png` (21 iterations, 0 failed) | `reports/screenshots/ci-run-b-fr09-artifact-report.png` (22 iterations, 2 failed) |
| Artifact (downloaded with `gh run download`, checked by AI) | `hw06-newman-47693514118`: HTML, console, sanitized JSON per API; header on 679/679 recorded executions | `hw06-newman-47749489989`: same files; header on 694/694 recorded executions |
| Saved summaries | `reports/ci-evidence/run-a-47693514118/` | `reports/ci-evidence/run-b-47749489989/` |

Run B was triggered by one push of `923e083` together with `18a9bcc`, so GitHub labels it with the head commit `18a9bcc`. Between those two commits the only changes under
`HW06/api-tests`, `HW06/ci` and `.github` are added local rehearsal files in `ci/evidence/local-baseline-plus-one/`; scope, collections, scripts and workflow are the same as at `923e083`.

Failed assertions in run B: `rejected with non-2xx status` (got 200) and `no documented discount result is returned`.

The failing case in run B is a genuine requirement defect (`BUG-FR09-003`, issue #71): the oracle (SEC-02: a request without a valid JWT must be rejected)
is unchanged, the pipeline has no `continue-on-error`, and the run is red.

## 3. Optional extra evidence

Trigger `workflow_dispatch` with `scope = full` to show the red full-suite run (expected: FR-01 28 FAIL, FR-09 20 FAIL, FR-17 28 FAIL). Not done.

## 4. Full-suite reference

Local full suite (178 cases, 76 FAIL, 33 CAPTURED, 3 INCOMPLETE, 66 PASS) is in `newman/reports/full-suite/` and `reports/m5-full-suite-summary.md`.
It is reported as is; it is not the "all passing" sample.
After the 07/12/2026 manual UI check, `TC-FR01-041` is `FAIL` (`BUG-FR01-008`, issue #76): final totals are 66 PASS / 77 FAIL / 33 CAPTURED / 2 INCOMPLETE, 11 bugs. The figures here are the automated run.

## 5. Known limits

- Run A/B were rehearsed on Windows/Node 24 and ran on GitHub (Linux, Node 22) with the same outcomes.
- GitHub reports a Node.js 20 deprecation warning for the `@v4` actions; it does not affect the results.
- The workflow checks out the SUT repository without a token, so that repository must stay public.

## 6. Extra runs

Any later push that touches `HW06/ci/**` (for example adding screenshots under `ci/evidence/`) triggers another run of the same workflow. While `TC-FR09-029` is
in `ci/scope.json` such a run is red with the same single failing case. These runs are expected and are not counted as samples; only the runs listed in section 2 are.
