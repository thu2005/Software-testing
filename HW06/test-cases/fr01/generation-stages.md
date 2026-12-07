# FR-01 Generation Stages

## Stage 1 — Parse specification

The reviewed contract is in `contract.md`. Normative request fields are `name`, `email`, and
`password`; the documented success response is HTTP 200 with string `message` equal to
`User registered successfully` and a numeric `id`. Exact invalid-input statuses and error schemas
are unspecified. README requires password confirmation, but the API specification gives no field name.

## Stage 2 — Domain partitions

- `name`: 9 cases.
- `email`: 13 cases.
- `password`: 13 cases.
- Confirm-password contract gap: 2 exploratory `INCOMPLETE` cases.

## Stage 3 — Security mapping

- SEC-01: applicable; registration plus isolated storage diagnostic checks plaintext-at-rest risk.
- SEC-02: N/A; registration is documented without JWT and is the public account-entry endpoint.
- SEC-03: N/A; this is not an admin API.
- SEC-04: cross-layer; XSS input can be sent by API, but safe rendering must be checked in the UI.
- SEC-05: applicable; SQL metacharacter cases check that input cannot alter query structure or unrelated data.
- SEC-06: N/A; it applies to profile update, so the additional registration role-injection check is not mislabeled SEC-06.
- SEC-07: N/A; no reset OTP is involved.

Additional checks cover sensitive response disclosure, registration role injection, and the public auth boundary.

## Stage 4 — Schema oracle

Success cases validate status 200, JSON Content-Type, documented message, and numeric id. The duplicate
error schema stays `INCOMPLETE` because the specification does not define its status or body.

## Stage 5 — State model

The suite distinguishes a pre-existing duplicate from immediate replay, verifies persistence via login,
and keeps delete-then-reuse exploratory because reuse after deletion is not specified.

## Inventory

| Stage | Count |
|---|---:|
| Stage 2 — Domain partitions | 35 |
| Stage 2 — Contract gap | 2 |
| Stage 3 — Security | 7 |
| Stage 4 — Schema | 3 |
| Stage 5 — State | 3 |
| **Total AI-generated** | **50** |

## Later stages (completed after this generation snapshot)

- Stage 6: audit of the 50 AI-generated rows is recorded in `audit.md`.
- Stage 7: 5 added cases are recorded in `student-added.md`.
- Execution (M2): 55 cases run; results in `newman/reports/fr01/` and the workbook.
