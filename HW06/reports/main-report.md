# HW06 — API Testing Report

**Student:** Nguyễn Đoàn Xuân Thu — **Student ID:** 23120170 — **Report date:** 07/12/2026

- Test repository (collections, scripts, reports): <https://github.com/thu2005/Software-testing> (folder `HW06/`)
- SUT repository used for execution and GitHub Issues: <https://github.com/thu2005/CSC13003_eshop>
- SUT revision under test: `85af3ba875c88283615e22cb108f13e2fccaf0e9`
- Agent Skill demo video: <https://youtu.be/saYfuxy3Ddc>

## 1. Scope

| Pool | Requirement | Endpoint |
|---|---|---|
| A | FR-01 Account registration | `POST /api/register` |
| B | FR-09 Discount coupons | `POST /api/apply-coupon` |
| C | FR-17 Coupon management | `POST /api/admin/coupons` |

The student confirmed on 04/12/2026 that this combination does not duplicate another group member's selection
(`reports/m1-scope-traceability.md`). For FR-17 the endpoint under test is coupon creation; listing and deletion are used only to
verify and clean up.

## 2. Method

### 2.1 Oracle rules

- Expected results come only from `README.md` (FR and SEC-01–SEC-07) and `api_specification.md`. Backend source is never an oracle.
- Where a status code or schema is undocumented: success = non-error response plus the documented body, formula or persisted state;
  rejection = non-2xx plus no success fields and no side effect.
- Behaviour the documents do not define is exploratory: it is captured and does not by itself create a bug.

### 2.2 Isolation

The backend drops and reseeds its database at startup, so it was never started from the working copy. Every run used a copy of the
backend under `HW06/.runtime/` with a new database (`reports/isolation-plan.md`, run manifests).

### 2.3 Pipeline per API

Parse contract → domain partitions → security mapping → schema → state → audit → added cases → execution → bug triage.
The prompts and AI outputs are in `reports/prompt-log.md`; the reviewed interactions are in the AI Audit Report (appendix).
AI tools drafted and formatted material at several of these steps, including audit and added-case documents; see section 9.

### 2.4 Execution

Postman collections generated from the reviewed case data, run with Newman 6.2.1 (console, JSON and HTML reporters), one data
iteration per test case. Every request carries `X-Student-Id: 23120170`; hostname `127.0.0.1`.

Case outcomes: **PASS** (all gating assertions passed), **FAIL** (a requirement-backed expectation was not met), **CAPTURED**
(exploratory, behaviour recorded, no verdict), **INCOMPLETE** (evidence outside the API is needed and no verdict was given).

## 3. Results

| API | AI-generated | Added | Executed | PASS | FAIL | CAPTURED | INCOMPLETE | Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-01 | 50 | 5 | 55 | 26 | 29 | 0 | 0 | 4 |
| FR-09 | 51 | 7 | 58 | 21 | 20 | 16 | 1 | 4 |
| FR-17 | 59 | 6 | 65 | 19 | 28 | 17 | 1 | 3 |
| **Total** | **160** | **18** | **178** | **66** | **77** | **33** | **2** | **11** |

| API | Audit of AI cases (VALID / INVALID / INCOMPLETE) | Newman requests | Assertions | Failed assertions |
|---|---|---:|---:|---:|
| FR-01 | 33 / 3 / 14 | 283 | 651 | 27 |
| FR-09 | 34 / 2 / 15 | 915 | 856 | 53 |
| FR-17 | 41 / 1 / 17 | 757 | 762 | 88 |

Reading notes:

- FR-01 has no `CAPTURED` outcome: its 14 exploratory cases are counted as PASS because no assertion failed. The PASS totals of
  FR-01 and of the other two APIs are therefore not directly comparable.
- Newman records `TC-FR01-041` as `INCOMPLETE`. A later UI check showed the defect, so the final result is `FAIL`
  (`BUG-FR01-008`). Raw Newman files keep the automated result (28 FAIL / 1 INCOMPLETE for FR-01).
