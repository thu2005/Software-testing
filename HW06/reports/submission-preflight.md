# Submission Preflight — HW06

Checked on 07/12/2026.

## Required contents

| Item | Location | Status |
|---|---|---|
| Main report MD + PDF, with AI audit | `reports/main-report.*` | ready |
| Public repository link | main report, README | ready |
| Postman collections, Newman HTML, feature list | `api-tests/`, `newman/reports/`, `reports/postman-features.md` | ready |
| CI/CD report with two runs, screenshots, links | `reports/cicd-report.md` | ready; run A is a 63-case scoped sample |
| Excel test cases and test summary | `test-cases/HW06-test-cases.xlsx` (sheet `Summary`) | ready |
| Generator diagram and pseudocode | `diagrams/`, `reports/test-generator-design.md` | ready |
| Bug reports and GitHub Issue screenshots | `bug-reports/`, `reports/screenshots/github-issue-66..76.png` | ready |
| AI Audit Report MD + PDF | `reports/ai-audit-report.*` | ready, but see open item 3 |
| AI Critique MD + PDF | `reports/ai-critique.*` | **PENDING HUMAN** |
| Git commit log | `git-log.txt` | ready (regenerate after the last commit) |
| README with self-assessment and summary | `README.md` | **self-assessment PENDING HUMAN** |
| API specification as OpenAPI | — | not done (optional) |

## Automated checks

- Tracked and new files scanned for the SUT seed passwords, JWTs and GitHub tokens. One script that held credential literals was fixed;
  the old commits still contain them (they are the SUT's public seed values).
- JSON files parse. Links in README, main report, CI report and bug reports returned HTTP 200.
- Counts in README, main report, test summary and workbook: 178 cases, 66 / 77 / 33 / 2, 11 bugs.

## Open items (student)

1. Write the AI critique (200–300 words) in `reports/ai-critique.md`.
2. Fill the self-assessment table in `README.md`.
3. Decide on the unlogged second Claude Code session. The assignment requires a complete AI log (sections 2 and 9). If it is added,
   remove the "known gap" sentences in section 9 of the main report and in the AI audit declaration.
4. Decide `TC-FR09-047` and `TC-FR17-052` (currently INCOMPLETE).
5. After any edit: `node api-tests/scripts/build-submission.js --pdf --gitlog`, commit, push.
6. Build `23120170_HW06_AI_API_<grade-3-digits>.zip` from `HW06/` plus `../.github/workflows/hw06-api-tests.yml`, **excluding
   `HW06/.runtime/`**; extract it to a temporary folder and check the contents before uploading.
