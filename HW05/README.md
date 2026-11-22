# HW05 — Performance Testing

## Student

| Field | Value |
|---|---|
| Name | Nguyễn Đoàn Xuân Thu |
| Student ID | 23120170 |
| Class / Cohort | CQ2023/31 |

## Scope

`Admin Login → Coupons List → Create Coupon → Verify Coupons List → Delete Coupon → Verify Deletion`

| Endpoint group | Endpoints |
|---|---|
| Auth-heavy | `POST /api/login` |
| Read-heavy | `GET /api/coupons` |
| Transactional | `POST /api/admin/coupons`, `DELETE /api/admin/coupons/${couponId}` |

This Coupon Management workflow does not overlap the group's Products/Checkout, Category
Management, or Admin Orders/User Management workflows.

## Progress

| Milestone | Status | Evidence |
|---|---|---|
| M1 — Baseline, contract and data model | **Complete**; known defect `BUG-FR12-001` | [M1 baseline](reports/m1-baseline.md) |
| M2 — Calibration and three plans | **Complete** | [M2 calibration and review](reports/m2-calibration-and-plan-review.md) |
| M3 — Load / Stress / Spike execution | **Complete**; three valid graded runs | [Run manifest](reports/run-manifest.md) |
| M4 — Endurance and AI analysis | **Complete**; valid 15-minute run, human-reviewed | [Endurance analysis](reports/m4-endurance-analysis.md) |
| M5 — Continuous proposal and demo | Not started | — |
| M6 — Finalization | Not started | — |

## Current M1 result

- Smoke workflow: PASS, six requests completed.
- Coupon counts: `4 → 5 → 4`; cleanup verified.
- CSV validation: 1,000 rows, 1,000 unique suffixes, 0 malformed rows.
- SUT: `CSC13003-eshop` `main` at `85af3ba`, with pre-existing local changes documented
  in the M1 baseline.
- JMeter 5.6.3: verified at `C:\Users\X1 Carbon\apache-jmeter-5.6.3` with JDK 17.
- Access-control finding: a non-admin user can create coupons through an admin endpoint;
  evidence is retained as `BUG-FR12-001`, the test coupon was cleaned up, and the defect is
  tracked in [CSC13003_eshop issue #65](https://github.com/thu2005/CSC13003_eshop/issues/65).
- Native JMeter evidence is stored in [`perf/results/screenshots`](perf/results/screenshots/)
  with its raw JTL and reproducible one-iteration evidence plan.

## Working documents

- [Execution plan](PLAN.md)
- [Submission checklist](submission-checklist.md)
- [M1 baseline](reports/m1-baseline.md)
- [JMeter setup for this machine](reports/jmeter-setup.md)
- [Prompt log](reports/prompt-log.md)
- [AI audit report](reports/ai-audit-report.md)
- [M3 manual run guide](reports/m3-run-guide.md)
- [Run manifest](reports/run-manifest.md)
- [M4 Endurance analysis](reports/m4-endurance-analysis.md)

The final self-assessment and test summary will be completed only after real scenario runs.

## Current M2 result

- Calibration knee: approximately 12–16 VU; 8 VU selected as the stable Load level.
- Final models: Load 8 VU; Stress 4→8→12→16 VU; Spike baseline 8 VU with two 24-VU bursts.
- Three dated JMX plans parse and pass controlled smoke runs with 0 failed samples.
- M2 used 25,000 unique coupon rows; M4 preparation expands the same deterministic dataset
  to 60,000 rows for the 15-minute Endurance estimate and safety margin.
- Calibration/dry-run evidence is not presented as the graded M3 scenario result.
