# M3 FR-09 Generation Technical Review

This is an AI consistency review, not the student's mandatory Stage 6 verdict.

| Check | Result |
|---|---|
| Minimum AI-generated cases | PASS — 51 >= 35 |
| Sequential unique IDs | PASS — TC-FR09-001 through TC-FR09-051 |
| Unique risk labels | PASS — 51/51 |
| Normative vs incomplete oracle | PASS — 36 normative, 15 incomplete |
| Invented success/error status or error schema | PASS — none |
| C3 equality boundary | PASS — equality is a normative success |
| C4 / SEC-02 | PASS — missing, malformed, and expired JWT remain rejection cases |
| C5 lifecycle | PASS — usage is deliberately seeded; apply is not assumed to increment it |
| Body user_id spoofing | PASS — both bypass directions use JWT identity as oracle |
| Undocumented constraints | PASS — caps, negative final, coercion, and integer-only questions are INCOMPLETE |
| Human audit fabrication | PASS — every row is PENDING HUMAN |
| Execution/evidence fabrication | PASS — actual result, evidence, and bug ID are empty |

## Corrections applied during generation review

- Corrected the threshold boundary to `total_amount >= min_order_amount`; no strict-`>` source behavior was copied into the oracle.
- Separated percent and fixed formula expectations and did not add an undocumented zero floor for `final_amount`.
- Kept percent above 100 and wrong-type coercion exploratory instead of reporting validation defects without a requirement.
- Bound C5 to the authenticated JWT user and added two complementary `user_id` spoof cases.
- Modeled usage creation through `POST /api/coupon-usage`; no case assumes a successful apply consumes a use.
- Kept error status/body unspecified while retaining requirement-backed rejection for C1–C5 and SEC-02.

## Gate still open

Nguyễn Đoàn Xuân Thu must review all rows and create `audit.md`, then add at least five student-authored
cases. This technical review cannot supply either human-owned artifact.
