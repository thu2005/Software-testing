# M6 Submission Preflight — 23/11/2026

## Verdict

**CONDITIONAL PASS — do not create the final ZIP until the M6 commit is recorded.** Technical
artifacts, external links and hardware evidence pass human review. The remaining ordered steps
are commit M6, refresh `git-log.txt`, create/extract-test the ZIP, then let the student push and
submit it. The three PDFs were re-exported and read-checked after human review.

## Automated and manual checks

| Check | Result | Evidence |
|---|---|---|
| Four dated JMX files parse as XML | PASS | Load, Stress, Spike, Endurance |
| Required artifact set per run | PASS | non-empty JTL/log/resource/analyzer, HTML `index.html`, PNG |
| Raw sentinel scan | PASS | `EXTRACTION_FAILED = 0` in all four graded JTLs |
| Live JMX marker scan | PASS | no unresolved `{{...}}` marker |
| JWT literal scan | PASS | no JWT-shaped literal under `HW05/` |
| Local Markdown links in live deliverables | PASS | 21 checked, 0 broken |
| External links | PASS | public course repo, two YouTube videos and EShop issue returned HTTP 200 |
| AI Critique length | PASS | 286 whitespace-separated words |
| Scenario/date consistency | PASS | `23120170_{Load|Stress|Spike|Endurance}_20261123` across plans and evidence |
| Main report traceability | PASS | metric table matches four analyzer outputs and manifest |
| Standalone hardware screenshot | PASS | `hardware-system-information.png` and `hardware-dxdiag.png`; hostname `DESKTOP-S4URBC7` |
| Final M6 commit and refreshed Git log | **PENDING** | latest real commit is M5 `0e118fe` |
| Final push/public branch verification | **PENDING — student action** | agent did not push |

`TODO`/`placeholder` wording in PLAN/checklist is instructional text, not a live substitution.
Prompt/audit logs intentionally retain historical “chưa có” statements and rejected AI output;
they are evidence and must not be rewritten.

## Artifact inventory

- Main report: `reports/main-report.md` and `reports/main-report.pdf`.
- AI evidence: `reports/prompt-log.md`, `reports/ai-audit-report.{md,pdf}` and
  `reports/ai-critique.{md,pdf}`.
- Execution evidence: four JTLs, four HTML folders, four JMeter logs, four resource CSVs,
  four analyzer outputs and four same-frame screenshots.
- Test assets: three required graded JMX plans plus Endurance/supporting plans, CSV/config/scripts.
- Continuous testing: proposal, policy, decision helper, regression evaluator, baseline and fixture.
- History: `git-log.txt` through M5; refresh required after M6 commit.

## Remaining student steps

1. Commit the human-reviewed M6 Markdown, re-exported PDFs and hardware evidence.
2. Refresh `git-log.txt` so the M6 commit appears.
3. Rerun preflight, create `23120170_HW05_AI_Performance_100.zip`, extract-test it, then commit if
   desired.
4. Push via SSH, verify the public branch and submit the ZIP to Moodle.
