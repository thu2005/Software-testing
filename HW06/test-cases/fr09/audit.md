# Stage 6 Human Audit — FR-09 `POST /api/apply-coupon`

**Reviewer:** Nguyễn Đoàn Xuân Thu — 23120170
**Review date:** 06/12/2026
**Scope:** 51 AI-generated cases, `TC-FR09-001` through `TC-FR09-051`
**Sources:** EShop `README.md` FR-09 (C1–C5, formulas, sample coupons) and SEC-02/SEC-05/SEC-04; `api_specification.md` §5.1; reviewed `contract.md`

## Summary

| Verdict | Count | Meaning in this audit |
|---|---:|---|
| `VALID` | 34 | Case, setup and requirement oracle are supported and executable. |
| `INVALID` | 2 | The proposed success oracle is unsupported and must be replaced. |
| `INCOMPLETE` | 15 | Useful risk, but the specification lacks an oracle; capture only, never a bug on its own. |
| **Total** | **51** | **100% reviewed** |

`INCOMPLETE` is not an observed failure. Those cases may run for behavior capture only.

## Cross-cutting defects in the generated artifact

1. **Precondition column is copy-pasted.** Every row says "seeded active coupon; authenticated test user
   below the usage limit", which contradicts rows that need an inactive/fixed-equal/over-limit coupon,
   an at-limit user, an admin token, or no token (008, 025–027, 029–031, 036, 037, 039, 042–045). The
   `Setup / usage` column is the real precondition; the collection must be generated from it.
2. **Success/rejection gating.** README/API spec define no success status or error schema. Success cases
   gate on: non-error response (2xx), JSON body, numeric `discount_amount` and `final_amount` with the
   documented values. Rejection cases gate on: not 2xx **and** body contains neither `discount_amount`
   nor `final_amount`. Do not assert an exact error status, key or message.
3. **Inputs are under-specified in the Markdown.** Rows 001, 002, 025, 041, 049 omit the concrete
   `total_amount`; rows 009, 015 etc. leave the coupon implicit. Fix in the JSON data (see per-case notes).
4. **Floating-point.** Percent results (e.g. 30000.1) must be compared with tolerance (±1e-6), not `===`.
5. **Near-duplicates kept on purpose.** 001/028/040/048 share SAVE10 + 500000; 002/049 share BIGBUY + 600000.
   They differ in the layer asserted (value vs schema vs identity vs explicit-zero usage), so they are kept,
   but they must not be counted as separate coverage of the C1–C5 matrix.
6. **Secrets.** Expired/tampered JWT fixtures (031) need the disposable SUT's signing secret. Generate the
   token in a setup script, never hard-code the secret in the collection, report or workflow.

## Per-case verdicts

