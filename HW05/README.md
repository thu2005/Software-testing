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
| M5 — Continuous proposal and demo | **Complete; human-reviewed with two demo videos** | [Continuous proposal](continuous-testing/proposal.md) |
| M6 — Finalization | **Human-reviewed**; hardware evidence added, awaiting final commit/Git-log refresh and ZIP verification | [Main report](reports/main-report.md) |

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
- [Continuous performance-testing proposal](continuous-testing/proposal.md)
- [Agent Skill demo guide](reports/m5-agent-skill-demo-guide.md)
- [Main report](reports/main-report.md)
- [AI Critique](reports/ai-critique.md)
- [M6 submission preflight](reports/m6-preflight.md)

## Demo video

- [HW05 Performance Testing Demo](https://youtu.be/rPJFZyzCg3k) — 28:09, covers the
  Load, Stress, Spike and Endurance execution/evidence workflow.
- [HW05 Agent Skill Demo](https://www.youtube.com/watch?v=4-v2rsz3xUM) — 10:40,
  demonstrates the reusable `perf-test-workflow` skill on Coupon Management.

Both links were opened successfully without account-specific permission during the M5 review
on 23/11/2026. The student supplied them as the unlisted submission videos.

## Test summary and self-assessment

| Scenario | Samples | p95 | Error | Throughput |
|---|---:|---:|---:|---:|
| Load | 114,736 | 17 ms | 0.0000% | 319.0266 req/s |
| Stress | 109,853 | 31 ms | 0.0000% | 305.3813 req/s |
| Spike | 101,157 | 46 ms | 0.0000% | 337.7416 req/s |
| Endurance | 338,921 | 11 ms | 0.0000% | 376.6752 req/s full run |

Endurance sustained 397.0574 req/s (about 66.18 complete workflows/s) after warm-up at
8 VU, with final-window p95 7–8 ms, backend CPU p95 12.015%, RSS max 163.117 MB and private
memory max 198.840 MB. One functional access-control bug was reported; no performance issue
was justified by the graded evidence.

| Criterion | Maximum | Self-assessed |
|---|---:|---:|
| Task 1 — Load | 30 | 30 |
| Task 1 — Stress | 20 | 20 |
| Task 1 — Spike | 20 | 20 |
| Task 2 — AI analysis/misinterpretation | 10 | 10 |
| Task 3 — Continuous testing | 10 | 10 |
| Agent Skill | 10 | 10 |
| **Total** | **100** | **100 (provisional)** |

Hardware evidence is available from [System Information](reports/screenshots/hardware-system-information.png)
and [DirectX Diagnostic Tool](reports/screenshots/hardware-dxdiag.png). The final ZIP is intentionally
not created yet: M6 still needs a real commit, after which `git-log.txt` must be refreshed. Public repository:
[thu2005/Software-testing](https://github.com/thu2005/Software-testing).

## Current M2 result

- Calibration knee: approximately 12–16 VU; 8 VU selected as the stable Load level.
- Final models: Load 8 VU; Stress 4→8→12→16 VU; Spike baseline 8 VU with two 24-VU bursts.
- Three dated JMX plans parse and pass controlled smoke runs with 0 failed samples.
- M2 used 25,000 unique coupon rows; M4 preparation expands the same deterministic dataset
  to 60,000 rows for the 15-minute Endurance estimate and safety margin.
- Calibration/dry-run evidence is not presented as the graded M3 scenario result.

## Current M5 result

- Commit/path/risk rules select Smoke, Load or the full performance suite without running the
  expensive suite for every documentation change.
- Regression policy uses per-label raw-JTL p95 with dual +20%/+5 ms noise gates, throughput and
  error gates, then two confirmation runs before failing a commit.
- The Load baseline remains human-promoted and hardware/profile-specific; harness-change runs
  cannot promote it.
- `perf-test-workflow` now includes the verified credential, collision, cleanup, scheduler,
  percentile and memory/GC lessons from M1–M4.
- Human review corrected the JMeter property argument from `-p` to `-q` in the reusable skill
  and added the repository's actual `frontend-web/` path to the suite-selection policy.
- JSON/PowerShell parsing, suite-selection branches, baseline self-comparison and the synthetic
  regression branch were rechecked after correction.
- The separate performance-testing and Agent Skill videos are linked above; M5 is complete.