- FR-01 failures in `TC-FR01-038` (storage check) and `TC-FR01-051` (concurrency) come from external adapters, not Newman assertions.
- Request totals include `pm.sendRequest` calls for fixtures, verification and cleanup.

## 4. Per-API pipeline

### 4.1 FR-01 — `POST /api/register`

- **Contract:** `name`, `email`, `password`; success 200 with `message` and numeric `id`. README requires password confirmation but
  the API specification names no field for it.
- **Generation:** domain partitions for every field plus the confirmation gap, SEC-01, SEC-04 (cross-layer), SEC-05, response schema,
  duplicate and replay state. SEC-02, 03, 06 and 07 are recorded as not applicable with reasons.
- **Added cases (051–055):** concurrent registration with one email, exact password boundary with `&`, SQL metacharacters in a
  password with later login, client-supplied `id`, integrity of the returned `id`.
- **Files:** `test-cases/fr01/`, `newman/reports/fr01/`, `reports/m2-execution-summary.md`.

### 4.2 FR-09 — `POST /api/apply-coupon`

- **Contract:** conditions C1–C5, percent and fixed formulas; `user_id` appears in the example body while C4 requires a valid JWT.
- **Generation:** partitions for `code`, `total_amount`, `user_id`; SEC-02 and SEC-05, SEC-04 cross-layer; response schema; usage
  lifecycle for C5. The first draft used "status differs from 200" as an oracle and was corrected in review.
- **Added cases (052–058):** exact minimum for the fixed coupon, usage transition, replay, rejected apply has no side effect, forged
  signature and `alg: none`, request-shape errors, expiry boundary.
- **Files:** `test-cases/fr09/`, `newman/reports/fr09/`, `reports/m3-execution-summary.md`.

### 4.3 FR-17 — `POST /api/admin/coupons`

- **Contract:** six required fields, admin only; success and error shapes are undocumented, so persistence is verified through
  `GET /api/coupons`.
- **Generation:** partitions for all six fields; SEC-02, SEC-03, SEC-05, SEC-04 cross-layer; persistence schema; duplicate,
  delete and recreate, rejected create.
- **Added cases (060–065):** concurrent duplicate code, `expired_at` boundaries, stored values used by apply-coupon, large integer
  `max_uses_per_user`, client-declared admin role, no change to an existing coupon.
- **Files:** `test-cases/fr17/`, `newman/reports/fr17/`, `reports/m4-execution-summary.md`.

## 5. Bugs

