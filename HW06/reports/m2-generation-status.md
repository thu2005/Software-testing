# M2 FR-01 Generation Status — 04/12/2026

M2 for `POST /api/register` completed Stages 1–7 and disposable execution on 06/12/2026.
The final inventory contains 55 cases; real Newman and external-adapter evidence is retained.

## Produced artifacts

- `test-cases/fr01/contract.md` — reviewed Stage 1 contract.
- `test-cases/fr01/generation-stages.md` — Stage 1–5 decisions, counts, SEC mapping and pending gates.
- `test-cases/fr01/ai-generated.md` — 50 AI-generated cases with the original human verdict, reasoning and correction integrated.
- `test-cases/fr01/reviewed-suite.md` — combined traceability for all 55 reviewed/student-authored cases.
- `api-tests/data/fr01-cases.json` — immutable 55-case Newman inventory; run outcomes are separated into `newman/reports/fr01/fr01-case-results.json`.
- `api-tests/collections/HW06-FR01.postman_collection.json` — reviewed deterministic data-driven harness used by the M2 run.
- `test-cases/fr01/generation-review.md` — automated consistency review, not a human verdict.
- `test-cases/fr01/audit.md` — 100% human review: 33 `VALID`, 3 `INVALID`, 14 `INCOMPLETE`.
- `test-cases/fr01/student-added.md` — five new student-authored cases, `TC-FR01-051`–`055`.
- `api-tests/scripts/generate-fr01-artifacts.js` — reproducible generator and validation rules.

## Quality checks completed

| Check | Result |
|---|---|
| AI-generated count | PASS — 50 distinct risks, minimum is 35 |
| Sequential IDs | PASS — `TC-FR01-001` through `TC-FR01-050` |
| Requirement oracle separation | PASS — 37 normative, 13 `INCOMPLETE` |
| Error status handling | PASS — no undocumented 400/409/422 oracle |
| Confirm-password mismatch | PASS — guessed wire fields remain exploratory/`INCOMPLETE` |
| SEC-01–SEC-07 mapping | PASS — applicability and N/A reasons recorded |
| JSON parse/generator validation | PASS |
| Human audit | PASS — 50/50 reviewed in `audit.md`; verdicts preserved at 33 `VALID`, 3 `INVALID`, 14 `INCOMPLETE` |
| Student extension | PASS — 5 distinct cases with a concrete “Why AI missed this” rationale |
| Reviewed inventory integration | PASS — 55/55 sequential unique IDs and risks |
| Audit corrections | PASS — `007`, `017`, `018` use corrected `INCOMPLETE` oracles; `048` renders its replay invariant correctly |
| Collection static validation | PASS — JSON parse, v2.1 structure, 11 deterministic requests and 22 script blocks parse |
| Human harness review | PASS — missing assertions, identity lookup and cleanup fallback corrected on 06/12/2026 |
| External adapters | EXECUTED — DB/concurrency evidence captured; UI case `TC-FR01-041` remains `INCOMPLETE` |
| Execution evidence | PASS — 55 iterations, 283 requests, 651 assertions, 27 Newman assertion failures; 26/28/1 case outcomes |

## Scope decision

The executable Postman collection and reviewed 55-case inventory are generated, human-reviewed, and
executed. The harness uses explicit setup, target, supplemental verification, persisted-identity lookup
and sequential cleanup with an email fallback. External readiness was enabled only in an ignored
execution-data copy after real DB/concurrency evidence existed; the reviewed source inventory remains
unchanged. Newman and external outcomes are reported separately and reconciled in `m2-execution-summary.md`.

## Remaining human-only gates

1. Keep `TC-FR01-041` incomplete unless a real current UI route, browser observation, and screenshot exist.
2. Capture readable screenshots for the three local bug reports.
3. Review the proposed bug reports and explicitly approve any GitHub Issue creation.
4. Assign the human verdict for the current AI audit entry.
