# CI/CD Report — HW06 API Tests in GitHub Actions

**Status:** pipeline and commits prepared locally; the two GitHub runs are **PENDING HUMAN** (they need the student's `git push`).
No run URL, screenshot or timestamp below has been invented.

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
| GitHub run URL | **PENDING HUMAN** | **PENDING HUMAN** |
| Screenshot | **PENDING HUMAN** | **PENDING HUMAN** |
| Downloaded artifact check | **PENDING HUMAN** | **PENDING HUMAN** |

The failing case in run B is a genuine requirement defect (`BUG-FR09-003`, issue #71): the oracle (SEC-02: a request without a valid JWT must be rejected)
is unchanged, the pipeline has no `continue-on-error`, and the run is red.

## 3. How the student produces the evidence

1. Push the commits up to `de25076` first (`git push origin de25076:main` or push the branch before the B commit), wait for the run, then push `923e083`.
   Pushing both together triggers only one run (for the head commit).
2. For each run: open the Actions run page, screenshot the summary and the job log tail (counts), download the artifact and open the HTML report.
3. Paste the URLs/SHAs and screenshot paths into the table above and into `ci/evidence/`.
4. Optional: trigger `workflow_dispatch` with `scope = full` to show the honest red full-suite run (expected: FR-01 28 FAIL, FR-09 20 FAIL, FR-17 28 FAIL).

## 4. Full-suite reference

Local full suite (178 cases, 76 FAIL, 33 CAPTURED, 3 INCOMPLETE, 66 PASS) is in `newman/reports/full-suite/` and `reports/m5-full-suite-summary.md`.
It is reported as is; it is not the "all passing" sample.

## 5. Known limits

- Run A/B were rehearsed on Windows/Node 24; the first GitHub run is also the first Linux/Node 22 execution. An environment-only failure would be fixed in the
  tooling and re-run, never by changing a case or oracle.
- The workflow checks out the SUT repository without a token, so that repository must stay public.

## 6. Extra runs

Any later push that touches `HW06/ci/**` (for example adding screenshots under `ci/evidence/`) triggers another run of the same workflow. While `TC-FR09-029` is
in `ci/scope.json` such a run is red with the same single failing case. These runs are expected and are not counted as samples; only the runs listed in section 2 are.
