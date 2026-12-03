# M2 FR-01 Generation Status — 04/12/2026

M2 generation for `POST /api/register` has completed Stages 1–5. It has not been executed and it has
not received the student's mandatory Stage 6 verdict.

## Produced artifacts

- `test-cases/fr01/contract.md` — reviewed Stage 1 contract.
- `test-cases/fr01/generation-stages.md` — Stage 1–5 decisions, counts, SEC mapping and pending gates.
- `test-cases/fr01/ai-generated.md` — 50 AI-generated cases, all marked `PENDING HUMAN`.
- `api-tests/data/fr01-cases.json` — Newman iteration data with empty actual/evidence/bug fields.
- `test-cases/fr01/generation-review.md` — automated consistency review, not a human verdict.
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
| Human verdicts | Not fabricated — 50/50 remain `PENDING HUMAN` |
| Execution evidence | Not fabricated — actual result/evidence/bug ID remain empty |

## Scope decision

The executable Postman collection is intentionally deferred until after Stage 6 audit and Stage 7
student additions. Building it now would encode cases that the required human review may correct or
reject. `fr01-cases.json` already carries the setup, cleanup, execution mode, assertion intent and
expected-oracle fields needed for that later collection.

## Open gates

1. Student audits all 50 AI-generated rows and records `VALID`, `INVALID`, or `INCOMPLETE` with fixes.
2. Student adds at least five genuinely new cases with “Why AI missed this”.
3. Generate/validate the final data-driven Postman collection from the audited inventory.
4. Execute only against a disposable database, save real Newman console/HTML evidence, triage genuine failures and clean every created account.