| ID | Verdict | Reasoning | Student correction / execution rule |
|---|---|---|---|
| TC-FR09-001 | VALID | SAVE10 (10%, min 300000) with all five conditions met; formula gives 50000 / 450000. | Fix input `total_amount = 500000`. Assert 2xx + both amounts. |
| TC-FR09-002 | VALID | BIGBUY fixed 50000, min 500000; total 600000 gives 550000. | Fix input `total_amount = 600000` (the Markdown omits it). |
| TC-FR09-003 | VALID | Empty code matches no coupon, so C1 fails. | Assert rejection and no discount fields; no exact status. |
| TC-FR09-004 | VALID | `code` is required; absence cannot satisfy C1. | Same rejection gate. |
| TC-FR09-005 | VALID | `null` is not an existing coupon code (C1). | Same rejection gate. |
| TC-FR09-006 | VALID | A number is not the documented string code and matches no coupon. | Same rejection gate; use `123456`, not a value equal to a seeded code. |
| TC-FR09-007 | VALID | Unknown well-formed code fails C1. | Use run-scoped unknown code such as `NOPE-<runId>`. |
| TC-FR09-008 | VALID | `is_active = 0` fails C1 explicitly. | Precondition is wrong in the Markdown: create/seed an inactive coupon fixture with min below total so that only C1 fails. |
| TC-FR09-009 | VALID | Seeded EXPIRED (`expired_at` 2020-01-01, min 100000) fails C2. | Use total ≥ 100000 so C3 holds and only C2 fails. |
| TC-FR09-010 | INCOMPLETE | README does not say whether codes are case-sensitive. | Capture only; no bug from accept/reject. |
| TC-FR09-011 | INCOMPLETE | Trimming is not specified. | Capture only; record whether the response matches SAVE10's calculation. |
| TC-FR09-012 | INCOMPLETE | Same as 011 for trailing whitespace. | Capture only. |
| TC-FR09-013 | VALID | C3 states `>=`; total equal to min must succeed: 30000 / 270000. | The Input cell is garbled ("total_amount = SAVE10 min_order_amount = 300000"). Fix to `code=SAVE10, total_amount=300000`. |
| TC-FR09-014 | VALID | Just above the threshold; formula gives 30000.1 / 270000.9. | Compare with tolerance, not strict equality. |
| TC-FR09-015 | VALID | One below min fails C3. | Rejection gate. |
| TC-FR09-016 | VALID | 0 < min, so C3 fails. | Rejection gate. |
| TC-FR09-017 | VALID | -1 < min, so C3 fails. | Rejection gate. |
| TC-FR09-018 | VALID | `total_amount` is required by contract; absence cannot satisfy C3. | Rejection gate. |
| TC-FR09-019 | VALID | `null` is not a number satisfying C3. | Rejection gate. |
| TC-FR09-020 | INCOMPLETE | Numeric-string coercion is not documented; success and rejection are both defensible. | Capture status, body and returned types; no bug. |
| TC-FR09-021 | INCOMPLETE | Boolean handling unspecified (`true` may coerce to 1, then fail C3 anyway). | Capture only; do not assert a validation status. |
| TC-FR09-022 | INCOMPLETE | Object-typed total: handling unspecified. | Capture only; also confirm the server stays responsive. |
| TC-FR09-023 | INCOMPLETE | Integer-only currency is not a documented constraint. | Capture accept/reject and the returned math only. |
| TC-FR09-024 | VALID | Formula applies to any total ≥ min; 1e12 is below 2^53, so 999999950000 is exact. | Assert exact integer arithmetic; this is not a max-amount test. |
| TC-FR09-025 | VALID | Fixed discount equal to total yields final 0 by the formula; no floor needed to reach it. | Precondition wrong in the Markdown: create a run-scoped fixed coupon (discount 100000, min ≤ 100000); total = 100000; cleanup by ID. |
| TC-FR09-026 | INCOMPLETE | Formula gives a negative `final_amount`, but README defines no floor or cap. | Exploratory; capture only, never a bug. |
| TC-FR09-027 | INCOMPLETE | Coupon-creation bounds (percent > 100) are not specified in FR-09. | Exploratory; capture only. |
| TC-FR09-028 | VALID | Valid JWT with matching `user_id` and unused coupon is the C4 happy path. | None beyond the gating rules. |
| TC-FR09-029 | VALID | C4 and SEC-02 require a valid JWT. | Rejection gate. Not a bug-by-source: the route currently lacks auth middleware, but the oracle stays C4. |
| TC-FR09-030 | VALID | A malformed token is not a valid JWT (C4). | Rejection gate. |
| TC-FR09-031 | VALID | An expired token is not valid (C4/SEC-02). | Rejection gate. Generate the token in a setup script from the disposable SUT secret; do not store the secret. |
| TC-FR09-032 | INCOMPLETE | The API example shows `user_id`, but requiredness and fallback to the token are unspecified. | Capture only. |
| TC-FR09-033 | INCOMPLETE | `null` `user_id` handling unspecified. | Capture only. |
| TC-FR09-034 | INCOMPLETE | Numeric-string identifier coercion unspecified. | Capture only; also record that the JWT user's usage (not the string's) was evaluated. |
| TC-FR09-035 | INVALID | Oracle demands success for a nonexistent body `user_id`. README/API spec never define how body `user_id` relates to the JWT, so a rejection of an unknown ID is equally defensible. | Change to `INCOMPLETE`; capture status/body. Gate only on the safety invariant: no discount is granted that C1–C5 would deny for the JWT user. |
| TC-FR09-036 | VALID | Contract binds C5 to the logged-in (C4) user. A user at limit must not escape C5 by changing the body ID. | Seed the at-limit usage for the token user via `POST /api/coupon-usage`; rejection gate; verify usage count unchanged afterwards. |
| TC-FR09-037 | VALID | Mirror of 036 from the same contract line: the token user is unused, so C5 holds. | Seed another real user at limit; success gate; if the SUT rejects, record as a candidate defect only after confirming the contract line with the student. |
| TC-FR09-038 | INVALID | Same defect as 035: `user_id = 0` may be legitimately rejected as invalid input; the success oracle is unsupported. | Change to `INCOMPLETE`; capture only. |
| TC-FR09-039 | VALID | C4 requires a valid logged-in user and nowhere excludes admins. | Use an admin fixture token for its own identity and below-limit usage; success gate. |
| TC-FR09-040 | VALID | Zero prior uses < max (C5). | Seed explicit zero usage (count rows before the call). |
| TC-FR09-041 | VALID | VIP100 max = 2 with one use is below limit: 100000 / 300000. | Total must be 400000; seed exactly one VIP100 usage for the token user. |
| TC-FR09-042 | VALID | SAVE10 max = 1 and one prior use: count equals max, so C5 (`<`) fails. | Rejection gate; total ≥ 300000 so only C5 fails. |
| TC-FR09-043 | VALID | Count above max still fails C5. | Rejection gate; seed three VIP100 usages via the usage endpoint (or a disclosed isolated fixture). |
| TC-FR09-044 | VALID | C5 is per coupon; BIGBUY usage must not block SAVE10. | Success gate; seed BIGBUY usage for the token user only. |
| TC-FR09-045 | VALID | C5 is per user; another user's usage must not block this user. | Success gate; seed usage for a second fixture user only. |
| TC-FR09-046 | VALID | SEC-05 requires SQL input to remain data. | Use `' OR '1'='1`; assert rejection gate, and coupons/usage row counts and schema unchanged. |
| TC-FR09-047 | INCOMPLETE | SEC-04 concerns UI rendering; an API-only run cannot prove escaping. | Capture API behavior; a SEC-04 verdict needs real UI evidence. |
| TC-FR09-048 | VALID | Success body must carry numeric `discount_amount` and `final_amount` (API spec §5.1). | Assert JSON content-type, types, values; permit extra keys. |
| TC-FR09-049 | VALID | Same schema oracle for the fixed coupon. | Use BIGBUY, total 600000; permit extra keys. |
| TC-FR09-050 | INCOMPLETE | C1 requires rejection, but status, Content-Type, keys and message are unspecified. | Capture the error shape as non-gating evidence. |
| TC-FR09-051 | INCOMPLETE | Whether apply writes usage is unspecified; a before/after change is not an oracle. | Capture the two counts only. The reject-side invariant is covered by student case `TC-FR09-055`. |

## Required corrections before collection generation

1. Regenerate the precondition from `Setup / usage` per row and drop the copy-pasted precondition text.
2. Put concrete `code` and `total_amount` for every row into the JSON data (001, 002, 013, 025, 041, 049).
3. Reclassify `TC-FR09-035` and `TC-FR09-038` as exploratory `INCOMPLETE`; the first audit verdict
   (`INVALID`) is kept in this file and must not be overwritten.
4. Apply tolerance comparison to percent results and fix the garbled Input of `TC-FR09-013`.
5. Define every fixture (inactive coupon, fixed-equal coupon, at-limit users, admin token) with a cleanup manifest.
