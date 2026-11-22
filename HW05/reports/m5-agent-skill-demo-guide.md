# M5 Agent Skill Demo Guide

## Status

Complete and human-reviewed on 23/11/2026. The reusable skill and continuous-testing artifacts
were checked against the local Coupon Management workflow, and the student-supplied demo link
was opened successfully without account-specific permission.

- [Agent Skill demo — 10:40](https://www.youtube.com/watch?v=4-v2rsz3xUM)
- [Related HW05 performance-testing demo — 28:09](https://youtu.be/rPJFZyzCg3k)

## Complete endpoint group demonstrated

Use the already completed Coupon Management group:

`Admin Login → Coupons List → Create Coupon → Verify → Delete Coupon → Verify Deletion`

This group covers auth-heavy, read-heavy and transactional endpoints. Its real execution
evidence already exists for Load, Stress, Spike and Endurance; the demo must not present a
synthetic or newly generated result as graded evidence.

## Suggested Vietnamese narration and screen sequence

1. **Scope and skill (45–60 s):** show the skill `SKILL.md`, endpoint mapping and the rule that
   workload values come from calibration rather than a template.
2. **Data and plan wiring (60 s):** show collision-free `coupons.csv`, `recycle=false`,
   `stopThread=true`, JWT/coupon ID extractors, semantic assertions and `run_id` cleanup.
3. **Evidence runner (60 s):** show hidden credential handling, keep-awake, resource monitor,
   raw JTL/log/HTML/analyzer outputs and overwrite protection. Do not reveal a password/JWT.
4. **Real execution evidence (90 s):** show the manifest and one existing HTML/raw-JTL pair;
   show the native screenshot where the JMeter console and backend PID/resource usage share
   one frame. State that the run was executed earlier, not by the demo recording.
5. **Raw analysis and human correction (60–90 s):** show the M4 Endurance analyzer values,
   request/s versus workflow/s correction, dashboard percentile difference and why the memory
   trend is not yet a proven leak.
6. **Continuous decision (60–90 s):** show `proposal.md`, its Mermaid flow, and demonstrate
   `decide-suite.ps1` for a docs change, a coupon/server change and a weekly event. Explain the
   dual p95 gate and confirmation-run rule.
7. **Close (30 s):** state limitations: one hardware baseline, no automatic issue creation,
   manual baseline promotion, and longer heap/GC profiling required for a leak claim.

## Video acceptance checklist

- Total duration at least 6 minutes, Vietnamese narration in the student's own voice.
- Tool and backend resource monitor appear in the same frame using real captured evidence.
- No credential, JWT or private token appears.
- The skill is shown end-to-end on the complete Coupon Management endpoint group.
- The unlisted link opens without an account-specific permission prompt.

## Video link

[Agent Skill demo on YouTube](https://www.youtube.com/watch?v=4-v2rsz3xUM)

## Human review result

**Final verdict: VALID after corrections.** Review found and corrected two integration defects:

1. The skill example used JMeter `-p`, which replaces the complete property set and had already
   caused HTML dashboard generation to fail during M3. It now uses `-q` to add the local run
   properties safely.
2. The suite-selection policy recognized `frontend/` but not the repository's actual
   `frontend-web/` directory. Both paths are now covered.

After correction, JSON and both PowerShell helpers parse successfully; docs, frontend,
backend, high-risk, weekly and main-push decisions select the intended suites; the accepted
baseline compared with itself returns `PASS`; and the synthetic regression fixture returns
`CONFIRMATION_REQUIRED` with exit code 2. The fixture remains test-only evidence.
