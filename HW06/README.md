# HW06 — API Testing (CSC13003)

**Student:** Nguyễn Đoàn Xuân Thu — **Student ID:** 23120170

Repository: <https://github.com/thu2005/Software-testing> (`HW06/`) · SUT and issues: <https://github.com/thu2005/CSC13003_eshop> ·
Demo video: <https://youtu.be/saYfuxy3Ddc>

## Self-assessment

| No. | Criteria | Grade | Self-assessed grade |
|---|---|---:|---:|
| 1 | API 1 (FR-01) — full pipeline: generate, audit, extend, execute, bugs | 30 | PENDING HUMAN |
| 2 | API 2 (FR-09) — full pipeline | 30 | PENDING HUMAN |
| 3 | API 3 (FR-17) — full pipeline | 30 | PENDING HUMAN |
| 4 | Agent Skills (AI-driven test generator) | 10 | PENDING HUMAN |
| | **Total** | **100** | PENDING HUMAN |

## Test summary

Number of APIs: 3.

| API | Generated (AI) | Added | Executed | Passed | Failed | Captured | Incomplete | Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-01 `POST /api/register` | 50 | 5 | 55 | 26 | 29 | 0 | 0 | 4 |
| FR-09 `POST /api/apply-coupon` | 51 | 7 | 58 | 21 | 20 | 16 | 1 | 4 |
| FR-17 `POST /api/admin/coupons` | 59 | 6 | 65 | 19 | 28 | 17 | 1 | 3 |
| **Total** | **160** | **18** | **178** | **66** | **77** | **33** | **2** | **11** |

FR-01 exploratory cases are counted as passed; notes on reading the numbers are in section 3 of the main report.

## Where to find things

| Required item | Location |
|---|---|
| Main report (MD + PDF) | `reports/main-report.md`, `reports/main-report.pdf` |
| AI Audit Report, AI Critique (MD + PDF) | `reports/ai-audit-report.*`, `reports/ai-critique.*` |
| Prompt log | `reports/prompt-log.md` |
| Excel test cases and summary | `test-cases/HW06-test-cases.xlsx`, `reports/test-summary.md` |
| Postman collections, environment, data | `api-tests/` |
| Newman HTML and console reports | `newman/reports/` |
| Postman features used | `reports/postman-features.md` |
| CI/CD report and workflow | `reports/cicd-report.md`, `ci/`, `../.github/workflows/hw06-api-tests.yml` |
| Bug reports and screenshots | `bug-reports/`, `reports/screenshots/` |
| Generator diagram and pseudocode | `diagrams/`, `reports/test-generator-design.md` |
| Git commit log | `git-log.txt` |

## Re-running the suite

Requires Node.js, a checkout of the SUT at revision `85af3ba875c88283615e22cb108f13e2fccaf0e9` with backend dependencies installed,
and `newman` plus `newman-reporter-htmlextra` in a separate folder. Run from the repository root:

```bash
node HW06/api-tests/scripts/run-suite.js --sut <SUT root> --scope full --out <output dir> --newman <newman folder>
```

The runner copies the backend into `HW06/.runtime/` and never starts the SUT from its own folder. The full suite exits non-zero
because of the reported defects.