| Bug | Summary | Requirement | Severity / Priority | Issue |
|---|---|---|---|---|
| BUG-FR01-005 | Missing or invalid account fields accepted | FR-01 | Major / P1 | [#66](https://github.com/thu2005/CSC13003_eshop/issues/66) |
| BUG-FR01-006 | Email not unique under replay or concurrency | FR-01 | Major / P1 | [#67](https://github.com/thu2005/CSC13003_eshop/issues/67) |
| BUG-FR01-007 | Passwords stored in plaintext | SEC-01 | Critical / P0 | [#68](https://github.com/thu2005/CSC13003_eshop/issues/68) |
| BUG-FR01-008 | Registered name rendered as HTML in the web header | SEC-04 | Major / P2 | [#76](https://github.com/thu2005/CSC13003_eshop/issues/76) |
| BUG-FR09-001 | Wrong percent discount formula | FR-09 | Critical / P0 | [#69](https://github.com/thu2005/CSC13003_eshop/issues/69) |
| BUG-FR09-002 | Total equal to the minimum rejected | FR-09 C3 | Major / P2 | [#70](https://github.com/thu2005/CSC13003_eshop/issues/70) |
| BUG-FR09-003 | No JWT check | FR-09 C4, SEC-02 | Critical / P1 | [#71](https://github.com/thu2005/CSC13003_eshop/issues/71) |
| BUG-FR09-004 | Usage limit follows body `user_id` | FR-09 C5, SEC-02 | Major / P1 | [#72](https://github.com/thu2005/CSC13003_eshop/issues/72) |
| BUG-FR17-001 | Missing or null required fields accepted | FR-17 | Major / P1 | [#73](https://github.com/thu2005/CSC13003_eshop/issues/73) |
| BUG-FR17-002 | Wrong-type or out-of-range values accepted | FR-17 | Major / P1 | [#74](https://github.com/thu2005/CSC13003_eshop/issues/74) |
| BUG-FR17-003 | Non-admin can create coupons (related to #65) | FR-12, SEC-03 | Critical / P1 | [#75](https://github.com/thu2005/CSC13003_eshop/issues/75) |

Full reports: `bug-reports/`. Screenshots of the failures: `reports/screenshots/BUG-*.png` and
`TC-FR01-041-web-header-xss-name.png`. Screenshots of the GitHub Issue pages: `reports/screenshots/github-issue-66.png` to
`github-issue-76.png`.

## 6. Postman and Newman features

Collections, collection-level pre-request and test scripts, environments, collection variables, data-driven runs, per-request
scripts, `pm.sendRequest`, Newman CLI with `cli`/`json`/`htmlextra` reporters, and Newman in CI. Monitors, mock servers and cloud
workspaces were not used. Evidence per feature: `reports/postman-features.md`.

Header evidence (Postman Console): `reports/screenshots/m1-student-header.png`, `m3-fr09-student-header.png`,
`m4-fr17-student-header.png`.

## 7. CI/CD

GitHub Actions workflow `.github/workflows/hw06-api-tests.yml` creates a fresh SUT workspace and database in each job, runs Newman
and uploads the reports. Details: `reports/cicd-report.md`.

| | Run A | Run B |
|---|---|---|
| Result | success | failure |
| Cases | 63 PASS | 63 PASS, 1 FAIL (`TC-FR09-029`) |
| Commit | `de25076` | `18a9bcc` (one push containing `923e083`, which adds the failing case) |
| Link | [47693514118](https://github.com/thu2005/Software-testing/actions/runs/47693514118) | [47749489989](https://github.com/thu2005/Software-testing/actions/runs/47749489989) |

![Run A](screenshots/ci-run-a-47693514118.png)

![Run B](screenshots/ci-run-b-47749489989.png)

Run A is a **scoped sample of 63 cases that pass**, not the whole suite. The full suite is red because of the defects above, and no
expected result was weakened to make it pass (`reports/ci-run-strategy.md`).

## 8. AI-driven test generator

The diagram was drawn by the student; the pseudocode is in `reports/test-generator-design.md`; the reusable skill is
`.agents/skills/api-test-generator/SKILL.md`; demo video: <https://youtu.be/saYfuxy3Ddc>.

![Test generator diagram](../diagrams/test-generator.png)

## 9. Use of AI

AI tools used: OpenAI Codex and Claude Code. Tasks: planning, contract drafts, test-case generation, drafting and formatting of audit
and added-case documents, Postman/Newman scripts and execution, bug report and issue drafting, some screenshots, CI configuration,
report writing. The student's review, decisions and corrections are recorded in the audit documents and the AI Audit Report.

**Known gap in the log:** `reports/prompt-log.md` does not yet contain a second Claude Code session of 06–07/12/2026 that worked on
FR-09 and FR-17 audit, added cases, screenshots, issues and audit entries.

## 10. Limitations

- Run A covers 63 of 178 cases (section 7).
- `TC-FR09-047` and `TC-FR17-052` (SEC-04) remain `INCOMPLETE`; UI screenshots are attached without a case verdict.
- Exact error statuses and schemas are undocumented, so they are not asserted.
- Concurrency cases use two near-simultaneous requests; they are not a load or stress test.
- `BUG-FR01-008`: script execution through other markup and effects on other users were not tested.
- The API specification was not converted to OpenAPI (optional item).

## 11. Git history

Each API has separate generation, audit, extension and execution commits; the log is in `git-log.txt`.

| API | Generation | Audit | Extension | Execution |
|---|---|---|---|---|
| FR-01 | `a7a72ba` | `6b778d5` | `d3f0bea` | `0f9be3e` |
| FR-09 | `bdf3aa7` | `96775c2` | `2238b4f` | `f864707` |
| FR-17 | `1092d4d` | `d568914` | `d8ecdcd` | `8d63b39` |
