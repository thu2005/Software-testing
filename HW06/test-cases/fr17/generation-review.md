# M4 FR-17 Generation Technical Review

AI consistency review, not the student's Stage 6 verdict.

| Check | Result |
|---|---|
| Minimum AI-generated cases | PASS — 59 >= 35 |
| Sequential unique IDs | PASS — TC-FR17-001 through TC-FR17-059 |
| Unique risk labels | PASS — 59/59 |
| Normative vs incomplete | PASS — 43 normative, 16 incomplete |
| Invented success/error status or schema | PASS — none |
| Six required fields each have missing/null cases | PASS |
| Boundaries (`discount_value` 0/1, `min_order_amount` 0/-1, `max_uses` 0/1) | PASS |
| percent > 100, past date, integer-only, coercion | PASS — exploratory/INCOMPLETE |
| SEC-02 / SEC-03 / SEC-05 | PASS — rejection and tables-intact oracles |
| SEC-04 | PASS — API case stays INCOMPLETE pending UI evidence |
| Human audit / execution fabrication | PASS — every row PENDING HUMAN, no actual/evidence/bug |

## Known generator choices to challenge in audit

- Omitted/`null` `max_uses_per_user` is treated as a violation because FR-17 lists it as required; the implementation may default it, but that is not the oracle.
- Empty-string `code` and wrong-type (numeric) `code`/`type` are treated as required-field/type violations from the API example; they are the most contestable normative rows.
- Percent exactly 100 is a normative success (only `> 0` is documented).

## Gate still open

Nguyễn Đoàn Xuân Thu must review all rows into `audit.md` and add at least five student-authored cases.
