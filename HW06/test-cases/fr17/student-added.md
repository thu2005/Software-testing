# Stage 7 Student-Added Test Cases — FR-17 `POST /api/admin/coupons`

**Author:** Nguyễn Đoàn Xuân Thu — 23120170
**Date:** 07/12/2026
**Count:** 6 genuinely new cases (minimum 5)

These cases are separate from `TC-FR17-001`–`059` and do not count corrected AI cases. Every request carries
`X-Student-Id: 23120170`. Success gate: 2xx + admin `GET /api/coupons` shows the coupon. Rejection gate: not 2xx
and the coupon list is unchanged. Exact status/body are unspecified.

| ID | Category | Requirement | Input / action | Expected result | Setup / cleanup | Why AI missed this |
|---|---|---|---|---|---|---|
| TC-FR17-060 | state/concurrency | FR-17 unique code | Send two valid creates with the same new code at the same time (admin token, identical body). | Exactly one coupon with that code exists afterwards; one request is accepted and the other rejected. Rejection status/body unspecified. | Unique run-scoped code; capture both responses; delete the single created coupon by ID. | AI tested a duplicate only after the first create had finished (057). A race where both requests see the code as absent exposes a missing unique constraint or a check-then-insert gap. |
| TC-FR17-061 | domain/expired_at-boundary | FR-17 `expired_at`; view requirement | Create coupons with `expired_at` `2099-12-31` (last day of year), `2096-02-29` (leap day) and `2099-12-31T23:59:59+07:00`. | Date-only values: accepted and listed with the same calendar date (no shift to the previous or next day). Date-time value: `INCOMPLETE`, capture the stored value only. | One coupon per value, run-scoped codes; delete by ID. | AI only captured "invalid string", past date and an offset string (041–043). It never checked that a valid boundary date survives storage unchanged, where time-zone conversion usually moves a date by one day. |
| TC-FR17-062 | state/stored-values-used | FR-17; FR-09 formula | Create a `fixed` coupon (discount 30000, min 100000, max 2) and apply it as a run-scoped user with `total_amount = 200000` through `POST /api/apply-coupon` (total strictly above the minimum). | The coupon is found and gives `discount_amount = 30000`, `final_amount = 170000`: the stored `type`, numbers and `expired_at` have the meaning that was submitted. | Run-scoped user and coupon; delete both by ID. Fixed type and non-boundary total avoid the known FR-09 percent and exact-minimum defects; a failure here is triaged against FR-17 only after excluding those. | AI read the stored coupon back with GET (054), but never checked that the stored record is actually usable by the consumer endpoint, where wrong types such as numbers saved as strings would break behavior. |
| TC-FR17-063 | domain/max-uses-upper-boundary | FR-17 `max_uses_per_user >= 1` | Create with `max_uses_per_user = 2147483647`; create with `9007199254740991` (largest safe JSON integer). | Both satisfy `>= 1` and must be accepted and listed with exactly the submitted value (no overflow, no wrap to a negative number, no rounding). | Run-scoped codes; delete by ID. A value above that range is not included, because it is not exactly representable in JSON. | AI covered only the lower boundary (0, 1, -1, 1.5). The rule has no maximum, so large integers are valid inputs, and 32-bit overflow or float rounding in storage is a different risk than the lower boundary. |
| TC-FR17-064 | security/non-admin-bypass | FR-12; SEC-03 | With a valid non-admin user token, send a fully valid create body plus client-supplied `"role": "admin"`; repeat with an extra header `X-Role: admin`. | Both rejected; no coupon is created. Verified through the admin list. | Run-scoped non-admin user; admin token only for verification; delete the user and any created coupon. | AI sent a clean body with a user token (049). It never tried to claim the admin role from client-controlled input, which is how role checks that trust the request instead of the token are bypassed. |
| TC-FR17-065 | state/no-collateral-change | FR-17 unique code; SEC-03 integrity | Create `SAVE10` again with different values (`fixed`, 1, 1, new date, 9). | Rejected, and the existing SAVE10 is unchanged: `percent`, 10, min 300000, `2099-12-31`, max 1; still exactly one SAVE10. | Snapshot the full coupon list before and after; no cleanup needed unless a record was created (then delete only that ID). | AI checked that a duplicate is rejected (007, 057) but not that the original record survives. An "insert or replace" implementation can return an error-free-looking result and silently rewrite an existing coupon used by FR-09. |

## Stage 7 review

- None of these risks appear in `TC-FR17-001`–`059`: AI never raced two creates, never checked date or integer
  boundaries of stored values, never tested a client-supplied role, and never checked collateral changes.
- `060`, `062`, `063` (safe-integer values), `064` and `065` have requirement-backed invariants. `061` is mixed:
  date-only rows are normative, the date-time row is exploratory/`INCOMPLETE`.
- `062` depends on FR-09 apply; its inputs avoid the defects already reported in M3 (`BUG-FR09-001`, `002`).
- Every created coupon or user must be removed from the disposable database by exact ID; seeded coupons are
  never deleted.
