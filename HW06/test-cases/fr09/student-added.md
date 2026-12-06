# Stage 7 Student-Added Test Cases — FR-09 `POST /api/apply-coupon`

**Author:** Nguyễn Đoàn Xuân Thu — 23120170
**Date:** 06/12/2026
**Count:** 7 genuinely new cases (minimum 5)

These cases are separate from `TC-FR09-001`–`051` and do not count corrected AI cases. Every request carries
`X-Student-Id: 23120170`. Success gate: 2xx + numeric `discount_amount`/`final_amount` with the documented values
(float tolerance). Rejection gate: not 2xx and no discount fields; exact status/body are unspecified.

| ID | Category | Requirement | Input / action | Expected result | Setup / cleanup | Why AI missed this |
|---|---|---|---|---|---|---|
| TC-FR09-052 | domain/total_amount-boundary | FR-09 C3; fixed formula | BIGBUY with `total_amount = 500000` (exact minimum), then a second request with `499999`. | 500000: success, discount 50000, final 450000. 499999: rejected. | Valid user, zero BIGBUY usage; no cleanup beyond run fixtures. | The AI tested the `>=` boundary only on the percent coupon SAVE10 (013–015). A per-coupon threshold lookup or a hard-coded 300000 would pass those and fail here on a different coupon and a fixed formula. |
| TC-FR09-053 | state/usage-transition | FR-09 C5; contract lifecycle | SAVE10 for a user with zero usage: apply (succeeds). Record one use via authenticated `POST /api/coupon-usage`. Apply again with the same body. | First apply succeeds (450000). After the recorded use the same request is rejected (count 1 = max 1). | Snapshot usage count before and after each step; delete usage rows and the fixture user. | AI seeded each usage state directly (040–043) but never moved one user across the limit in a single flow. It therefore missed stale-state or caching defects that only show when the count changes between two applies. |
| TC-FR09-054 | state/replay | FR-09 C5; contract lifecycle | Send the identical valid SAVE10 apply request twice in a row without recording usage. | Each response must match C1–C5 evaluated against the usage count snapshotted just before it: if the count is unchanged both succeed identically, if the count rose the second is rejected. No assertion that apply increments usage. | Snapshot count before and after each call; delete run fixtures. | AI case 051 compares counts around one apply but never replays the request. Replay is where a single-use coupon would be double-spent, and the oracle has to be written as a consistency invariant because the spec is silent. |
| TC-FR09-055 | state/reject-no-side-effect | FR-09 C5; contract lifecycle | Send a rejected apply (SAVE10 with `total_amount = 299999`) for a user with zero usage; separately for a user at limit. | Rejected in both. Usage row count for the user and coupon is identical before and after; no other table row count changes. | Snapshot `coupon_usage` counts via diagnostic read in the isolated DB; delete fixtures. | AI checked usage change only for a successful apply (051). A rejected request that still consumes a use, or an at-limit user whose count keeps growing, would pass every rejection case it generated. |
| TC-FR09-056 | security/jwt-signature | FR-09 C4; SEC-02 | Well-formed three-part JWT for the user with a tampered signature, and one with `alg: none`; valid body. | Both rejected. | Build tokens in a setup script from a valid token; never store the signing secret. | AI covered a missing, a non-JWT string and an expired token, but all of those fail before signature verification. Forged-signature and `alg: none` tokens test whether the signature is actually verified. |
| TC-FR09-057 | domain/request-shape | API spec §5.1; FR-09 C1 | Valid JWT; send an empty body `{}`, then a malformed JSON string, then no body at all. | Each is rejected with no discount fields; the next valid request in the same run still succeeds, proving the server did not crash. | No fixtures beyond the valid user; run after the other cases to prove availability. | AI partitioned each field separately, but only inside a well-formed JSON object. It never tested an unparseable or missing body, which hits the parser rather than the validation path. |
| TC-FR09-058 | domain/expiry-boundary | FR-09 C2 | Run-scoped percent coupons with `expired_at` set to yesterday, to tomorrow, and to today. | Yesterday: rejected. Tomorrow: success with the formula. Today: `INCOMPLETE` because "current date before `expired_at`" has no time-of-day rule; capture only. | Create three coupons via the admin API with a run prefix; min ≤ total; delete by returned ID. | AI's only C2 case used the seeded 2020 coupon, which is far in the past. It never tested that the cutoff sits at the current date, where off-by-one and timezone defects occur. |

## Stage 7 review

- None of these risks appear in `TC-FR09-001`–`051`: AI never replayed a request, never moved usage across
  the limit in one flow, never checked reject-side effects, and never tried an unparseable body or a forged signature.
- `052`–`057` have requirement-backed invariants. `058` is mixed: the yesterday/tomorrow rows are normative,
  the "today" row is exploratory/`INCOMPLETE`.
- `054` is deliberately an invariant ("consistent with the count at that moment") so the case stays valid
  whether or not apply writes usage.
- Cleanup: delete only run-scoped coupons, users and usage rows from the disposable database.
